using System.Security.Cryptography;
using System.Text;
using ClinicAppointmentSystem.Data;
using ClinicAppointmentSystem.DTOs.Auth;
using Microsoft.AspNetCore.DataProtection;

namespace ClinicAppointmentSystem.Services;

public sealed class MfaService
{
    private static readonly TimeSpan ChallengeLifetime = TimeSpan.FromMinutes(5);
    private const int RecoveryCodeCount = 10;

    private readonly IAuthenticationRepository _authenticationRepository;
    private readonly TotpService _totpService;
    private readonly IDataProtector _secretProtector;
    private readonly IDataProtector _challengeProtector;

    public MfaService(
        IAuthenticationRepository authenticationRepository,
        TotpService totpService,
        IDataProtectionProvider dataProtectionProvider)
    {
        _authenticationRepository = authenticationRepository;
        _totpService = totpService;
        _secretProtector = dataProtectionProvider.CreateProtector("MediQueue.Authentication.TotpSecret.v1");
        _challengeProtector = dataProtectionProvider.CreateProtector("MediQueue.Authentication.MfaChallenge.v1");
    }

    public async Task<string> CreateLoginChallengeAsync(int userId, CancellationToken cancellationToken = default)
    {
        var challengeId = Guid.NewGuid();
        var expiresAt = DateTime.UtcNow.Add(ChallengeLifetime);
        await _authenticationRepository.CreateMfaChallengeAsync(challengeId, userId, expiresAt, cancellationToken);
        return _challengeProtector.Protect($"{challengeId:N}|{userId}|{expiresAt.Ticks}");
    }

    public async Task<int?> VerifyLoginChallengeAsync(MfaChallengeRequest request, CancellationToken cancellationToken = default)
    {
        if (!TryReadChallenge(request.ChallengeToken, out var challengeId, out var userId, out var tokenExpiry)
            || tokenExpiry <= DateTime.UtcNow)
            return null;

        var challenge = await _authenticationRepository.GetMfaChallengeAsync(challengeId, cancellationToken);
        if (challenge is null || challenge.UserId != userId || challenge.ExpiresAt <= DateTime.UtcNow
            || challenge.ExpiresAt.Ticks != tokenExpiry.Ticks || challenge.ConsumedAt.HasValue || challenge.AttemptCount >= 5)
            return null;

        var state = await _authenticationRepository.GetMfaAccountStateAsync(userId, cancellationToken);
        if (!state.IsEnabled || state.ProtectedTotpSecret is null)
            return null;

        var valid = false;
        if (!string.IsNullOrWhiteSpace(request.Code) && string.IsNullOrWhiteSpace(request.RecoveryCode))
        {
            var secret = UnprotectSecret(state.ProtectedTotpSecret);
            var timeStep = _totpService.VerifyStep(secret, request.Code);
            valid = timeStep.HasValue
                && await _authenticationRepository.TryConsumeTotpStepAsync(userId, timeStep.Value, cancellationToken);
        }
        else if (!string.IsNullOrWhiteSpace(request.RecoveryCode) && string.IsNullOrWhiteSpace(request.Code))
        {
            valid = await _authenticationRepository.ConsumeRecoveryCodeAsync(
                userId, HashRecoveryCode(request.RecoveryCode), cancellationToken);
        }

        if (!valid)
        {
            await _authenticationRepository.IncrementMfaChallengeAttemptAsync(challengeId, cancellationToken);
            return null;
        }

        return await _authenticationRepository.ConsumeMfaChallengeAsync(challengeId, cancellationToken)
            ? userId
            : null;
    }

    public async Task<MfaSetupResponse?> BeginEnrollmentAsync(
        int userId,
        string email,
        CancellationToken cancellationToken = default)
    {
        var state = await _authenticationRepository.GetMfaAccountStateAsync(userId, cancellationToken);
        if (state.IsEnabled)
            return null;

        var secret = _totpService.GenerateSecret();
        var encodedSecret = _totpService.EncodeSecret(secret);
        var protectedSecret = ProtectSecret(secret);
        var expiresAt = DateTime.UtcNow.AddMinutes(10);
        if (!await _authenticationRepository.SavePendingMfaSecretAsync(userId, protectedSecret, expiresAt, cancellationToken))
            return null;

        var provisioningUri = _totpService.CreateProvisioningUri(email, encodedSecret);
        return new MfaSetupResponse
        {
            ManualSetupKey = encodedSecret,
            ProvisioningUri = provisioningUri,
            QrCodeDataUri = _totpService.CreateQrCodeDataUri(provisioningUri)
        };
    }

    public async Task<bool> IsEnabledAsync(int userId, CancellationToken cancellationToken = default)
    {
        var state = await _authenticationRepository.GetMfaAccountStateAsync(userId, cancellationToken);
        return state.IsEnabled;
    }

    public async Task<IReadOnlyList<string>?> ConfirmEnrollmentAsync(
        int userId,
        string code,
        CancellationToken cancellationToken = default)
    {
        var state = await _authenticationRepository.GetMfaAccountStateAsync(userId, cancellationToken);
        if (state.IsEnabled || state.ProtectedPendingSecret is null
            || !state.PendingSecretExpiresAt.HasValue || state.PendingSecretExpiresAt.Value <= DateTime.UtcNow)
            return null;

        var secret = UnprotectSecret(state.ProtectedPendingSecret);
        var timeStep = _totpService.VerifyStep(secret, code);
        if (!timeStep.HasValue)
            return null;

        var recoveryCodes = GenerateRecoveryCodes();
        var hashes = recoveryCodes.Select(HashRecoveryCode).ToArray();
        var enabled = await _authenticationRepository.EnableMfaAsync(
            userId, state.ProtectedPendingSecret, timeStep.Value, hashes, cancellationToken);
        return enabled ? recoveryCodes : null;
    }

    public async Task<bool> DisableAsync(int userId, string code, CancellationToken cancellationToken = default)
    {
        var state = await _authenticationRepository.GetMfaAccountStateAsync(userId, cancellationToken);
        if (!state.IsEnabled || state.ProtectedTotpSecret is null)
            return false;

        var secret = UnprotectSecret(state.ProtectedTotpSecret);
        var timeStep = _totpService.VerifyStep(secret, code);
        return timeStep.HasValue
            && await _authenticationRepository.TryConsumeTotpStepAsync(userId, timeStep.Value, cancellationToken)
            && await _authenticationRepository.DisableMfaAsync(userId, cancellationToken);
    }

    public async Task<IReadOnlyList<string>?> RegenerateRecoveryCodesAsync(
        int userId,
        string code,
        CancellationToken cancellationToken = default)
    {
        var state = await _authenticationRepository.GetMfaAccountStateAsync(userId, cancellationToken);
        if (!state.IsEnabled || state.ProtectedTotpSecret is null)
            return null;

        var secret = UnprotectSecret(state.ProtectedTotpSecret);
        var timeStep = _totpService.VerifyStep(secret, code);
        if (!timeStep.HasValue
            || !await _authenticationRepository.TryConsumeTotpStepAsync(userId, timeStep.Value, cancellationToken))
            return null;

        var recoveryCodes = GenerateRecoveryCodes();
        return await _authenticationRepository.ReplaceRecoveryCodesAsync(
            userId, recoveryCodes.Select(HashRecoveryCode).ToArray(), cancellationToken)
            ? recoveryCodes
            : null;
    }

    private byte[] ProtectSecret(byte[] secret)
        => Encoding.UTF8.GetBytes(_secretProtector.Protect(Convert.ToBase64String(secret)));

    private byte[] UnprotectSecret(byte[] protectedSecret)
        => Convert.FromBase64String(_secretProtector.Unprotect(Encoding.UTF8.GetString(protectedSecret)));

    private bool TryReadChallenge(string token, out Guid challengeId, out int userId, out DateTime expiresAt)
    {
        challengeId = default;
        userId = default;
        expiresAt = default;
        try
        {
            var parts = _challengeProtector.Unprotect(token).Split('|');
            return parts.Length == 3
                && Guid.TryParseExact(parts[0], "N", out challengeId)
                && int.TryParse(parts[1], out userId)
                && long.TryParse(parts[2], out var ticks)
                && TryGetUtcDateTime(ticks, out expiresAt);
        }
        catch (CryptographicException)
        {
            return false;
        }
        catch (FormatException)
        {
            return false;
        }
        catch (ArgumentOutOfRangeException)
        {
            return false;
        }
    }

    private static bool TryGetUtcDateTime(long ticks, out DateTime value)
    {
        value = default;
        if (ticks < DateTime.MinValue.Ticks || ticks > DateTime.MaxValue.Ticks)
            return false;
        value = new DateTime(ticks, DateTimeKind.Utc);
        return true;
    }

    private static IReadOnlyList<string> GenerateRecoveryCodes()
    {
        var codes = new List<string>(RecoveryCodeCount);
        for (var index = 0; index < RecoveryCodeCount; index++)
        {
            var value = Convert.ToHexString(RandomNumberGenerator.GetBytes(16));
            codes.Add($"{value[..8]}-{value[8..16]}-{value[16..24]}-{value[24..]}");
        }
        return codes;
    }

    private static byte[] HashRecoveryCode(string code)
    {
        var normalized = code.Replace("-", string.Empty, StringComparison.Ordinal)
            .Replace(" ", string.Empty, StringComparison.Ordinal)
            .ToUpperInvariant();
        return SHA256.HashData(Encoding.ASCII.GetBytes(normalized));
    }
}
