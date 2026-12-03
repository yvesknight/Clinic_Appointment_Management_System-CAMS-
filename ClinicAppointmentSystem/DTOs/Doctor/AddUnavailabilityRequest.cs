using System.ComponentModel.DataAnnotations;

namespace ClinicAppointmentSystem.DTOs.Doctor
{
    public class AddUnavailabilityRequest
    {
        [Required]
        public DateTime StartAt { get; set; }

        [Required]
        public DateTime EndAt { get; set; }

        [MaxLength(500)]
        public string? Reason { get; set; }
    }
}
