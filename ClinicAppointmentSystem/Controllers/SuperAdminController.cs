using ClinicAppointmentSystem.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinicAppointmentSystem.Controllers
{
    [ApiController]
    [Route("api/superadmin")]
    [Authorize(Policy = "SuperAdminOnly")]
    public class SuperAdminController : ControllerBase
    {
        private readonly DoctorRepository _doctorRepository;
        private readonly NotificationRepository _notificationRepository;

        public SuperAdminController(
            DoctorRepository doctorRepository,
            NotificationRepository notificationRepository)
        {
            _doctorRepository       = doctorRepository;
            _notificationRepository = notificationRepository;
        }

        // ── GET /api/superadmin/doctors ──────────────────────────────────────
        /// <summary>Lists all doctors whose approval request has been forwarded by an Admin.</summary>
        [HttpGet("doctors")]
        public IActionResult GetPendingDoctors()
        {
            var doctors = _doctorRepository.GetAll(approvalStatus: "Pending");
            // Only show those where approval was actually requested (not raw self-registrations)
            var forwarded = doctors
                .Where(d => d.ApprovalRequestSentAt.HasValue)
                .OrderBy(d => d.ApprovalRequestSentAt)
                .ToList();

            return Ok(forwarded);
        }

        // ── POST /api/superadmin/doctors/{id}/approve ────────────────────────
        /// <summary>
        /// Approves a doctor, setting ApprovalStatus to 'Active' so they can log in.
        /// Also sends a notification to the doctor's admin.
        /// </summary>
        [HttpPost("doctors/{id:int}/approve")]
        public IActionResult ApproveDoctor(int id)
        {
            var doctor = _doctorRepository.GetById(id);
            if (doctor == null) return NotFound(new { error = "Doctor not found." });

            if (doctor.ApprovalStatus == "Active")
                return Conflict(new { error = "Doctor is already approved." });

            _doctorRepository.Approve(id);

            _notificationRepository.NotifyRole("Admin",
                "Doctor approved",
                $"Dr. {doctor.FullName} has been approved by the SuperAdmin and can now log in.");

            return Ok(new { message = $"Dr. {doctor.FullName} has been approved." });
        }

        // ── POST /api/superadmin/doctors/{id}/decline ────────────────────────
        /// <summary>
        /// Declines a doctor's registration, setting ApprovalStatus to 'Declined'.
        /// A declined doctor is told their registration was declined if they try to log in.
        /// </summary>
        [HttpPost("doctors/{id:int}/decline")]
        public IActionResult DeclineDoctor(int id)
        {
            var doctor = _doctorRepository.GetById(id);
            if (doctor == null) return NotFound(new { error = "Doctor not found." });

            if (doctor.ApprovalStatus == "Active")
                return Conflict(new { error = "Doctor is already approved." });

            if (doctor.ApprovalStatus == "Declined")
                return Conflict(new { error = "Doctor registration is already declined." });

            _doctorRepository.Decline(id);

            _notificationRepository.NotifyRole("Admin",
                "Doctor registration declined",
                $"Dr. {doctor.FullName}'s registration has been declined by the SuperAdmin.");

            return Ok(new { message = $"Dr. {doctor.FullName}'s registration has been declined." });
        }
    }
}
