using System.ComponentModel.DataAnnotations;
using ClinicAppointmentSystem.Data;
using ClinicAppointmentSystem.DTOs.Auth;
using ClinicAppointmentSystem.Models;
using ClinicAppointmentSystem.Models.Auth;
using ClinicAppointmentSystem.Services;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using OtpNet;
using Xunit;

namespace ClinicAppointmentSystem.Tests;

public sealed class AuthenticationTests
{
    [Fact]
    public void PasswordHasher_HashesAndVerifiesPasswords()
    {
        var hash = PasswordHasher.HashPassword("A strong password 123!");

        Assert.NotEqual("A strong password 123!", hash);
        Assert.True(PasswordHasher.VerifyPassword("A strong password 123!", hash));
        Assert.False(PasswordHasher.VerifyPassword("A different password", hash));
    }

    [Theory]
    [InlineData("Short1!", false)]
    [InlineData("Valid password 123!", true)]
    public void PasswordPolicy_EnforcesMinimumLength(string password, bool expected)
        => Assert.Equal(expected, PasswordPolicy.IsValid(password));

    [Fact]
    public void PasswordPolicy_RejectsMoreThan72Utf8Bytes()
        => Assert.False(PasswordPolicy.IsValid(new string('é', 37)));

    [Fact]
    public void RegisterRequest_OnlyAllowsPatientOrDoctorRoles()
    {
        Assert.True(IsValid(new RegisterRequest { FullName = "Patient Example", Email = "p@example.test", Password = "A valid password 123!", ConfirmPassword = "A valid password 123!", Role = "Patient" }));
        Assert.True(IsValid(new RegisterRequest { FullName = "Doctor Example", Email = "d@example.test", Password = "A valid password 123!", ConfirmPassword = "A valid password 123!", Role = "Doctor" }));
        Assert.False(IsValid(new RegisterRequest { FullName = "Admin Example", Email = "a@example.test", Password = "A valid password 123!", ConfirmPassword = "A valid password 123!", Role = "Admin" }));
        Assert.False(IsValid(new RegisterRequest { FullName = "Super Example", Email = "s@example.test", Password = "A valid password 123!", ConfirmPassword = "A valid password 123!", Role = "SuperAdmin" }));
    }

    [Fact]
    public async Task LoginAsync_RequiresMfaEnrollmentBeforeIssuingAccessToken()
    {
        var user = CreateUser("Patient");
        var (service, userRepository, _, _) = CreateService(user);

        var result = await service.LoginAsync(
            user.Email,
            "Correct horse battery staple 123!");

        Assert.NotNull(result);
        Assert.True(result.RequiresMfaEnrollment);
        Assert.False(result.RequiresMfa);
        Assert.NotEmpty(result.EnrollmentToken);
        Assert.Empty(result.AccessToken);
        Assert.Equal("Patient", result.Role);
        Assert.False(userRepository.IsOnline);
    }

    [Fact]
    public async Task LoginAsync_RejectsInvalidCredentials()
    {
        var user = CreateUser("Patient");
        var (service, _, _, _) = CreateService(user);

        var result = await service.LoginAsync(user.Email, "wrong password");

        Assert.Null(result);
    }

    [Fact]
    public async Task LoginAsync_ReturnsPendingApprovalForUnapprovedDoctor()
    {
        var user = CreateUser("Doctor");
        var (service, _, _, _) = CreateService(user, doctorApprovalStatus: "Pending");

        var result = await service.LoginAsync(user.Email, "Correct horse battery staple 123!");

        Assert.NotNull(result);
        Assert.Equal("Pending Approval", result.DeniedReason);
        Assert.Empty(result.AccessToken);
    }

    [Fact]
    public async Task LoginAsync_ReturnsDeclinedForRejectedDoctor()
    {
        var user = CreateUser("Doctor");
        var (service, _, _, _) = CreateService(user, doctorApprovalStatus: "Declined");

        var result = await service.LoginAsync(user.Email, "Correct horse battery staple 123!");

        Assert.NotNull(result);
        Assert.Equal("Registration Declined", result.DeniedReason);
        Assert.Empty(result.AccessToken);
    }

    [Fact]
    public async Task LoginAsync_WithMfaReturnsChallengeWithoutAccessToken()
    {
        var user = CreateUser("Patient");
        user.MfaEnabled = true;
        var (service, userRepository, _, _) = CreateService(user);

        var result = await service.LoginAsync(user.Email, "Correct horse battery staple 123!");

        Assert.NotNull(result);
        Assert.True(result.RequiresMfa);
        Assert.NotEmpty(result.MfaChallengeToken);
        Assert.Empty(result.AccessToken);
        Assert.False(userRepository.IsOnline);
    }

    [Fact]
    public async Task MfaEnrollment_RequiresValidTotpAndReturnsRecoveryCodes()
    {
        var repository = new FakeAuthenticationRepository();
        using var provider = CreateDataProtectionProvider();
        var totpService = new TotpService();
        var service = new MfaService(repository, totpService, provider.GetRequiredService<IDataProtectionProvider>());

        var setup = await service.BeginEnrollmentAsync(7, "patient@example.test");
        Assert.NotNull(setup);
        Assert.StartsWith("otpauth://totp/", setup.ProvisioningUri);
        Assert.StartsWith("data:image/png;base64,", setup.QrCodeDataUri);
        Assert.NotEmpty(setup.ManualSetupKey);

        Assert.Null(await service.ConfirmEnrollmentAsync(7, "000000"));

        var secret = Base32Encoding.ToBytes(setup.ManualSetupKey);
        var code = new OtpNet.Totp(secret).ComputeTotp(DateTime.UtcNow);
        var recoveryCodes = await service.ConfirmEnrollmentAsync(7, code);

        Assert.NotNull(recoveryCodes);
        Assert.Equal(10, recoveryCodes.Count);
        Assert.True(repository.AccountState.IsEnabled);
        Assert.Null(repository.AccountState.ProtectedPendingSecret);
    }

    [Fact]
    public async Task MfaLoginChallenge_ValidTotpConsumesChallengeAndIssuesSession()
    {
        var user = CreateUser("Patient");
        user.MfaEnabled = true;
        var (authentication, _, dependencies, mfaService) = CreateService(user);
        using var provider = dependencies;
        var setup = await mfaService.BeginEnrollmentAsync(user.UserId, user.Email);
        Assert.NotNull(setup);
        var secret = Base32Encoding.ToBytes(setup.ManualSetupKey);
        var totp = new OtpNet.Totp(secret);
        var recoveryCodes = await mfaService.ConfirmEnrollmentAsync(
            user.UserId, totp.ComputeTotp(DateTime.UtcNow));
        Assert.NotNull(recoveryCodes);

        var challenge = await authentication.LoginAsync(user.Email, "Correct horse battery staple 123!");
        Assert.NotNull(challenge);
        Assert.True(challenge.RequiresMfa);
        var repository = dependencies.GetRequiredService<FakeAuthenticationRepository>();
        repository.LastAcceptedTotpStep = null;
        var code = totp.ComputeTotp(DateTime.UtcNow);

        var result = await authentication.VerifyMfaLoginAsync(new MfaChallengeRequest
        {
            ChallengeToken = challenge.MfaChallengeToken,
            Code = code
        });

        Assert.NotNull(result);
        Assert.False(result.RequiresMfa);
        Assert.NotEmpty(result.AccessToken);
        Assert.True(repository.LastChallengeConsumed);
    }

    [Fact]
    public async Task MfaLoginChallenge_RejectsInvalidCode()
    {
        var repository = new FakeAuthenticationRepository();
        using var provider = CreateDataProtectionProvider();
        var service = new MfaService(repository, new TotpService(), provider.GetRequiredService<IDataProtectionProvider>());
        var setup = await service.BeginEnrollmentAsync(7, "patient@example.test");
        var secret = Base32Encoding.ToBytes(setup!.ManualSetupKey);
        await service.ConfirmEnrollmentAsync(7, new OtpNet.Totp(secret).ComputeTotp(DateTime.UtcNow));
        repository.LastAcceptedTotpStep = null;
        var token = await service.CreateLoginChallengeAsync(7);

        var result = await service.VerifyLoginChallengeAsync(new MfaChallengeRequest { ChallengeToken = token, Code = "123456" });

        Assert.Null(result);
        Assert.Equal(1, repository.ChallengeAttemptCount);
    }

    [Fact]
    public async Task RecoveryCode_IsSingleUse()
    {
        var repository = new FakeAuthenticationRepository();
        using var provider = CreateDataProtectionProvider();
        var service = new MfaService(repository, new TotpService(), provider.GetRequiredService<IDataProtectionProvider>());
        var setup = await service.BeginEnrollmentAsync(7, "patient@example.test");
        var secret = Base32Encoding.ToBytes(setup!.ManualSetupKey);
        var recoveryCodes = await service.ConfirmEnrollmentAsync(7, new OtpNet.Totp(secret).ComputeTotp(DateTime.UtcNow));
        Assert.NotNull(recoveryCodes);

        var firstChallenge = await service.CreateLoginChallengeAsync(7);
        Assert.Equal(7, await service.VerifyLoginChallengeAsync(new MfaChallengeRequest
        {
            ChallengeToken = firstChallenge,
            RecoveryCode = recoveryCodes[0]
        }));

        var secondChallenge = await service.CreateLoginChallengeAsync(7);
        Assert.Null(await service.VerifyLoginChallengeAsync(new MfaChallengeRequest
        {
            ChallengeToken = secondChallenge,
            RecoveryCode = recoveryCodes[0]
        }));
    }

    [Fact]
    public async Task PasswordReset_RejectsExpiredAndReusedTokens()
    {
        var user = CreateUser("Patient");
        var (service, _, dependencies, _) = CreateService(user);
        using var provider = dependencies;
        var repository = dependencies.GetRequiredService<FakeAuthenticationRepository>();
        var emailSender = dependencies.GetRequiredService<FakeEmailSender>();

        Assert.True(await service.RequestPasswordResetAsync(user.Email));
        repository.ExpireResetTokens();
        Assert.False(await service.ResetPasswordAsync(emailSender.LastResetToken!, "Replacement password 123!"));

        Assert.True(await service.RequestPasswordResetAsync(user.Email));
        var token = emailSender.LastResetToken!;
        Assert.True(await service.ResetPasswordAsync(token, "Replacement password 123!"));
        Assert.False(await service.ResetPasswordAsync(token, "Another replacement 123!"));
    }

    [Fact]
    public async Task DisableMfa_RequiresPasswordAndValidTotp()
    {
        var user = CreateUser("Patient");
        user.MfaEnabled = true;
        var (authentication, _, dependencies, mfa) = CreateService(user);
        using var provider = dependencies;
        var repository = dependencies.GetRequiredService<FakeAuthenticationRepository>();
        var setup = await mfa.BeginEnrollmentAsync(user.UserId, user.Email);
        Assert.NotNull(setup);
        var secret = Base32Encoding.ToBytes(setup.ManualSetupKey);
        await mfa.ConfirmEnrollmentAsync(user.UserId, new OtpNet.Totp(secret).ComputeTotp(DateTime.UtcNow));
        repository.LastAcceptedTotpStep = null;

        Assert.False(await authentication.DisableMfaAsync(user.UserId, "wrong password", "123456"));
        var code = new OtpNet.Totp(secret).ComputeTotp(DateTime.UtcNow);
        Assert.True(await authentication.DisableMfaAsync(user.UserId, "Correct horse battery staple 123!", code));
        Assert.False(repository.AccountState.IsEnabled);
    }

    private static bool IsValid(object value)
    {
        var context = new ValidationContext(value);
        return Validator.TryValidateObject(value, context, new List<ValidationResult>(), validateAllProperties: true);
    }

    private static User CreateUser(string role) => new()
    {
        UserId = 7,
        FullName = "Test User",
        Email = "user@example.test",
        PasswordHash = PasswordHasher.HashPassword("Correct horse battery staple 123!"),
        Role = role,
        IsActive = true,
        AuthVersion = 0
    };

    private static (AuthenticationService Service, FakeUserRepository Users, ServiceProvider Dependencies, MfaService Mfa) CreateService(
        User user, string doctorApprovalStatus = "Active")
    {
        var services = new ServiceCollection();
        services.AddDataProtection();
        services.AddSingleton(new FakeAuthenticationRepository());
        services.AddSingleton<IAuthenticationRepository>(provider => provider.GetRequiredService<FakeAuthenticationRepository>());
        var userRepository = new FakeUserRepository(user);
        services.AddSingleton<IAuthenticationUserRepository>(userRepository);
        services.AddSingleton<IAuthenticationDoctorRepository>(new FakeDoctorRepository(doctorApprovalStatus));
        services.AddSingleton<FakeEmailSender>();
        services.AddSingleton<IEmailSender>(provider => provider.GetRequiredService<FakeEmailSender>());
        var provider = services.BuildServiceProvider();
        var configuration = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["Jwt:Key"] = "unit-test-signing-key-that-is-at-least-32-bytes-long",
            ["Jwt:Issuer"] = "ClinicAppointmentSystem",
            ["Jwt:Audience"] = "ClinicAppointmentClients",
            ["Jwt:ExpiryMinutes"] = "60"
        }).Build();
        var mfaService = new MfaService(provider.GetRequiredService<IAuthenticationRepository>(), new TotpService(), provider.GetRequiredService<IDataProtectionProvider>());
        var service = new AuthenticationService(userRepository, new FakeDoctorRepository(doctorApprovalStatus), provider.GetRequiredService<IAuthenticationRepository>(), mfaService, new JwtService(configuration), provider.GetRequiredService<IEmailSender>(), NullLogger<AuthenticationService>.Instance);
        return (service, userRepository, provider, mfaService);
    }

    private static ServiceProvider CreateDataProtectionProvider()
    {
        var services = new ServiceCollection();
        services.AddDataProtection();
        return services.BuildServiceProvider();
    }

    private sealed class FakeUserRepository(User user) : IAuthenticationUserRepository
    {
        public bool IsOnline { get; private set; }
        public Task<User?> GetByEmailAsync(string email, CancellationToken cancellationToken = default)
            => Task.FromResult<User?>(string.Equals(email, user.Email, StringComparison.OrdinalIgnoreCase) ? user : null);
        public Task<User?> GetByIdAsync(int userId, CancellationToken cancellationToken = default)
            => Task.FromResult<User?>(userId == user.UserId ? user : null);
        public Task SetOnlineAsync(int userId, bool isOnline, CancellationToken cancellationToken = default)
        {
            IsOnline = isOnline;
            return Task.CompletedTask;
        }
        public Task InvalidateSessionsAsync(int userId, bool setOffline, CancellationToken cancellationToken = default)
        {
            IsOnline = !setOffline && IsOnline;
            user.AuthVersion++;
            return Task.CompletedTask;
        }
    }

    private sealed class FakeDoctorRepository(string approvalStatus = "Active") : IAuthenticationDoctorRepository
    {
        public Doctor? GetByUserId(int userId) => new() { UserId = userId, ApprovalStatus = approvalStatus };
    }

    private sealed class FakeEmailSender : IEmailSender
    {
        public bool IsConfigured => true;
        public string? LastResetToken { get; private set; }
        public Task SendPasswordResetAsync(string emailAddress, string resetToken, CancellationToken cancellationToken = default)
        {
            LastResetToken = resetToken;
            return Task.CompletedTask;
        }
    }

    private sealed class FakeAuthenticationRepository : IAuthenticationRepository
    {
        private readonly Dictionary<Guid, MfaChallengeState> _challenges = [];
        private readonly List<byte[]> _recoveryCodeHashes = [];
        private readonly List<(byte[] Hash, DateTime ExpiresAt, bool Used)> _resetTokens = [];

        public MfaAccountState AccountState { get; set; } = new();
        public long? LastAcceptedTotpStep { get; set; }
        public int ChallengeAttemptCount { get; private set; }
        public bool LastChallengeConsumed { get; private set; }
        public string? UpdatedPasswordHash { get; private set; }

        public Task<MfaAccountState> GetMfaAccountStateAsync(int userId, CancellationToken cancellationToken = default)
            => Task.FromResult(AccountState);

        public Task<bool> SavePendingMfaSecretAsync(int userId, byte[] protectedSecret, DateTime expiresAt, CancellationToken cancellationToken = default)
        {
            AccountState = new MfaAccountState { ProtectedPendingSecret = protectedSecret, PendingSecretExpiresAt = expiresAt };
            return Task.FromResult(true);
        }

        public Task<bool> EnableMfaAsync(int userId, byte[] protectedSecret, long acceptedTotpStep, IReadOnlyCollection<byte[]> recoveryCodeHashes, CancellationToken cancellationToken = default)
        {
            AccountState = new MfaAccountState { IsEnabled = true, ProtectedTotpSecret = protectedSecret };
            LastAcceptedTotpStep = acceptedTotpStep;
            _recoveryCodeHashes.Clear();
            _recoveryCodeHashes.AddRange(recoveryCodeHashes);
            return Task.FromResult(true);
        }

        public Task<bool> TryConsumeTotpStepAsync(int userId, long timeStep, CancellationToken cancellationToken = default)
        {
            if (LastAcceptedTotpStep.HasValue && LastAcceptedTotpStep.Value >= timeStep)
                return Task.FromResult(false);
            LastAcceptedTotpStep = timeStep;
            return Task.FromResult(true);
        }

        public Task<bool> DisableMfaAsync(int userId, CancellationToken cancellationToken = default)
        {
            AccountState = new MfaAccountState();
            _recoveryCodeHashes.Clear();
            return Task.FromResult(true);
        }

        public Task CreateMfaChallengeAsync(Guid challengeId, int userId, DateTime expiresAt, CancellationToken cancellationToken = default)
        {
            _challenges[challengeId] = new MfaChallengeState { UserId = userId, ExpiresAt = expiresAt, AttemptCount = 0 };
            ChallengeAttemptCount = 0;
            LastChallengeConsumed = false;
            return Task.CompletedTask;
        }

        public Task<MfaChallengeState?> GetMfaChallengeAsync(Guid challengeId, CancellationToken cancellationToken = default)
            => Task.FromResult(_challenges.GetValueOrDefault(challengeId));

        public Task<bool> IncrementMfaChallengeAttemptAsync(Guid challengeId, CancellationToken cancellationToken = default)
        {
            if (!_challenges.TryGetValue(challengeId, out var challenge) || challenge.AttemptCount >= 5)
                return Task.FromResult(false);
            ChallengeAttemptCount++;
            _challenges[challengeId] = new MfaChallengeState { UserId = challenge.UserId, ExpiresAt = challenge.ExpiresAt, AttemptCount = challenge.AttemptCount + 1 };
            return Task.FromResult(true);
        }

        public Task<bool> ConsumeMfaChallengeAsync(Guid challengeId, CancellationToken cancellationToken = default)
        {
            if (!_challenges.TryGetValue(challengeId, out var challenge) || challenge.AttemptCount >= 5 || challenge.ExpiresAt <= DateTime.UtcNow)
                return Task.FromResult(false);
            _challenges.Remove(challengeId);
            LastChallengeConsumed = true;
            return Task.FromResult(true);
        }

        public Task<bool> ConsumeRecoveryCodeAsync(int userId, byte[] codeHash, CancellationToken cancellationToken = default)
        {
            var index = _recoveryCodeHashes.FindIndex(hash => hash.SequenceEqual(codeHash));
            if (index < 0)
                return Task.FromResult(false);
            _recoveryCodeHashes.RemoveAt(index);
            return Task.FromResult(true);
        }

        public Task<bool> ReplaceRecoveryCodesAsync(int userId, IReadOnlyCollection<byte[]> recoveryCodeHashes, CancellationToken cancellationToken = default)
        {
            _recoveryCodeHashes.Clear();
            _recoveryCodeHashes.AddRange(recoveryCodeHashes);
            return Task.FromResult(true);
        }

        public Task CreatePasswordResetTokenAsync(int userId, byte[] tokenHash, DateTime expiresAt, CancellationToken cancellationToken = default)
        {
            _resetTokens.RemoveAll(token => !token.Used);
            _resetTokens.Add((tokenHash, expiresAt, false));
            return Task.CompletedTask;
        }

        public Task<bool> UpdatePasswordAndInvalidateAsync(int userId, string newPasswordHash, CancellationToken cancellationToken = default)
        {
            UpdatedPasswordHash = newPasswordHash;
            return Task.FromResult(true);
        }

        public Task<bool> CompletePasswordResetAsync(byte[] tokenHash, string newPasswordHash, CancellationToken cancellationToken = default)
        {
            var index = _resetTokens.FindIndex(token => token.Hash.SequenceEqual(tokenHash) && !token.Used && token.ExpiresAt > DateTime.UtcNow);
            if (index < 0)
                return Task.FromResult(false);
            _resetTokens[index] = (_resetTokens[index].Hash, _resetTokens[index].ExpiresAt, true);
            UpdatedPasswordHash = newPasswordHash;
            for (var i = 0; i < _resetTokens.Count; i++)
                if (!_resetTokens[i].Used) _resetTokens[i] = (_resetTokens[i].Hash, _resetTokens[i].ExpiresAt, true);
            return Task.FromResult(true);
        }

        public void ExpireResetTokens()
        {
            for (var i = 0; i < _resetTokens.Count; i++)
                _resetTokens[i] = (_resetTokens[i].Hash, DateTime.UtcNow.AddMinutes(-1), _resetTokens[i].Used);
        }
    }
}
