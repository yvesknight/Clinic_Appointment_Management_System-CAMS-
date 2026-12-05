using System.Data;
using ClinicAppointmentSystem.Models.Auth;
using Microsoft.Data.SqlClient;

namespace ClinicAppointmentSystem.Data;

public sealed class AuthenticationRepository : IAuthenticationRepository
{
    private readonly string _connectionString;

    public AuthenticationRepository(IConfiguration configuration)
    {
        _connectionString = configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException("The DefaultConnection connection string is not configured.");
    }

    public async Task<MfaAccountState> GetMfaAccountStateAsync(int userId, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            SELECT u.MfaEnabled, m.ProtectedTotpSecret, m.ProtectedPendingSecret, m.PendingSecretExpiresAt
            FROM dbo.Users u
            LEFT JOIN dbo.UserMfaSecrets m ON m.UserId = u.UserId
            WHERE u.UserId = @UserId;";

        await using var connection = new SqlConnection(_connectionString);
        await using var command = new SqlCommand(sql, connection);
        command.Parameters.Add("@UserId", SqlDbType.Int).Value = userId;
        await connection.OpenAsync(cancellationToken);
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        if (!await reader.ReadAsync(cancellationToken))
            throw new KeyNotFoundException("Account not found.");

        return new MfaAccountState
        {
            IsEnabled = reader.GetBoolean(0),
            ProtectedTotpSecret = reader.IsDBNull(1) ? null : (byte[])reader[1],
            ProtectedPendingSecret = reader.IsDBNull(2) ? null : (byte[])reader[2],
            PendingSecretExpiresAt = reader.IsDBNull(3) ? null : reader.GetDateTime(3)
        };
    }

    public async Task<bool> SavePendingMfaSecretAsync(
        int userId,
        byte[] protectedSecret,
        DateTime expiresAt,
        CancellationToken cancellationToken = default)
    {
        const string sql = @"
            IF NOT EXISTS (SELECT 1 FROM dbo.Users WHERE UserId = @UserId AND MfaEnabled = 0) RETURN;
            IF EXISTS (SELECT 1 FROM dbo.UserMfaSecrets WHERE UserId = @UserId)
                UPDATE dbo.UserMfaSecrets SET ProtectedPendingSecret = @Secret, PendingSecretExpiresAt = @ExpiresAt WHERE UserId = @UserId;
            ELSE
                INSERT INTO dbo.UserMfaSecrets (UserId, ProtectedPendingSecret, PendingSecretExpiresAt) VALUES (@UserId, @Secret, @ExpiresAt);
            SELECT @@ROWCOUNT;";

        await using var connection = new SqlConnection(_connectionString);
        await using var command = new SqlCommand(sql, connection);
        command.Parameters.Add("@UserId", SqlDbType.Int).Value = userId;
        command.Parameters.Add("@Secret", SqlDbType.VarBinary, -1).Value = protectedSecret;
        command.Parameters.Add("@ExpiresAt", SqlDbType.DateTime2).Value = expiresAt;
        await connection.OpenAsync(cancellationToken);
        var result = await command.ExecuteScalarAsync(cancellationToken);
        return result is not null && Convert.ToInt32(result) == 1;
    }

    public async Task<bool> EnableMfaAsync(
        int userId,
        byte[] protectedSecret,
        long acceptedTotpStep,
        IReadOnlyCollection<byte[]> recoveryCodeHashes,
        CancellationToken cancellationToken = default)
    {
        await using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync(cancellationToken);
        await using var transaction = (SqlTransaction)await connection.BeginTransactionAsync(cancellationToken);

        const string saveSecretSql = @"
            UPDATE dbo.UserMfaSecrets
            SET ProtectedTotpSecret = @Secret, ProtectedPendingSecret = NULL,
                PendingSecretExpiresAt = NULL, LastAcceptedTotpStep = @TotpStep
            WHERE UserId = @UserId AND ProtectedPendingSecret IS NOT NULL
                AND PendingSecretExpiresAt > SYSUTCDATETIME();
            IF @@ROWCOUNT <> 1 RETURN;
            UPDATE dbo.Users
            SET MfaEnabled = 1, AuthVersion = AuthVersion + 1
            WHERE UserId = @UserId AND MfaEnabled = 0;
            SELECT @@ROWCOUNT;";

        await using (var command = new SqlCommand(saveSecretSql, connection, transaction))
        {
            command.Parameters.Add("@UserId", SqlDbType.Int).Value = userId;
            command.Parameters.Add("@Secret", SqlDbType.VarBinary, -1).Value = protectedSecret;
            command.Parameters.Add("@TotpStep", SqlDbType.BigInt).Value = acceptedTotpStep;
            var affected = Convert.ToInt32(await command.ExecuteScalarAsync(cancellationToken));
            if (affected != 1)
            {
                await transaction.RollbackAsync(cancellationToken);
                return false;
            }
        }

        await InsertRecoveryCodesAsync(connection, transaction, userId, recoveryCodeHashes, cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return true;
    }

    public async Task<bool> TryConsumeTotpStepAsync(int userId, long timeStep, CancellationToken cancellationToken = default)
    {
        await using var connection = new SqlConnection(_connectionString);
        await using var command = new SqlCommand(@"
            UPDATE dbo.UserMfaSecrets
            SET LastAcceptedTotpStep = @TimeStep
            WHERE UserId = @UserId AND ProtectedTotpSecret IS NOT NULL
                AND (LastAcceptedTotpStep IS NULL OR LastAcceptedTotpStep < @TimeStep);", connection);
        command.Parameters.Add("@UserId", SqlDbType.Int).Value = userId;
        command.Parameters.Add("@TimeStep", SqlDbType.BigInt).Value = timeStep;
        await connection.OpenAsync(cancellationToken);
        return await command.ExecuteNonQueryAsync(cancellationToken) == 1;
    }

    public async Task<bool> DisableMfaAsync(int userId, CancellationToken cancellationToken = default)
    {
        await using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync(cancellationToken);
        await using var transaction = (SqlTransaction)await connection.BeginTransactionAsync(cancellationToken);

        await using (var command = new SqlCommand(
            "UPDATE dbo.Users SET MfaEnabled = 0, AuthVersion = AuthVersion + 1, IsOnline = 0 WHERE UserId = @UserId AND MfaEnabled = 1;",
            connection,
            transaction))
        {
            command.Parameters.Add("@UserId", SqlDbType.Int).Value = userId;
            if (await command.ExecuteNonQueryAsync(cancellationToken) != 1)
            {
                await transaction.RollbackAsync(cancellationToken);
                return false;
            }
        }

        await using (var command = new SqlCommand("DELETE FROM dbo.UserMfaSecrets WHERE UserId = @UserId; DELETE FROM dbo.MfaRecoveryCodes WHERE UserId = @UserId;", connection, transaction))
        {
            command.Parameters.Add("@UserId", SqlDbType.Int).Value = userId;
            await command.ExecuteNonQueryAsync(cancellationToken);
        }

        await transaction.CommitAsync(cancellationToken);
        return true;
    }

    public async Task CreateMfaChallengeAsync(Guid challengeId, int userId, DateTime expiresAt, CancellationToken cancellationToken = default)
    {
        await using var connection = new SqlConnection(_connectionString);
        await using var command = new SqlCommand(
            "INSERT INTO dbo.MfaChallenges (ChallengeId, UserId, ExpiresAt) VALUES (@ChallengeId, @UserId, @ExpiresAt);",
            connection);
        command.Parameters.Add("@ChallengeId", SqlDbType.UniqueIdentifier).Value = challengeId;
        command.Parameters.Add("@UserId", SqlDbType.Int).Value = userId;
        command.Parameters.Add("@ExpiresAt", SqlDbType.DateTime2).Value = expiresAt;
        await connection.OpenAsync(cancellationToken);
        await command.ExecuteNonQueryAsync(cancellationToken);
    }

    public async Task<MfaChallengeState?> GetMfaChallengeAsync(Guid challengeId, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            SELECT UserId, ExpiresAt, AttemptCount, ConsumedAt
            FROM dbo.MfaChallenges
            WHERE ChallengeId = @ChallengeId;";

        await using var connection = new SqlConnection(_connectionString);
        await using var command = new SqlCommand(sql, connection);
        command.Parameters.Add("@ChallengeId", SqlDbType.UniqueIdentifier).Value = challengeId;
        await connection.OpenAsync(cancellationToken);
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        if (!await reader.ReadAsync(cancellationToken))
            return null;

        return new MfaChallengeState
        {
            UserId = reader.GetInt32(0),
            ExpiresAt = reader.GetDateTime(1),
            AttemptCount = reader.GetInt32(2),
            ConsumedAt = reader.IsDBNull(3) ? null : reader.GetDateTime(3)
        };
    }

    public async Task<bool> IncrementMfaChallengeAttemptAsync(Guid challengeId, CancellationToken cancellationToken = default)
    {
        await using var connection = new SqlConnection(_connectionString);
        await using var command = new SqlCommand(@"
            UPDATE dbo.MfaChallenges
            SET AttemptCount = AttemptCount + 1
            WHERE ChallengeId = @ChallengeId AND AttemptCount < 5
                AND ConsumedAt IS NULL AND ExpiresAt > SYSUTCDATETIME();", connection);
        command.Parameters.Add("@ChallengeId", SqlDbType.UniqueIdentifier).Value = challengeId;
        await connection.OpenAsync(cancellationToken);
        return await command.ExecuteNonQueryAsync(cancellationToken) == 1;
    }

    public async Task<bool> ConsumeMfaChallengeAsync(Guid challengeId, CancellationToken cancellationToken = default)
    {
        await using var connection = new SqlConnection(_connectionString);
        await using var command = new SqlCommand(@"
            UPDATE dbo.MfaChallenges
            SET ConsumedAt = SYSUTCDATETIME()
            WHERE ChallengeId = @ChallengeId AND AttemptCount < 5
                AND ConsumedAt IS NULL AND ExpiresAt > SYSUTCDATETIME();", connection);
        command.Parameters.Add("@ChallengeId", SqlDbType.UniqueIdentifier).Value = challengeId;
        await connection.OpenAsync(cancellationToken);
        return await command.ExecuteNonQueryAsync(cancellationToken) == 1;
    }

    public async Task<bool> ConsumeRecoveryCodeAsync(int userId, byte[] codeHash, CancellationToken cancellationToken = default)
    {
        await using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync(cancellationToken);
        await using var transaction = (SqlTransaction)await connection.BeginTransactionAsync(cancellationToken);
        await using (var command = new SqlCommand(@"
            UPDATE dbo.MfaRecoveryCodes
            SET UsedAt = SYSUTCDATETIME()
            WHERE UserId = @UserId AND CodeHash = @CodeHash AND UsedAt IS NULL;", connection, transaction))
        {
            command.Parameters.Add("@UserId", SqlDbType.Int).Value = userId;
            command.Parameters.Add("@CodeHash", SqlDbType.Binary, 32).Value = codeHash;
            if (await command.ExecuteNonQueryAsync(cancellationToken) != 1)
            {
                await transaction.RollbackAsync(cancellationToken);
                return false;
            }
        }
        await using (var command = new SqlCommand(
            "UPDATE dbo.Users SET AuthVersion = AuthVersion + 1 WHERE UserId = @UserId;", connection, transaction))
        {
            command.Parameters.Add("@UserId", SqlDbType.Int).Value = userId;
            await command.ExecuteNonQueryAsync(cancellationToken);
        }
        await transaction.CommitAsync(cancellationToken);
        return true;
    }

    public async Task<bool> ReplaceRecoveryCodesAsync(
        int userId,
        IReadOnlyCollection<byte[]> recoveryCodeHashes,
        CancellationToken cancellationToken = default)
    {
        await using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync(cancellationToken);
        await using var transaction = (SqlTransaction)await connection.BeginTransactionAsync(cancellationToken);
        await using (var command = new SqlCommand("DELETE FROM dbo.MfaRecoveryCodes WHERE UserId = @UserId;", connection, transaction))
        {
            command.Parameters.Add("@UserId", SqlDbType.Int).Value = userId;
            await command.ExecuteNonQueryAsync(cancellationToken);
        }
        await using (var command = new SqlCommand(@"
            UPDATE dbo.Users SET AuthVersion = AuthVersion + 1
            WHERE UserId = @UserId AND MfaEnabled = 1;", connection, transaction))
        {
            command.Parameters.Add("@UserId", SqlDbType.Int).Value = userId;
            if (await command.ExecuteNonQueryAsync(cancellationToken) != 1)
            {
                await transaction.RollbackAsync(cancellationToken);
                return false;
            }
        }
        await InsertRecoveryCodesAsync(connection, transaction, userId, recoveryCodeHashes, cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return true;
    }

    public async Task CreatePasswordResetTokenAsync(
        int userId,
        byte[] tokenHash,
        DateTime expiresAt,
        CancellationToken cancellationToken = default)
    {
        await using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync(cancellationToken);
        await using var transaction = (SqlTransaction)await connection.BeginTransactionAsync(cancellationToken);
        await using (var expireCommand = new SqlCommand(@"
            UPDATE dbo.PasswordResetTokens SET UsedAt = SYSUTCDATETIME()
            WHERE UserId = @UserId AND UsedAt IS NULL;", connection, transaction))
        {
            expireCommand.Parameters.Add("@UserId", SqlDbType.Int).Value = userId;
            await expireCommand.ExecuteNonQueryAsync(cancellationToken);
        }
        await using (var insertCommand = new SqlCommand(@"
            INSERT INTO dbo.PasswordResetTokens (UserId, TokenHash, ExpiresAt)
            VALUES (@UserId, @TokenHash, @ExpiresAt);", connection, transaction))
        {
            insertCommand.Parameters.Add("@UserId", SqlDbType.Int).Value = userId;
            insertCommand.Parameters.Add("@TokenHash", SqlDbType.Binary, 32).Value = tokenHash;
            insertCommand.Parameters.Add("@ExpiresAt", SqlDbType.DateTime2).Value = expiresAt;
            await insertCommand.ExecuteNonQueryAsync(cancellationToken);
        }
        await transaction.CommitAsync(cancellationToken);
    }

    public async Task<bool> UpdatePasswordAndInvalidateAsync(
        int userId,
        string newPasswordHash,
        CancellationToken cancellationToken = default)
    {
        await using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync(cancellationToken);
        await using var transaction = (SqlTransaction)await connection.BeginTransactionAsync(cancellationToken);
        await using (var command = new SqlCommand(@"
            UPDATE dbo.Users
            SET PasswordHash = @PasswordHash, AuthVersion = AuthVersion + 1, IsOnline = 0
            WHERE UserId = @UserId;", connection, transaction))
        {
            command.Parameters.Add("@PasswordHash", SqlDbType.NVarChar, -1).Value = newPasswordHash;
            command.Parameters.Add("@UserId", SqlDbType.Int).Value = userId;
            if (await command.ExecuteNonQueryAsync(cancellationToken) != 1)
            {
                await transaction.RollbackAsync(cancellationToken);
                return false;
            }
        }
        await using (var command = new SqlCommand(@"
            UPDATE dbo.PasswordResetTokens SET UsedAt = SYSUTCDATETIME()
            WHERE UserId = @UserId AND UsedAt IS NULL;", connection, transaction))
        {
            command.Parameters.Add("@UserId", SqlDbType.Int).Value = userId;
            await command.ExecuteNonQueryAsync(cancellationToken);
        }
        await transaction.CommitAsync(cancellationToken);
        return true;
    }

    public async Task<bool> CompletePasswordResetAsync(
        byte[] tokenHash,
        string newPasswordHash,
        CancellationToken cancellationToken = default)
    {
        await using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync(cancellationToken);
        await using var transaction = (SqlTransaction)await connection.BeginTransactionAsync(cancellationToken);

        int userId;
        await using (var command = new SqlCommand(@"
            SELECT UserId FROM dbo.PasswordResetTokens WITH (UPDLOCK, ROWLOCK)
            WHERE TokenHash = @TokenHash AND UsedAt IS NULL AND ExpiresAt > SYSUTCDATETIME();", connection, transaction))
        {
            command.Parameters.Add("@TokenHash", SqlDbType.Binary, 32).Value = tokenHash;
            var value = await command.ExecuteScalarAsync(cancellationToken);
            if (value is null)
            {
                await transaction.RollbackAsync(cancellationToken);
                return false;
            }
            userId = Convert.ToInt32(value);
        }

        await using (var updateToken = new SqlCommand(@"
            UPDATE dbo.PasswordResetTokens SET UsedAt = SYSUTCDATETIME()
            WHERE TokenHash = @TokenHash AND UsedAt IS NULL AND ExpiresAt > SYSUTCDATETIME();", connection, transaction))
        {
            updateToken.Parameters.Add("@TokenHash", SqlDbType.Binary, 32).Value = tokenHash;
            if (await updateToken.ExecuteNonQueryAsync(cancellationToken) != 1)
            {
                await transaction.RollbackAsync(cancellationToken);
                return false;
            }
        }

        await using (var updateUser = new SqlCommand(@"
            UPDATE dbo.Users SET PasswordHash = @PasswordHash, AuthVersion = AuthVersion + 1, IsOnline = 0
            WHERE UserId = @UserId;", connection, transaction))
        {
            updateUser.Parameters.Add("@PasswordHash", SqlDbType.NVarChar, -1).Value = newPasswordHash;
            updateUser.Parameters.Add("@UserId", SqlDbType.Int).Value = userId;
            await updateUser.ExecuteNonQueryAsync(cancellationToken);
        }

        await using (var invalidateTokens = new SqlCommand(@"
            UPDATE dbo.PasswordResetTokens SET UsedAt = SYSUTCDATETIME()
            WHERE UserId = @UserId AND UsedAt IS NULL;", connection, transaction))
        {
            invalidateTokens.Parameters.Add("@UserId", SqlDbType.Int).Value = userId;
            await invalidateTokens.ExecuteNonQueryAsync(cancellationToken);
        }

        await transaction.CommitAsync(cancellationToken);
        return true;
    }

    private static async Task InsertRecoveryCodesAsync(
        SqlConnection connection,
        SqlTransaction transaction,
        int userId,
        IReadOnlyCollection<byte[]> hashes,
        CancellationToken cancellationToken)
    {
        foreach (var hash in hashes)
        {
            await using var command = new SqlCommand(@"
                INSERT INTO dbo.MfaRecoveryCodes (UserId, CodeHash) VALUES (@UserId, @CodeHash);", connection, transaction);
            command.Parameters.Add("@UserId", SqlDbType.Int).Value = userId;
            command.Parameters.Add("@CodeHash", SqlDbType.Binary, 32).Value = hash;
            await command.ExecuteNonQueryAsync(cancellationToken);
        }
    }
}
