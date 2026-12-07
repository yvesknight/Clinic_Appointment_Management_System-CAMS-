using ClinicAppointmentSystem.Data;
using ClinicAppointmentSystem.DTOs.Doctor;
using ClinicAppointmentSystem.Helpers;
using ClinicAppointmentSystem.Models;
using ClinicAppointmentSystem.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinicAppointmentSystem.Controllers
{
    [ApiController]
    [Route("api/doctor")]
    [Authorize(Policy = "DoctorOnly")]
    public class DoctorController : ControllerBase
    {
        private readonly DoctorDashboardRepository _dashboardRepository;
        private readonly DoctorRepository _doctorRepository;
        private readonly DoctorUnavailabilityRepository _unavailabilityRepository;
        private readonly FileUploadService _fileUploadService;
        private readonly IWebHostEnvironment _env;

        public DoctorController(
            DoctorDashboardRepository dashboardRepository,
            DoctorRepository doctorRepository,
            DoctorUnavailabilityRepository unavailabilityRepository,
            FileUploadService fileUploadService,
            IWebHostEnvironment env)
        {
            _dashboardRepository      = dashboardRepository;
            _doctorRepository         = doctorRepository;
            _unavailabilityRepository = unavailabilityRepository;
            _fileUploadService        = fileUploadService;
            _env                      = env;
        }

        // ── GET /api/doctor/dashboard ────────────────────────────────────────
        /// <summary>Returns today's stats, appointment list, and weekly schedule for the current doctor.</summary>
        [HttpGet("dashboard")]
        public async Task<IActionResult> GetDashboard(CancellationToken ct)
        {
            var email = User.GetEmail();
            var data  = await _dashboardRepository.GetDashboardAsync(email, DateTime.UtcNow, ct);
            if (data is null) return NotFound(new { error = "Doctor profile not found." });
            return Ok(data);
        }

        // ── GET /api/doctor/appointments ─────────────────────────────────────
        /// <summary>Lists the doctor's appointments with an optional filter.</summary>
        [HttpGet("appointments")]
        public async Task<IActionResult> GetAppointments(
            [FromQuery] string? filter, CancellationToken ct)
        {
            var email = User.GetEmail();
            var appointments = await _doctorRepository.GetAppointmentsAsync(email, filter, ct);
            return Ok(appointments);
        }

        // ── GET /api/doctor/appointments/{id} ────────────────────────────────
        /// <summary>Returns full details for one of the doctor's appointments.</summary>
        [HttpGet("appointments/{id:int}")]
        public async Task<IActionResult> GetAppointment(int id, CancellationToken ct)
        {
            var email       = User.GetEmail();
            var appointment = await _doctorRepository.GetAppointmentAsync(email, id, ct);
            if (appointment is null) return NotFound(new { error = "Appointment not found." });
            return Ok(appointment);
        }

        // ── PUT /api/doctor/appointments/{id}/status ─────────────────────────
        /// <summary>Updates the status of one of the doctor's appointments.</summary>
        [HttpPut("appointments/{id:int}/status")]
        public async Task<IActionResult> UpdateAppointmentStatus(
            int id, [FromBody] UpdateAppointmentStatusRequest request, CancellationToken ct)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            var email   = User.GetEmail();
            var updated = await _doctorRepository.UpdateAppointmentStatusAsync(email, id, request.Status, ct);
            if (!updated) return NotFound(new { error = "Appointment not found, not yours, or that status change isn't valid from its current state." });

            return Ok(new { message = $"Appointment status updated to '{request.Status}'." });
        }

        // ── GET /api/doctor/profile ───────────────────────────────────────────
        /// <summary>Returns the current doctor's profile data.</summary>
        [HttpGet("profile")]
        public async Task<IActionResult> GetProfile(CancellationToken ct)
        {
            var email   = User.GetEmail();
            var profile = await _doctorRepository.GetProfileAsync(email, ct);
            if (profile is null) return NotFound(new { error = "Profile not found." });
            return Ok(profile);
        }

        // ── PUT /api/doctor/profile ───────────────────────────────────────────
        /// <summary>Updates the current doctor's profile.</summary>
        [HttpPut("profile")]
        public async Task<IActionResult> UpdateProfile(
            [FromBody] UpdateDoctorProfileRequest request, CancellationToken ct)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            var currentEmail = User.GetEmail();
            var existing     = await _doctorRepository.GetProfileAsync(currentEmail, ct);
            if (existing is null) return NotFound(new { error = "Profile not found." });

            var updated = new DoctorProfileData
            {
                DoctorId          = existing.DoctorId,
                UserId            = existing.UserId,
                FullName          = request.FullName,
                Email             = request.Email,
                Phone             = request.Phone,
                SpecializationId  = request.SpecializationId,
                LicenseNumber     = request.LicenseNumber ?? string.Empty,
                Qualifications    = request.Qualifications,
                YearsOfExperience = request.YearsOfExperience,
                Bio               = request.Bio
            };

            var success = await _doctorRepository.UpdateProfileAsync(currentEmail, updated, ct);
            if (!success) return StatusCode(500, new { error = "Profile update failed." });

            return Ok(new { message = "Profile updated successfully." });
        }

        // ── PUT /api/doctor/profile/photo ─────────────────────────────────────
        /// <summary>Uploads and sets the current doctor's profile photo.</summary>
        [HttpPut("profile/photo")]
        [RequestSizeLimit(10_000_000)]
        public async Task<IActionResult> UpdateProfilePhoto(IFormFile? photo, CancellationToken ct)
        {
            if (photo is null) return BadRequest(new { error = "No photo was provided." });

            var (path, error) = _fileUploadService.TrySaveImage(photo);
            if (path is null) return BadRequest(new { error });

            var email = User.GetEmail();
            var previousPath = await _doctorRepository.UpdateProfilePictureAsync(email, path, ct);

            if (!string.IsNullOrWhiteSpace(previousPath))
            {
                var fullPath = Path.Combine(_env.WebRootPath, previousPath.TrimStart('/').Replace('/', Path.DirectorySeparatorChar));
                try { if (System.IO.File.Exists(fullPath)) System.IO.File.Delete(fullPath); } catch (IOException) { /* best-effort cleanup */ }
            }

            return Ok(new { profilePicturePath = path, message = "Profile photo updated." });
        }

        // ── GET /api/doctor/schedules ─────────────────────────────────────────
        /// <summary>Returns the doctor's weekly schedule.</summary>
        [HttpGet("schedules")]
        public async Task<IActionResult> GetSchedules(CancellationToken ct)
        {
            var email     = User.GetEmail();
            var schedules = await _doctorRepository.GetSchedulesAsync(email, ct);
            return Ok(schedules);
        }

        // ── PUT /api/doctor/schedules ─────────────────────────────────────────
        /// <summary>
        /// Replaces the doctor's entire weekly schedule.
        /// All existing schedule rows are deleted and re-inserted in a single transaction.
        /// </summary>
        [HttpPut("schedules")]
        public async Task<IActionResult> ReplaceSchedules(
            [FromBody] ReplaceSchedulesRequest request, CancellationToken ct)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            foreach (var entry in request.Schedules)
            {
                if (entry.EndTime <= entry.StartTime)
                    return BadRequest(new { error = $"End time must be after start time for day {entry.DayOfWeek}." });
            }

            var email = User.GetEmail();
            var inputs = request.Schedules.Select(s => new DoctorScheduleInput
            {
                DayOfWeek = s.DayOfWeek,
                StartTime = s.StartTime,
                EndTime   = s.EndTime
            });

            await _doctorRepository.ReplaceSchedulesAsync(email, inputs, ct);
            return Ok(new { message = "Schedule updated successfully." });
        }

        // ── GET /api/doctor/unavailability ────────────────────────────────────
        /// <summary>Returns all unavailability periods for the current doctor.</summary>
        [HttpGet("unavailability")]
        public async Task<IActionResult> GetUnavailability(CancellationToken ct)
        {
            var email  = User.GetEmail();
            var periods = await _unavailabilityRepository.GetAsync(email, ct);
            return Ok(periods);
        }

        // ── POST /api/doctor/unavailability ───────────────────────────────────
        /// <summary>
        /// Adds a new unavailability period.
        /// Returns 409 Conflict if the period overlaps with an existing one.
        /// </summary>
        [HttpPost("unavailability")]
        public async Task<IActionResult> AddUnavailability(
            [FromBody] AddUnavailabilityRequest request, CancellationToken ct)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            if (request.EndAt <= request.StartAt)
                return BadRequest(new { error = "End time must be after start time." });

            var email = User.GetEmail();
            var added = await _unavailabilityRepository.AddAsync(
                email, request.StartAt, request.EndAt, request.Reason, ct);

            if (!added)
                return Conflict(new { error = "This period overlaps with an existing unavailability entry." });

            return Ok(new { message = "Unavailability period added." });
        }

        // ── DELETE /api/doctor/unavailability/{id} ────────────────────────────
        /// <summary>Removes one of the current doctor's unavailability periods.</summary>
        [HttpDelete("unavailability/{id:int}")]
        public async Task<IActionResult> DeleteUnavailability(int id, CancellationToken ct)
        {
            var email  = User.GetEmail();
            var removed = await _unavailabilityRepository.DeleteAsync(email, id, ct);
            if (!removed) return NotFound(new { error = "Unavailability period not found." });

            return Ok(new { message = "Unavailability period removed." });
        }
    }
}
