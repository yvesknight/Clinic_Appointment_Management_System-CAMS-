using ClinicAppointmentSystem.Models.Auth;

namespace ClinicAppointmentSystem.Data;

public interface IAuthenticationRepository
{
    Task<MfaAccountState> GetMfaAccountStateAsync(int userId, CancellationToken cancellationToken = default);
    Task<bool> SavePendingMfaSecretAsync(int userId, byte[] protectedSecret, DateTime expiresAt, CancellationToken cancellationToken = default);
    Task<bool> EnableMfaAsync(int userId, byte[] protectedSecret, long acceptedTotpStep, IReadOnlyCollection<byte[]> recoveryCodeHashes, CancellationToken cancellationToken = default);
    Task<bool> TryConsumeTotpStepAsync(int userId, long timeStep, CancellationToken cancellationToken = default);
    Task<bool> DisableMfaAsync(int userId, CancellationToken cancellationToken = default);
    Task CreateMfaChallengeAsync(Guid challengeId, int userId, DateTime expiresAt, CancellationToken cancellationToken = default);
    Task<MfaChallengeState?> GetMfaChallengeAsync(Guid challengeId, CancellationToken cancellationToken = default);
    Task<bool> IncrementMfaChallengeAttemptAsync(Guid challengeId, CancellationToken cancellationToken = default);
    Task<bool> ConsumeMfaChallengeAsync(Guid challengeId, CancellationToken cancellationToken = default);
    Task<bool> ConsumeRecoveryCodeAsync(int userId, byte[] codeHash, CancellationToken cancellationToken = default);
    Task<bool> ReplaceRecoveryCodesAsync(int userId, IReadOnlyCollection<byte[]> recoveryCodeHashes, CancellationToken cancellationToken = default);
    Task CreatePasswordResetTokenAsync(int userId, byte[] tokenHash, DateTime expiresAt, CancellationToken cancellationToken = default);
    Task<bool> UpdatePasswordAndInvalidateAsync(int userId, string newPasswordHash, CancellationToken cancellationToken = default);
    Task<bool> CompletePasswordResetAsync(byte[] tokenHash, string newPasswordHash, CancellationToken cancellationToken = default);
}
