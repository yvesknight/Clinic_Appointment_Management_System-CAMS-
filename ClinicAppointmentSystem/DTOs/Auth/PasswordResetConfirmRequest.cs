using System.ComponentModel.DataAnnotations;

namespace ClinicAppointmentSystem.DTOs.Auth;

public sealed class PasswordResetConfirmRequest
{
    [Required]
    [StringLength(128)]
    public string Token { get; set; } = string.Empty;

    [Required]
    [MinLength(12, ErrorMessage = "Password must be at least 12 characters.")]
    [MaxLength(72, ErrorMessage = "Password must not exceed 72 characters.")]
    public string NewPassword { get; set; } = string.Empty;

    [Required]
    [Compare(nameof(NewPassword), ErrorMessage = "Passwords do not match.")]
    public string ConfirmPassword { get; set; } = string.Empty;
}
