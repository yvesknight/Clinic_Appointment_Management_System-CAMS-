namespace ClinicAppointmentSystem.Models
{
    public class DashboardAppointment
    {
        public int AppointmentId { get; set; }
        public string PatientName { get; set; } = string.Empty;
        public string DoctorName { get; set; } = string.Empty;
        public DateTime StartAt { get; set; }
        public string Status { get; set; } = string.Empty;
    }

    public class SpecializationAppointmentCount
    {
        public string SpecializationName { get; set; } = string.Empty;
        public int AppointmentCount { get; set; }
    }
}
