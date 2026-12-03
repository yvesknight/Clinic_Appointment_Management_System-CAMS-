using System.ComponentModel.DataAnnotations;

namespace ClinicAppointmentSystem.DTOs.Patient
{
    public class UpdatePatientProfileRequest
    {
        [Required]
        [MaxLength(300)]
        public string FullName { get; set; } = string.Empty;

        [MaxLength(60)]
        public string? PhoneNumber { get; set; }

        [MaxLength(300)]
        public string? Address { get; set; }
    }
}
