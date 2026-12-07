using ClinicAppointmentSystem.Data;
using ClinicAppointmentSystem.DTOs.Patient;
using ClinicAppointmentSystem.Helpers;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinicAppointmentSystem.Controllers
{
    [ApiController]
    [Route("api/patient")]
    [Authorize(Policy = "PatientOnly")]
    public class PatientController : ControllerBase
    {
        private readonly PatientDashboardRepository _dashboardRepository;
        private readonly NotificationRepository _notificationRepository;

        public PatientController(
            PatientDashboardRepository dashboardRepository,
            NotificationRepository notificationRepository)
        {
            _dashboardRepository    = dashboardRepository;
            _notificationRepository = notificationRepository;
        }

        // ── GET /api/patient/dashboard ───────────────────────────────────────
        /// <summary>Returns the patient's appointment counts, next appointment, and recent appointments.</summary>
        [HttpGet("dashboard")]
        public IActionResult GetDashboard()
        {
            var email = User.GetEmail();
            var data  = _dashboardRepository.GetByEmail(email);
            if (data is null) return NotFound(new { error = "Patient profile not found." });
            return Ok(data);
        }

        // ── GET /api/patient/doctors ─────────────────────────────────────────
        /// <summary>Finds active doctors with optional name/email and specialization filters.</summary>
        [HttpGet("doctors")]
        public IActionResult FindDoctors(
            [FromQuery] string? search,
            [FromQuery] int? specializationId)
        {
            var doctors = _dashboardRepository.FindDoctors(search, specializationId);
            return Ok(doctors);
        }

        // ── GET /api/patient/appointments ────────────────────────────────────
        /// <summary>Returns all appointments for the current patient.</summary>
        [HttpGet("appointments")]
        public IActionResult GetAppointments()
        {
            var appointments = _dashboardRepository.GetAllAppointments(User.GetEmail());
            return Ok(appointments);
        }

        // ── GET /api/patient/appointments/history ────────────────────────────
        /// <summary>Returns completed and cancelled appointments (appointment history).</summary>
        [HttpGet("appointments/history")]
        public IActionResult GetHistory()
        {
            var all = _dashboardRepository.GetAllAppointments(User.GetEmail());
            var history = all.Where(a => a.Status is "Completed" or "Cancelled").ToList();
            return Ok(history);
        }

        // ── GET /api/patient/appointments/{id} ───────────────────────────────
        /// <summary>Returns the details of one appointment belonging to the current patient.</summary>
        [HttpGet("appointments/{id:int}")]
        public IActionResult GetAppointment(int id)
        {
            var appointment = _dashboardRepository.GetAppointmentDetail(User.GetEmail(), id);
            if (appointment is null) return NotFound(new { error = "Appointment not found." });
            return Ok(appointment);
        }

        // ── POST /api/patient/appointments ───────────────────────────────────
        /// <summary>
        /// Books a new appointment.
        /// Returns 409 Conflict if the requested time slot is already taken.
        /// </summary>
        [HttpPost("appointments")]
        public IActionResult BookAppointment([FromBody] BookAppointmentRequest request)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            if (request.EndAt <= request.StartAt)
                return BadRequest(new { error = "End time must be after start time." });

            if (request.StartAt < DateTime.UtcNow)
                return BadRequest(new { error = "Cannot book an appointment in the past." });

            var email = User.GetEmail();
            var (appointmentId, error) = _dashboardRepository.Book(
                email, request.DoctorId, request.ServiceId, request.StartAt, request.EndAt);

            if (appointmentId is null)
                return Conflict(new { error = error ?? "The selected time slot is not available. Please choose another." });

            // Notify the doctor about the new booking
            _notificationRepository.NotifyRole("Doctor",
                "New appointment booked",
                $"A patient has booked an appointment on {request.StartAt:dd MMM yyyy HH:mm}.");

            return Ok(new { appointmentId, message = "Appointment request sent. The doctor still needs to approve it." });
        }

        // ── GET /api/patient/doctors/{doctorId}/availability ────────────────
        /// <summary>
        /// Returns a doctor's active weekly schedule and upcoming unavailability
        /// periods, so the booking form can restrict date/time selection.
        /// </summary>
        [HttpGet("doctors/{doctorId:int}/availability")]
        public IActionResult GetDoctorAvailability(int doctorId)
        {
            return Ok(_dashboardRepository.GetDoctorAvailability(doctorId));
        }

        // ── PUT /api/patient/appointments/{id}/reschedule ────────────────────
        /// <summary>
        /// Reschedules an existing appointment to a new time slot.
        /// Returns 409 Conflict if the new slot is already taken.
        /// </summary>
        [HttpPut("appointments/{id:int}/reschedule")]
        public IActionResult RescheduleAppointment(int id, [FromBody] RescheduleAppointmentRequest request)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            if (request.NewEndAt <= request.NewStartAt)
                return BadRequest(new { error = "End time must be after start time." });

            if (request.NewStartAt < DateTime.UtcNow)
                return BadRequest(new { error = "Cannot reschedule to a time in the past." });

            var email = User.GetEmail();
            var (success, error) = _dashboardRepository.Reschedule(
                email, id, request.NewStartAt, request.NewEndAt);

            if (!success)
                return Conflict(new { error = error ?? "Reschedule failed. Please try again." });

            return Ok(new { message = "Appointment rescheduled successfully." });
        }

        // ── PUT /api/patient/appointments/{id}/cancel ────────────────────────
        /// <summary>Cancels an appointment that belongs to the current patient.</summary>
        [HttpPut("appointments/{id:int}/cancel")]
        public IActionResult CancelAppointment(int id)
        {
            var email   = User.GetEmail();
            var success = _dashboardRepository.Cancel(email, id);
            if (!success)
                return Conflict(new
                {
                    error = "Cancellation failed. The appointment was not found or cannot be cancelled in its current status."
                });

            return Ok(new { message = "Appointment cancelled successfully." });
        }

        // ── GET /api/patient/profile ─────────────────────────────────────────
        /// <summary>Returns the current patient's profile.</summary>
        [HttpGet("profile")]
        public IActionResult GetProfile()
        {
            var profile = _dashboardRepository.GetPatientByEmail(User.GetEmail());
            if (profile is null) return NotFound(new { error = "Patient profile not found." });
            return Ok(profile);
        }

        // ── PUT /api/patient/profile ─────────────────────────────────────────
        /// <summary>Updates the current patient's display name, phone, and address.</summary>
        [HttpPut("profile")]
        public IActionResult UpdateProfile([FromBody] UpdatePatientProfileRequest request)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            var email   = User.GetEmail();
            var success = _dashboardRepository.UpdateProfile(
                email, request.FullName, request.PhoneNumber, request.Address);

            if (!success) return StatusCode(500, new { error = "Profile update failed." });
            return Ok(new { message = "Profile updated successfully." });
        }
    }
}
