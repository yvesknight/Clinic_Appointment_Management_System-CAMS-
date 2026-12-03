namespace ClinicAppointmentSystem.DTOs.Admin
{
    public class ReportsResponse
    {
        public DateTime From { get; set; }
        public DateTime To { get; set; }
        public int TotalAppointments { get; set; }
        public int CompletedAppointments { get; set; }
        public int CancelledAppointments { get; set; }
        public List<SpecializationCountItem> BySpecialization { get; set; } = [];
    }

    public class SpecializationCountItem
    {
        public string SpecializationName { get; set; } = string.Empty;
        public int AppointmentCount { get; set; }
    }
}
