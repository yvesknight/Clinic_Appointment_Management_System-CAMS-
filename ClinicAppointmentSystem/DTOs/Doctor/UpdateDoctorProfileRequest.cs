using System.ComponentModel.DataAnnotations;

namespace ClinicAppointmentSystem.DTOs.Doctor
{
    public class UpdateDoctorProfileRequest
    {
        [Required]
        [MaxLength(300)]
        public string FullName { get; set; } = string.Empty;

        [Required]
        [EmailAddress]
        public string Email { get; set; } = string.Empty;

        [MaxLength(60)]
        public string? Phone { get; set; }

        [Range(1, int.MaxValue, ErrorMessage = "A valid specialization must be selected.")]
        public int SpecializationId { get; set; }

        [MaxLength(200)]
        public string? LicenseNumber { get; set; }

        [MaxLength(1000)]
        public string? Qualifications { get; set; }

        [Range(0, 70)]
        public int YearsOfExperience { get; set; }

        [MaxLength(2000)]
        public string? Bio { get; set; }
    }
}
