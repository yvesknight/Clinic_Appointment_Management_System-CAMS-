using System.ComponentModel.DataAnnotations;

namespace ClinicAppointmentSystem.DTOs.Doctor
{
    public class UpdateDoctorProfileRequest
    {
        [Required]
        [MaxLength(300)]
        public string FullName { get; set; } = string.Empty;

        [MaxLength(60)]
        public string? Phone { get; set; }

        [MaxLength(20)]
        public string? Gender { get; set; }

        public DateTime? DateOfBirth { get; set; }

        [Range(1, int.MaxValue, ErrorMessage = "Select a valid specialization.")]
        public int? SpecializationId { get; set; }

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
