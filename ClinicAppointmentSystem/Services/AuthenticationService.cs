using System.Security.Cryptography;
using System.Text;
using ClinicAppointmentSystem.Data;
using ClinicAppointmentSystem.DTOs.Auth;
using ClinicAppointmentSystem.Models;
using Microsoft.AspNetCore.WebUtilities;

namespace ClinicAppointmentSystem.Services;

public sealed class AuthenticationService
{
    private static readonly string DummyPasswordHash = PasswordHasher.HashPassword(RandomNumberGenerator.GetHexString(32));
    private static readonly TimeSpan ResetTokenLifetime = TimeSpan.FromMinutes(30);

    private readonly IAuthenticationUserRepository _userRepository;
    private readonly IAuthenticationDoctorRepository _doctorRepository;
    private readonly IAuthenticationRepository _authenticationRepository;
    private readonly MfaService _mfaService;
    private readonly JwtService _jwtService;
    private readonly IEmailSender _emailSender;
    private readonly ILogger<AuthenticationService> _logger;

    public AuthenticationService(
        IAuthenticationUserRepository userRepository,
        IAuthenticationDoctorRepository doctorRepository,
        IAuthenticationRepository authenticationRepository,
        MfaService mfaService,
        JwtService jwtService,
        IEmailSender emailSender,
        ILogger<AuthenticationService> logger)
    {
        _userRepository = userRepository;
        _doctorRepository = doctorRepository;
        _authenticationRepository = authenticationRepository;
        _mfaService = mfaService;
        _jwtService = jwtService;
        _emailSender = emailSender;
        _logger = logger;
    }

    public async Task<LoginResponse?> LoginAsync(string email, string password, CancellationToken cancellationToken = default)
    {
        var user = await _userRepository.GetByEmailAsync(email, cancellationToken);
        if (user is null)
        {
            PasswordHasher.VerifyPassword(password, DummyPasswordHash);
            return null;
        }

        if (Encoding.UTF8.GetByteCount(password) > 72)
        {
            PasswordHasher.VerifyPassword(password, DummyPasswordHash);
            return null;
        }

        if (!PasswordHasher.VerifyPassword(password, user.PasswordHash))
            return null;

        if (!user.IsActive || user.Role is not ("SuperAdmin" or "Admin" or "Doctor" or "Patient"))
            return null;

        if (user.Role == "Doctor")
        {
            var doctor = _doctorRepository.GetByUserId(user.UserId);
            if (doctor is null)
                return null;

            if (doctor.ApprovalStatus == "Pending")
                return new LoginResponse { DeniedReason = "Pending Approval" };

            if (doctor.ApprovalStatus == "Declined")
                return new LoginResponse { DeniedReason = "Registration Declined" };
        }

        if (user.MfaEnabled)
        {
            return new LoginResponse
            {
                RequiresMfa = true,
                MfaChallengeToken = await _mfaService.CreateLoginChallengeAsync(
                    user.UserId,
                    cancellationToken)
            };
        }

        // Users without MFA must enroll before accessing the application.
        return new LoginResponse
        {
            RequiresMfaEnrollment = true,
            EnrollmentToken = _jwtService.GenerateEnrollmentToken(
                user.UserId,
                user.FullName,
                user.Email,
                user.Role,
                user.AuthVersion),
            Role = user.Role,
            FullName = user.FullName,
            Email = user.Email,
            UserId = user.UserId
        };
    }

    public async Task<LoginResponse?> VerifyMfaLoginAsync(MfaChallengeRequest request, CancellationToken cancellationToken = default)
    {
        var userId = await _mfaService.VerifyLoginChallengeAsync(request, cancellationToken);
        if (!userId.HasValue)
            return null;

        var user = await _userRepository.GetByIdAsync(userId.Value, cancellationToken);
        if (user is null || !IsEligibleForLogin(user) || !user.MfaEnabled)
            return null;

        await _userRepository.SetOnlineAsync(user.UserId, true, cancellationToken);
        return CreateLoginResponse(user);
    }

    public async Task<bool> ChangePasswordAsync(
        int userId,
        string currentPassword,
        string newPassword,
        CancellationToken cancellationToken = default)
    {
        if (!PasswordPolicy.IsValid(newPassword))
            return false;

        var user = await _userRepository.GetByIdAsync(userId, cancellationToken);
        if (user is null || !PasswordHasher.VerifyPassword(currentPassword, user.PasswordHash)
            || PasswordHasher.VerifyPassword(newPassword, user.PasswordHash))
            return false;

        return await _authenticationRepository.UpdatePasswordAndInvalidateAsync(
            userId, PasswordHasher.HashPassword(newPassword), cancellationToken);
    }

    public async Task<IReadOnlyList<string>?> ConfirmMfaEnrollmentAsync(
        int userId,
        string code,
        CancellationToken cancellationToken = default)
    {
        var recoveryCodes = await _mfaService.ConfirmEnrollmentAsync(userId, code, cancellationToken);
        return recoveryCodes;
    }

    public async Task<bool> DisableMfaAsync(
        int userId,
        string password,
        string code,
        CancellationToken cancellationToken = default)
    {
        var user = await _userRepository.GetByIdAsync(userId, cancellationToken);
        if (user is null || !PasswordHasher.VerifyPassword(password, user.PasswordHash))
            return false;
        return await _mfaService.DisableAsync(userId, code, cancellationToken);
    }

    public async Task<IReadOnlyList<string>?> RegenerateRecoveryCodesAsync(
        int userId,
        string password,
        string code,
        CancellationToken cancellationToken = default)
    {
        var user = await _userRepository.GetByIdAsync(userId, cancellationToken);
        if (user is null || !PasswordHasher.VerifyPassword(password, user.PasswordHash))
            return null;
        return await _mfaService.RegenerateRecoveryCodesAsync(userId, code, cancellationToken);
    }

    public async Task<bool> RequestPasswordResetAsync(string email, CancellationToken cancellationToken = default)
    {
        if (!_emailSender.IsConfigured)
            return false;

        var user = await _userRepository.GetByEmailAsync(email, cancellationToken);
        if (user is null || !user.IsActive)
            return true;

        var token = WebEncoders.Base64UrlEncode(RandomNumberGenerator.GetBytes(32));
        var tokenHash = SHA256.HashData(Encoding.ASCII.GetBytes(token));
        await _authenticationRepository.CreatePasswordResetTokenAsync(
            user.UserId, tokenHash, DateTime.UtcNow.Add(ResetTokenLifetime), cancellationToken);

        try
        {
            await _emailSender.SendPasswordResetAsync(user.Email, token, cancellationToken);
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            _logger.LogError("Password reset email delivery failed ({ExceptionType}).", exception.GetType().Name);
        }

        return true;
    }

    public async Task<bool> ResetPasswordAsync(
        string token,
        string newPassword,
        CancellationToken cancellationToken = default)
    {
        if (!PasswordPolicy.IsValid(newPassword) || string.IsNullOrWhiteSpace(token))
            return false;

        byte[] tokenHash;
        try
        {
            tokenHash = SHA256.HashData(Encoding.ASCII.GetBytes(token));
        }
        catch (ArgumentException)
        {
            return false;
        }

        return await _authenticationRepository.CompletePasswordResetAsync(
            tokenHash, PasswordHasher.HashPassword(newPassword), cancellationToken);
    }

    public async Task<bool> LogoutAsync(int userId, CancellationToken cancellationToken = default)
    {
        await _userRepository.InvalidateSessionsAsync(userId, setOffline: true, cancellationToken);
        return true;
    }

    public async Task<LoginResponse> CreateRefreshedLoginResponseAsync(
    int userId,
    CancellationToken cancellationToken = default)
    {
        var user = await _userRepository.GetByIdAsync(
            userId,
            cancellationToken)
            ?? throw new KeyNotFoundException("Account not found.");

        if (!IsEligibleForLogin(user) || !user.MfaEnabled)
        {
            throw new UnauthorizedAccessException(
                "MFA must be enabled before issuing an access token.");
        }

        return CreateLoginResponse(user);
    }

    private LoginResponse CreateLoginResponse(User user) => new()
    {
        AccessToken = _jwtService.GenerateToken(
            user.UserId,
            user.FullName,
            user.Email,
            user.Role,
            user.AuthVersion,
            mfaVerified: true),
        Role = user.Role,
        FullName = user.FullName,
        Email = user.Email,
        UserId = user.UserId
    };

    private bool IsEligibleForLogin(User user)
    {
        if (!user.IsActive || user.Role is not ("SuperAdmin" or "Admin" or "Doctor" or "Patient"))
            return false;

        if (user.Role != "Doctor")
            return true;

        var doctor = _doctorRepository.GetByUserId(user.UserId);
        return doctor is not null && doctor.ApprovalStatus == "Active";
    }
}
