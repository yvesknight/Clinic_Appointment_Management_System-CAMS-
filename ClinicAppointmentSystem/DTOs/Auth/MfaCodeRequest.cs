using System.ComponentModel.DataAnnotations;

namespace ClinicAppointmentSystem.DTOs.Auth;

public sealed class MfaCodeRequest
{
    [Required]
    [RegularExpression("^\\d{6}$", ErrorMessage = "Enter a valid six-digit authenticator code.")]
    public string Code { get; set; } = string.Empty;
}
