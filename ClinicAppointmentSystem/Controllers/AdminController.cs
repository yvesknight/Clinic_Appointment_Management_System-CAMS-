using ClinicAppointmentSystem.Data;
using ClinicAppointmentSystem.DTOs.Admin;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinicAppointmentSystem.Controllers
{
    [ApiController]
    [Route("api/admin")]
    [Authorize(Policy = "AdminOnly")]
    public class AdminController : ControllerBase
    {
        private readonly PatientRepository _patientRepository;
        private readonly DoctorRepository _doctorRepository;
        private readonly AppointmentRepository _appointmentRepository;

        public AdminController(
            PatientRepository patientRepository,
            DoctorRepository doctorRepository,
            AppointmentRepository appointmentRepository)
        {
            _patientRepository     = patientRepository;
            _doctorRepository      = doctorRepository;
            _appointmentRepository = appointmentRepository;
        }

        // ── GET /api/admin/dashboard ─────────────────────────────────────────
        /// <summary>Returns all statistics and lists shown on the Admin dashboard.</summary>
        [HttpGet("dashboard")]
        public IActionResult GetDashboard()
        {
            var pendingDoctors = _doctorRepository
                .GetAll(approvalStatus: "Pending")
                .Take(3)
                .Select(d => new PendingDoctorItem
                {
                    DoctorId          = d.DoctorId,
                    FullName          = d.FullName,
                    Email             = d.Email,
                    SpecializationName = d.SpecializationName,
                    CreatedAt         = d.CreatedAt
                }).ToList();

            var recentAppointments = _appointmentRepository
                .GetRecent(5)
                .Select(a => new RecentAppointmentItem
                {
                    AppointmentId = a.AppointmentId,
                    PatientName   = a.PatientName,
                    DoctorName    = a.DoctorName,
                    StartAt       = a.StartAt,
                    Status        = a.Status
                }).ToList();

            return Ok(new AdminDashboardResponse
            {
                TotalPatients        = _patientRepository.GetCount(),
                TodaysAppointments   = _appointmentRepository.CountToday(),
                ActiveDoctors        = _doctorRepository.GetCountByStatus("Active"),
                PendingAppointments  = _appointmentRepository.CountByStatus("Confirmed"),
                CompletedThisWeek    = _appointmentRepository.CountByStatusThisWeek("Completed"),
                CancelledThisWeek    = _appointmentRepository.CountByStatusThisWeek("Cancelled"),
                NewPatientsThisWeek  = _patientRepository.GetNewThisWeekCount(),
                RecentAppointments   = recentAppointments,
                PendingDoctorRegistrations = pendingDoctors
            });
        }

        // ── GET /api/admin/doctors ───────────────────────────────────────────
        /// <summary>Lists all doctors with optional filters.</summary>
        [HttpGet("doctors")]
        public IActionResult GetDoctors(
            [FromQuery] string? search,
            [FromQuery] int? specializationId,
            [FromQuery] string? approvalStatus)
        {
            var doctors = _doctorRepository.GetAll(search, specializationId, approvalStatus);
            return Ok(doctors);
        }

        // ── GET /api/admin/doctors/{id} ──────────────────────────────────────
        /// <summary>Returns full details for one doctor.</summary>
        [HttpGet("doctors/{id:int}")]
        public IActionResult GetDoctor(int id)
        {
            var doctor = _doctorRepository.GetById(id);
            if (doctor == null) return NotFound(new { error = "Doctor not found." });
            return Ok(doctor);
        }

        // ── POST /api/admin/doctors/{id}/request-approval ───────────────────
        /// <summary>Marks that the Admin has forwarded this doctor's signup to the SuperAdmin.</summary>
        [HttpPost("doctors/{id:int}/request-approval")]
        public IActionResult RequestApproval(int id)
        {
            var doctor = _doctorRepository.GetById(id);
            if (doctor == null) return NotFound(new { error = "Doctor not found." });

            _doctorRepository.MarkApprovalRequested(id);
            return Ok(new { message = "Approval request sent to SuperAdmin." });
        }

        // ── GET /api/admin/patients ──────────────────────────────────────────
        /// <summary>Lists all patients with optional name/email search.</summary>
        [HttpGet("patients")]
        public IActionResult GetPatients([FromQuery] string? search)
        {
            var patients = _patientRepository.GetAll(search);
            return Ok(patients);
        }

        // ── GET /api/admin/patients/{id} ─────────────────────────────────────
        /// <summary>Returns patient details including their last 30 days of appointments and payments.</summary>
        [HttpGet("patients/{id:int}")]
        public IActionResult GetPatient(int id)
        {
            var patient = _patientRepository.GetById(id);
            if (patient == null) return NotFound(new { error = "Patient not found." });

            var appointments = _patientRepository.GetMonthlyAppointments(id);
            var payments     = _patientRepository.GetMonthlyPayments(id);

            return Ok(new PatientDetailsResponse
            {
                PatientId    = patient.PatientId,
                FullName     = patient.FullName,
                Email        = patient.Email,
                PhoneNumber  = patient.PhoneNumber,
                DateOfBirth  = patient.DateOfBirth,
                Address      = patient.Address,
                IsOnline     = patient.IsOnline,
                CreatedAt    = patient.CreatedAt,
                RecentAppointments = appointments.Select(a => new MonthlyAppointmentItem
                {
                    StartAt    = a.StartAt,
                    DoctorName = a.DoctorName,
                    Status     = a.Status
                }).ToList(),
                RecentPayments = payments.Select(p => new PaymentItem
                {
                    PaidAt = p.PaidAt,
                    Amount = p.Amount
                }).ToList()
            });
        }

        // ── DELETE /api/admin/patients/{id} ──────────────────────────────────
        /// <summary>Deletes the patient account and the underlying user record.</summary>
        [HttpDelete("patients/{id:int}")]
        public IActionResult DeletePatient(int id)
        {
            var patient = _patientRepository.GetById(id);
            if (patient == null) return NotFound(new { error = "Patient not found." });

            _patientRepository.Delete(id);
            return Ok(new { message = "Patient deleted successfully." });
        }

        // ── GET /api/admin/reports ───────────────────────────────────────────
        /// <summary>
        /// Returns appointment counts for a date range.
        /// Defaults to the last 30 days when no dates are supplied.
        /// </summary>
        [HttpGet("reports")]
        public IActionResult GetReports(
            [FromQuery] DateTime? from,
            [FromQuery] DateTime? to)
        {
            var rangeFrom = from ?? DateTime.UtcNow.AddDays(-30).Date;
            var rangeTo   = (to?.Date ?? DateTime.UtcNow.Date).AddDays(1);  // toExclusive

            var bySpecialization = _appointmentRepository
                .GetCountsBySpecialization(rangeFrom, rangeTo)
                .Select(s => new SpecializationCountItem
                {
                    SpecializationName = s.SpecializationName,
                    AppointmentCount   = s.AppointmentCount
                }).ToList();

            return Ok(new ReportsResponse
            {
                From                   = rangeFrom,
                To                     = rangeTo.AddDays(-1),   // show inclusive end to caller
                TotalAppointments      = _appointmentRepository.CountInRange(rangeFrom, rangeTo),
                CompletedAppointments  = _appointmentRepository.CountByStatusInRange("Completed", rangeFrom, rangeTo),
                CancelledAppointments  = _appointmentRepository.CountByStatusInRange("Cancelled", rangeFrom, rangeTo),
                BySpecialization       = bySpecialization
            });
        }
    }
}
