namespace ClinicAppointmentSystem.DTOs.Auth;

public sealed class RecoveryCodesResponse
{
    public IReadOnlyList<string> RecoveryCodes { get; set; } = [];
    public string AccessToken { get; set; } = string.Empty;
}
