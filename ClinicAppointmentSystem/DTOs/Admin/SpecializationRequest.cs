using System.ComponentModel.DataAnnotations;

namespace ClinicAppointmentSystem.DTOs.Admin
{
    public class SpecializationRequest
    {
        [Required]
        [MaxLength(200)]
        public string Name { get; set; } = string.Empty;

        [MaxLength(1000)]
        public string? Description { get; set; }

        public bool IsActive { get; set; } = true;
    }
}
