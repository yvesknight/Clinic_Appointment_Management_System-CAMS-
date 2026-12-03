using System.ComponentModel.DataAnnotations;

namespace ClinicAppointmentSystem.DTOs.Admin
{
    public class ConsultationServiceRequest
    {
        [Required]
        [MaxLength(300)]
        public string Name { get; set; } = string.Empty;

        [MaxLength(1000)]
        public string? Description { get; set; }

        [Range(1, int.MaxValue, ErrorMessage = "Duration must be at least 1 minute.")]
        public int DurationMinutes { get; set; }

        [Range(0, double.MaxValue, ErrorMessage = "Price must be non-negative.")]
        public decimal Price { get; set; }

        public bool IsActive { get; set; } = true;
    }
}
