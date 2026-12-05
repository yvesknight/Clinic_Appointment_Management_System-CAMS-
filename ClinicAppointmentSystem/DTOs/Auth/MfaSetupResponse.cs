namespace ClinicAppointmentSystem.DTOs.Auth;

public sealed class MfaSetupResponse
{
    public string ManualSetupKey { get; set; } = string.Empty;
    public string ProvisioningUri { get; set; } = string.Empty;
    public string QrCodeDataUri { get; set; } = string.Empty;
}
