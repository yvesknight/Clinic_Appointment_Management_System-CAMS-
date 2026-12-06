namespace ClinicAppointmentSystem.Models
{
    public class Doctor
    {
        public int DoctorId { get; set; }
        public int UserId { get; set; }
        public string FullName { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string? PhoneNumber { get; set; }
        public int? SpecializationId { get; set; }
        public string? SpecializationName { get; set; }
        public string? LicenseNumber { get; set; }
        public string? Qualifications { get; set; }
        public int YearsOfExperience { get; set; }
        public string? Biography { get; set; }
        public string? ProfilePicturePath { get; set; }
        public string? CertificatePath { get; set; }
        public string ApprovalStatus { get; set; } = "Pending";
        public DateTime? ApprovalRequestSentAt { get; set; }
        public DateTime CreatedAt { get; set; }
    }
}
