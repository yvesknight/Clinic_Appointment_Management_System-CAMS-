using ClinicAppointmentSystem.Data;
using ClinicAppointmentSystem.DTOs.Auth;
using ClinicAppointmentSystem.Models;
using ClinicAppointmentSystem.Services;
using Microsoft.AspNetCore.Mvc;

namespace ClinicAppointmentSystem.Controllers
{
    [ApiController]
    [Route("api/auth")]
    public class AuthController : ControllerBase
    {
        private const int MaxBioWords = 500;

        private readonly UserRepository _userRepository;
        private readonly PatientRepository _patientRepository;
        private readonly DoctorRepository _doctorRepository;
        private readonly NotificationRepository _notificationRepository;
        private readonly JwtService _jwtService;
        private readonly FileUploadService _fileUploadService;

        public AuthController(
            UserRepository userRepository,
            PatientRepository patientRepository,
            DoctorRepository doctorRepository,
            NotificationRepository notificationRepository,
            JwtService jwtService,
            FileUploadService fileUploadService)
        {
            _userRepository         = userRepository;
            _patientRepository      = patientRepository;
            _doctorRepository       = doctorRepository;
            _notificationRepository = notificationRepository;
            _jwtService             = jwtService;
            _fileUploadService      = fileUploadService;
        }

        // ── POST /api/auth/login ─────────────────────────────────────────────
        /// <summary>Authenticates a user and returns a JWT access token.</summary>
        [HttpPost("login")]
        public IActionResult Login([FromBody] LoginRequest request)
        {
            var user = _userRepository.GetByEmail(request.Email);
            if (user == null || !PasswordHasher.VerifyPassword(request.Password, user.PasswordHash))
                return Unauthorized(new { error = "Invalid email or password." });

            if (!user.IsActive)
                return Unauthorized(new { error = "Account is inactive." });

            // Doctors must be approved before they can log in
            if (user.Role == "Doctor")
            {
                var doctor = _doctorRepository.GetByUserId(user.UserId);
                if (doctor == null || doctor.ApprovalStatus != "Active")
                    return Unauthorized(new { error = "Your registration is pending approval. Please wait." });
            }

            _userRepository.SetOnline(user.UserId, true);

            var token = _jwtService.GenerateToken(user.UserId, user.FullName, user.Email, user.Role);

            return Ok(new LoginResponse
            {
                AccessToken = token,
                Role        = user.Role,
                FullName    = user.FullName,
                Email       = user.Email,
                UserId      = user.UserId
            });
        }

        // ── POST /api/auth/register ──────────────────────────────────────────
        /// <summary>
        /// Registers a new Patient or Doctor account.
        /// Doctor registrations require a profile picture and certificate file (multipart/form-data).
        /// </summary>
        [HttpPost("register")]
        [Consumes("multipart/form-data")]
        public IActionResult Register([FromForm] RegisterRequest request)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            if (_userRepository.GetByEmail(request.Email) != null)
                return Conflict(new { error = "An account with this email already exists." });

            string? profilePicturePath = null;
            string? certificatePath    = null;

            if (request.Role == "Doctor")
            {
                if (request.ProfilePicture == null)
                    return BadRequest(new { error = "A profile picture is required to sign up as a doctor." });

                if (request.CertificateFile == null)
                    return BadRequest(new { error = "A certificate file is required to sign up as a doctor." });

                if (string.IsNullOrWhiteSpace(request.Bio))
                    return BadRequest(new { error = "A short bio is required to sign up as a doctor." });

                var bioWordCount = request.Bio
                    .Split([' ', '\n', '\r', '\t'], StringSplitOptions.RemoveEmptyEntries).Length;
                if (bioWordCount > MaxBioWords)
                    return BadRequest(new { error = $"Bio must be {MaxBioWords} words or fewer (currently {bioWordCount})." });

                var (picPath, picError) = _fileUploadService.TrySaveImage(request.ProfilePicture);
                if (picError != null) return BadRequest(new { error = picError });
                profilePicturePath = picPath;

                var (certPath, certError) = _fileUploadService.TrySaveCertificate(request.CertificateFile);
                if (certError != null) return BadRequest(new { error = certError });
                certificatePath = certPath;
            }

            var user = new User
            {
                FullName     = request.FullName,
                Email        = request.Email,
                PasswordHash = PasswordHasher.HashPassword(request.Password),
                Role         = request.Role,
                IsActive     = true,
                CreatedAt    = DateTime.UtcNow
            };

            int newUserId;
            try
            {
                newUserId = _userRepository.Create(user);
            }
            catch
            {
                return StatusCode(500, new { error = "Failed to create account. Please try again." });
            }

            try
            {
                if (request.Role == "Patient")
                {
                    _patientRepository.Create(newUserId);
                    _notificationRepository.NotifyRole("Admin",
                        "New patient registered",
                        $"{request.FullName} just created a patient account.");

                    return Ok(new { message = "Registration successful. You can now log in." });
                }
                else // Doctor
                {
                    _doctorRepository.Create(
                        newUserId,
                        specializationId:    null,
                        licenseNumber:       null,
                        biography:           request.Bio,
                        profilePicturePath:  profilePicturePath,
                        certificatePath:     certificatePath);

                    _notificationRepository.NotifyRole("Admin",
                        "New doctor signup request",
                        $"{request.FullName} signed up as a doctor and is waiting to be forwarded for approval.");

                    return Ok(new { message = "Registration request submitted. You will be notified once approved." });
                }
            }
            catch
            {
                // Roll back the user row so a dangling account is never left behind
                _userRepository.Delete(newUserId);
                return StatusCode(500, new { error = "Account setup failed. Please try again." });
            }
        }

        // ── POST /api/auth/logout ────────────────────────────────────────────
        /// <summary>Marks the user as offline. The client must discard the JWT.</summary>
        [HttpPost("logout")]
        [Microsoft.AspNetCore.Authorization.Authorize]
        public IActionResult Logout()
        {
            var userIdClaim = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
            if (int.TryParse(userIdClaim, out var userId))
                _userRepository.SetOnline(userId, false);

            return Ok(new { message = "Logged out successfully." });
        }
    }
}
