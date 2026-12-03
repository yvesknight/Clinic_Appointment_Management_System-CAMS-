using System.ComponentModel.DataAnnotations;

namespace ClinicAppointmentSystem.DTOs.Patient
{
    public class BookAppointmentRequest
    {
        [Required]
        [Range(1, int.MaxValue, ErrorMessage = "A valid doctor must be selected.")]
        public int DoctorId { get; set; }

        [Required]
        [Range(1, int.MaxValue, ErrorMessage = "A valid service must be selected.")]
        public int ServiceId { get; set; }

        [Required]
        public DateTime StartAt { get; set; }

        [Required]
        public DateTime EndAt { get; set; }
    }
}
