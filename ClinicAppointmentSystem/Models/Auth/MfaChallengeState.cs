namespace ClinicAppointmentSystem.Models.Auth;

public sealed class MfaChallengeState
{
    public int UserId { get; init; }
    public DateTime ExpiresAt { get; init; }
    public int AttemptCount { get; init; }
    public DateTime? ConsumedAt { get; init; }
}
