namespace ClinicAppointmentSystem.Models
{
    public class DoctorUnavailability
    {
        public int UnavailabilityId { get; set; }
        public DateTime StartAt { get; set; }
        public DateTime EndAt { get; set; }
        public string? Reason { get; set; }
        public DateTime CreatedAt { get; set; }
    }
}
