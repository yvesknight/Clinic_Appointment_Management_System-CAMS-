namespace ClinicAppointmentSystem.Models
{
    public class PatientDashboardData
    {
        public string FullName { get; set; } = string.Empty;
        public int UpcomingCount { get; set; }
        public int CompletedCount { get; set; }
        public int CancelledCount { get; set; }
        public AppointmentSummary? Next { get; set; }
        public List<AppointmentSummary> Recent { get; set; } = [];
    }

    public class AppointmentSummary
    {
        public int AppointmentId { get; set; }
        public string DoctorName { get; set; } = string.Empty;
        public string Specialization { get; set; } = string.Empty;
        public string Service { get; set; } = string.Empty;
        public DateTime StartAt { get; set; }
        public string Status { get; set; } = string.Empty;

        public string Initials => string.Concat(
            DoctorName.Split(' ', StringSplitOptions.RemoveEmptyEntries)
                      .Take(2)
                      .Select(p => p[0]));
    }
}
