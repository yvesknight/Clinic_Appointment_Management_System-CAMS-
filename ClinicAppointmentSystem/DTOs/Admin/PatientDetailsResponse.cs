namespace ClinicAppointmentSystem.DTOs.Admin
{
    public class PatientDetailsResponse
    {
        public int PatientId { get; set; }
        public string FullName { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string? PhoneNumber { get; set; }
        public DateTime? DateOfBirth { get; set; }
        public string? Address { get; set; }
        public bool IsOnline { get; set; }
        public DateTime CreatedAt { get; set; }
        public List<MonthlyAppointmentItem> RecentAppointments { get; set; } = [];
        public List<PaymentItem> RecentPayments { get; set; } = [];
    }

    public class MonthlyAppointmentItem
    {
        public DateTime StartAt { get; set; }
        public string DoctorName { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
    }

    public class PaymentItem
    {
        public DateTime PaidAt { get; set; }
        public decimal Amount { get; set; }
    }
}
