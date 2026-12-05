using OtpNet;
using QRCoder;

namespace ClinicAppointmentSystem.Services;

public sealed class TotpService
{
    public byte[] GenerateSecret() => KeyGeneration.GenerateRandomKey(20);

    public string EncodeSecret(byte[] secret) => Base32Encoding.ToString(secret);

    public long? VerifyStep(byte[] secret, string? code)
    {
        if (code is null || code.Length != 6 || code.Any(character => character is < '0' or > '9'))
            return null;

        var totp = new Totp(secret, step: 30, totpSize: 6);
        return totp.VerifyTotp(code, out var timeStep, VerificationWindow.RfcSpecifiedNetworkDelay)
            ? timeStep
            : null;
    }

    public bool Verify(byte[] secret, string? code) => VerifyStep(secret, code).HasValue;

    public string CreateProvisioningUri(string accountName, string secret)
    {
        const string issuer = "MediQueue Clinic";
        var label = Uri.EscapeDataString($"{issuer}:{accountName}");
        var encodedIssuer = Uri.EscapeDataString(issuer);
        var encodedAccount = Uri.EscapeDataString(accountName);
        return $"otpauth://totp/{label}?secret={secret}&issuer={encodedIssuer}&algorithm=SHA1&digits=6&period=30&account={encodedAccount}";
    }

    public string CreateQrCodeDataUri(string provisioningUri)
    {
        using var generator = new QRCodeGenerator();
        using var qrData = generator.CreateQrCode(provisioningUri, QRCodeGenerator.ECCLevel.Q);
        var qrCode = new PngByteQRCode(qrData);
        return $"data:image/png;base64,{Convert.ToBase64String(qrCode.GetGraphic(5))}";
    }
}
