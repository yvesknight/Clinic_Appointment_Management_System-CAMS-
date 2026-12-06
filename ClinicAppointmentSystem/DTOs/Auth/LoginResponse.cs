
namespace ClinicAppointmentSystem.DTOs.Auth
{
    public class LoginResponse
    {
        // Issued only after successful authenticator verification or enrollment.
        public string AccessToken { get; set; } = string.Empty;

        // Existing MFA challenge for accounts that already enabled MFA.
        public bool RequiresMfa { get; set; }
        public string MfaChallengeToken { get; set; } = string.Empty;

        // Restricted enrollment flow for accounts without MFA.
        public bool RequiresMfaEnrollment { get; set; }
        public string EnrollmentToken { get; set; } = string.Empty;

        public string Role { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public int UserId { get; set; }

        // Set instead of the fields above when credentials are correct but the account
        // cannot sign in yet for a reason the user should be told about (e.g. a doctor
        // registration still awaiting SuperAdmin approval, or one that was declined).
        public string? DeniedReason { get; set; }
    }
}
