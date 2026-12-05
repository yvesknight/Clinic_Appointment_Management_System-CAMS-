namespace ClinicAppointmentSystem.Models.Auth;

public sealed class MfaAccountState
{
    public bool IsEnabled { get; init; }
    public byte[]? ProtectedTotpSecret { get; init; }
    public byte[]? ProtectedPendingSecret { get; init; }
    public DateTime? PendingSecretExpiresAt { get; init; }
}
