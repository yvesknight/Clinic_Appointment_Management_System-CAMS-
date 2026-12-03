namespace ClinicAppointmentSystem.DTOs.Admin
{
    public class AdminDashboardResponse
    {
        // ── Summary cards ────────────────────────────────────────────────────
        public int TotalPatients { get; set; }
        public int TodaysAppointments { get; set; }
        public int ActiveDoctors { get; set; }
        public int PendingAppointments { get; set; }

        // ── Week comparison ──────────────────────────────────────────────────
        public int CompletedThisWeek { get; set; }
        public int CancelledThisWeek { get; set; }
        public int NewPatientsThisWeek { get; set; }

        // ── Lists ────────────────────────────────────────────────────────────
        public List<RecentAppointmentItem> RecentAppointments { get; set; } = [];
        public List<PendingDoctorItem> PendingDoctorRegistrations { get; set; } = [];
    }

    public class RecentAppointmentItem
    {
        public int AppointmentId { get; set; }
        public string PatientName { get; set; } = string.Empty;
        public string DoctorName { get; set; } = string.Empty;
        public DateTime StartAt { get; set; }
        public string Status { get; set; } = string.Empty;
    }

    public class PendingDoctorItem
    {
        public int DoctorId { get; set; }
        public string FullName { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string? SpecializationName { get; set; }
        public DateTime CreatedAt { get; set; }
    }
}
