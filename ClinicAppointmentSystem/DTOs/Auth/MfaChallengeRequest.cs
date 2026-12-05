using System.ComponentModel.DataAnnotations;

namespace ClinicAppointmentSystem.DTOs.Auth;

public sealed class MfaChallengeRequest
{
    [Required]
    [StringLength(1024)]
    public string ChallengeToken { get; set; } = string.Empty;

    [StringLength(6, MinimumLength = 6)]
    public string? Code { get; set; }

    [StringLength(64)]
    public string? RecoveryCode { get; set; }
}
