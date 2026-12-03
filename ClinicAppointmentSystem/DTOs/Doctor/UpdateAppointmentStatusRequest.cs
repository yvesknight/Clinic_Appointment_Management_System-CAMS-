using System.ComponentModel.DataAnnotations;

namespace ClinicAppointmentSystem.DTOs.Doctor
{
    public class UpdateAppointmentStatusRequest
    {
        [Required]
        [RegularExpression("^(Confirmed|Completed|Cancelled|NoShow)$",
            ErrorMessage = "Status must be Confirmed, Completed, Cancelled, or NoShow.")]
        public string Status { get; set; } = string.Empty;
    }
}
