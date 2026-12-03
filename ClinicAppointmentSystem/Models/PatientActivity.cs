namespace ClinicAppointmentSystem.Models
{
    public class PatientMonthlyAppointment
    {
        public DateTime StartAt { get; set; }
        public string DoctorName { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
    }

    public class PaymentSummary
    {
        public DateTime PaidAt { get; set; }
        public decimal Amount { get; set; }
    }
}
