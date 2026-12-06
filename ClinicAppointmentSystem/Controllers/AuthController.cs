using ClinicAppointmentSystem.Data;
using ClinicAppointmentSystem.DTOs.Auth;
using ClinicAppointmentSystem.Models;
using ClinicAppointmentSystem.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using System.Security.Claims;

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
        private readonly AuthenticationService _authenticationService;
        private readonly MfaService _mfaService;
        private readonly IEmailSender _emailSender;
        private readonly FileUploadService _fileUploadService;

        public AuthController(
            UserRepository userRepository,
            PatientRepository patientRepository,
            DoctorRepository doctorRepository,
            NotificationRepository notificationRepository,
            AuthenticationService authenticationService,
            MfaService mfaService,
            IEmailSender emailSender,
            FileUploadService fileUploadService)
        {
            _userRepository         = userRepository;
            _patientRepository      = patientRepository;
            _doctorRepository       = doctorRepository;
            _notificationRepository = notificationRepository;
            _authenticationService  = authenticationService;
            _mfaService             = mfaService;
            _emailSender            = emailSender;
            _fileUploadService      = fileUploadService;
        }

        // ── POST /api/auth/login ─────────────────────────────────────────────
        [HttpPost("login")]
        [AllowAnonymous]
        [EnableRateLimiting("login")]
        public async Task<IActionResult> Login([FromBody] LoginRequest request, CancellationToken cancellationToken)
        {
            var result = await _authenticationService.LoginAsync(request.Email, request.Password, cancellationToken);
            if (result is null)
                return Unauthorized(new { error = "Invalid email or password." });

            if (result.DeniedReason is not null)
                return Unauthorized(new { error = result.DeniedReason });

            return Ok(result);
        }

        [HttpPost("mfa/verify")]
        [AllowAnonymous]
        [EnableRateLimiting("auth")]
        public async Task<IActionResult> VerifyMfa([FromBody] MfaChallengeRequest request, CancellationToken cancellationToken)
        {
            var result = await _authenticationService.VerifyMfaLoginAsync(request, cancellationToken);
            return result is null
                ? Unauthorized(new { error = "The verification code or challenge is invalid or expired." })
                : Ok(result);
        }

        [HttpPost("mfa/setup")]
        [Authorize(Policy = "MfaEnrollmentOnly")]
        [EnableRateLimiting("auth")]
        public async Task<IActionResult> BeginMfaSetup(CancellationToken cancellationToken)
        {
            if (!TryGetUserId(out var userId)) return Unauthorized();
            var user = await _userRepository.GetByIdAsync(userId, cancellationToken);
            if (user is null) return Unauthorized();

            var setup = await _mfaService.BeginEnrollmentAsync(userId, user.Email, cancellationToken);
            return setup is null
                ? Conflict(new { error = "Authenticator MFA is already enabled. Disable it before setting it up again." })
                : Ok(setup);
        }

        [HttpGet("mfa/status")]
        [Authorize]
        [EnableRateLimiting("auth")]
        public async Task<IActionResult> GetMfaStatus(CancellationToken cancellationToken)
        {
            if (!TryGetUserId(out var userId)) return Unauthorized();
            return Ok(new { enabled = await _mfaService.IsEnabledAsync(userId, cancellationToken) });
        }

        [HttpPost("mfa/confirm")]
        [Authorize(Policy = "MfaEnrollmentOnly")]
        [EnableRateLimiting("auth")]
        public async Task<IActionResult> ConfirmMfaSetup([FromBody] MfaCodeRequest request, CancellationToken cancellationToken)
        {
            if (!TryGetUserId(out var userId)) return Unauthorized();
            var recoveryCodes = await _authenticationService.ConfirmMfaEnrollmentAsync(userId, request.Code, cancellationToken);
            if (recoveryCodes is null)
                return BadRequest(new { error = "The authenticator code is invalid or enrollment has expired." });

            var refreshedSession = await _authenticationService.CreateRefreshedLoginResponseAsync(userId, cancellationToken);
            return Ok(new RecoveryCodesResponse
            {
                RecoveryCodes = recoveryCodes,
                AccessToken = refreshedSession.AccessToken
            });
        }

        [HttpPost("mfa/disable")]
        [Authorize]
        [EnableRateLimiting("auth")]
        public async Task<IActionResult> DisableMfa([FromBody] MfaDisableRequest request, CancellationToken cancellationToken)
        {
            if (!TryGetUserId(out var userId)) return Unauthorized();
            var disabled = await _authenticationService.DisableMfaAsync(
                userId, request.Password, request.Code, cancellationToken);
            return disabled
                ? Ok(new { message = "Authenticator MFA has been disabled. Sign in again to continue." })
                : BadRequest(new { error = "The password or authenticator code is invalid." });
        }

        [HttpPost("mfa/recovery-codes/regenerate")]
        [Authorize]
        [EnableRateLimiting("auth")]
        public async Task<IActionResult> RegenerateRecoveryCodes(
            [FromBody] MfaRecoveryCodeRequest request,
            CancellationToken cancellationToken)
        {
            if (!TryGetUserId(out var userId)) return Unauthorized();
            var recoveryCodes = await _authenticationService.RegenerateRecoveryCodesAsync(
                userId, request.Password, request.Code, cancellationToken);
            if (recoveryCodes is null)
                return BadRequest(new { error = "The password or authenticator code is invalid." });

            var refreshedSession = await _authenticationService.CreateRefreshedLoginResponseAsync(userId, cancellationToken);
            return Ok(new RecoveryCodesResponse
            {
                RecoveryCodes = recoveryCodes,
                AccessToken = refreshedSession.AccessToken
            });
        }

        [HttpPost("change-password")]
        [Authorize]
        [EnableRateLimiting("auth")]
        public async Task<IActionResult> ChangePassword(
            [FromBody] ChangePasswordRequest request,
            CancellationToken cancellationToken)
        {
            if (!TryGetUserId(out var userId)) return Unauthorized();
            var changed = await _authenticationService.ChangePasswordAsync(
                userId, request.CurrentPassword, request.NewPassword, cancellationToken);
            return changed
                ? Ok(new { message = "Password updated. Sign in again to continue." })
                : BadRequest(new { error = "The current password is invalid or the new password does not meet the requirements." });
        }

        [HttpPost("forgot-password")]
        [AllowAnonymous]
        [EnableRateLimiting("password-recovery")]
        public async Task<IActionResult> ForgotPassword(
            [FromBody] PasswordResetRequest request,
            CancellationToken cancellationToken)
        {
            if (!_emailSender.IsConfigured)
                return StatusCode(StatusCodes.Status503ServiceUnavailable,
                    new { error = "Password reset email delivery is not configured. Contact the system administrator." });

            await _authenticationService.RequestPasswordResetAsync(request.Email, cancellationToken);
            return Ok(new { message = "If the address is registered, reset instructions will be sent." });
        }

        [HttpPost("reset-password")]
        [AllowAnonymous]
        [EnableRateLimiting("password-recovery")]
        public async Task<IActionResult> ResetPassword(
            [FromBody] PasswordResetConfirmRequest request,
            CancellationToken cancellationToken)
        {
            var reset = await _authenticationService.ResetPasswordAsync(
                request.Token, request.NewPassword, cancellationToken);
            return reset
                ? Ok(new { message = "Password reset successfully. You can now sign in." })
                : BadRequest(new { error = "The reset link is invalid, expired, or has already been used." });
        }

        // ── POST /api/auth/register ──────────────────────────────────────────
        /// <summary>
        /// Registers a new Patient or Doctor account.
        /// Doctor registrations require a profile picture and certificate file (multipart/form-data).
        /// </summary>
        [HttpPost("register")]
        [AllowAnonymous]
        [EnableRateLimiting("auth")]
        [Consumes("multipart/form-data")]
        public IActionResult Register([FromForm] RegisterRequest request)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            if (!PasswordPolicy.IsValid(request.Password))
                return BadRequest(new { error = "Password must be at least 12 characters and no more than 72 UTF-8 bytes." });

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
                Email        = request.Email.Trim(),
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
            catch (SqlException exception) when (exception.Number is 2601 or 2627)
            {
                return Conflict(new { error = "An account with this email already exists." });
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
        [HttpPost("logout")]
        [Authorize]
        public async Task<IActionResult> Logout(CancellationToken cancellationToken)
        {
            if (!TryGetUserId(out var userId)) return Unauthorized();
            await _authenticationService.LogoutAsync(userId, cancellationToken);
            return Ok(new { message = "Logged out successfully." });
        }

        private bool TryGetUserId(out int userId)
            => int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out userId);
    }
}
