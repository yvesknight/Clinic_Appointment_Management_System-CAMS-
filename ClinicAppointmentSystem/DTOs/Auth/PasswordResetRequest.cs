using System.ComponentModel.DataAnnotations;

namespace ClinicAppointmentSystem.DTOs.Auth;

public sealed class PasswordResetRequest
{
    [Required]
    [EmailAddress]
    public string Email { get; set; } = string.Empty;
}
