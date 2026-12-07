using System.ComponentModel.DataAnnotations;

namespace ClinicAppointmentSystem.DTOs.Doctor
{
    public class UpdateAppointmentStatusRequest
    {
        [Required]
        [RegularExpression("^(Approved|Completed|Cancelled)$",
            ErrorMessage = "Status must be Approved, Completed, or Cancelled.")]
        public string Status { get; set; } = string.Empty;
    }
}
