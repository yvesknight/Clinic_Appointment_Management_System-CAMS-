using System.ComponentModel.DataAnnotations;

namespace ClinicAppointmentSystem.DTOs.Patient
{
    public class RescheduleAppointmentRequest
    {
        [Required]
        public DateTime NewStartAt { get; set; }

        [Required]
        public DateTime NewEndAt { get; set; }
    }
}
