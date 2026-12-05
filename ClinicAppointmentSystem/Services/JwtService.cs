
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.IdentityModel.Tokens;

namespace ClinicAppointmentSystem.Services
{
    /// <summary>
    /// Generates signed JWTs for authenticated users.
    /// Access tokens require successful MFA verification.
    /// Enrollment tokens are restricted to MFA enrollment endpoints.
    /// </summary>
    public class JwtService
    {
        public const string AuthVersionClaim = "auth_version";
        public const string MfaVerifiedClaim = "mfa_verified";

        public const string TokenTypeClaim = "token_type";
        public const string EnrollmentTokenType = "mfa_enrollment";

        private const int EnrollmentTokenLifetimeMinutes = 10;

        private readonly IConfiguration _configuration;

        public JwtService(IConfiguration configuration)
        {
            _configuration = configuration;
        }

        /// <summary>
        /// Generates a normal access token after successful MFA verification.
        /// </summary>
        public string GenerateToken(
            int userId,
            string fullName,
            string email,
            string role,
            int authVersion,
            bool mfaVerified)
        {
            if (!mfaVerified)
            {
                throw new SecurityTokenException(
                    "An access token cannot be issued before MFA verification.");
            }

            var expiryMinutes = GetPositiveExpiryMinutes();

            var claims = CreateIdentityClaims(
                userId,
                fullName,
                email,
                role,
                authVersion);

            claims.Add(new Claim(MfaVerifiedClaim, "true"));

            return GenerateSignedToken(
                claims,
                DateTime.UtcNow.AddMinutes(expiryMinutes));
        }

        /// <summary>
        /// Generates a restricted token for users who must enroll in MFA.
        /// This token cannot satisfy the normal MFA authorization policy.
        /// </summary>
        public string GenerateEnrollmentToken(
            int userId,
            string fullName,
            string email,
            string role,
            int authVersion)
        {
            var claims = CreateIdentityClaims(
                userId,
                fullName,
                email,
                role,
                authVersion);

            claims.Add(new Claim(
                TokenTypeClaim,
                EnrollmentTokenType));

            return GenerateSignedToken(
                claims,
                DateTime.UtcNow.AddMinutes(
                    EnrollmentTokenLifetimeMinutes));
        }

        private static List<Claim> CreateIdentityClaims(
            int userId,
            string fullName,
            string email,
            string role,
            int authVersion)
        {
            return
            [
                new Claim(ClaimTypes.NameIdentifier, userId.ToString()),
                new Claim(ClaimTypes.Name, fullName),
                new Claim(ClaimTypes.Email, email),
                new Claim(ClaimTypes.Role, role),
                new Claim(AuthVersionClaim, authVersion.ToString())
            ];
        }

        private string GenerateSignedToken(
            IEnumerable<Claim> claims,
            DateTime expiry)
        {
            var key = _configuration["Jwt:Key"]
                ?? throw new InvalidOperationException(
                    "JWT signing key is missing.");

            var issuer = _configuration["Jwt:Issuer"]
                ?? throw new InvalidOperationException(
                    "JWT issuer is missing.");

            var audience = _configuration["Jwt:Audience"]
                ?? throw new InvalidOperationException(
                    "JWT audience is missing.");

            if (Encoding.UTF8.GetByteCount(key) < 32)
            {
                throw new InvalidOperationException(
                    "JWT signing key must contain at least 32 bytes.");
            }

            var signingKey = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(key));

            var credentials = new SigningCredentials(
                signingKey,
                SecurityAlgorithms.HmacSha256);

            var token = new JwtSecurityToken(
                issuer: issuer,
                audience: audience,
                claims: claims,
                notBefore: DateTime.UtcNow,
                expires: expiry,
                signingCredentials: credentials);

            return new JwtSecurityTokenHandler().WriteToken(token);
        }

        private int GetPositiveExpiryMinutes()
        {
            if (!int.TryParse(
                _configuration["Jwt:ExpiryMinutes"] ?? "60",
                out var expiryMinutes) || expiryMinutes <= 0)
            {
                throw new InvalidOperationException(
                    "JWT expiry must be a positive number of minutes.");
            }

            return expiryMinutes;
        }
    }
}
