using System.ComponentModel.DataAnnotations;

namespace ClinicAppointmentSystem.DTOs.Auth
{
    public class RegisterRequest
    {
        [Required]
        [MaxLength(300)]
        public string FullName { get; set; } = string.Empty;

        [Required]
        [EmailAddress]
        [MaxLength(512)]
        public string Email { get; set; } = string.Empty;

        [Required]
        [MinLength(12, ErrorMessage = "Password must be at least 12 characters.")]
        [MaxLength(72, ErrorMessage = "Password must not exceed 72 characters.")]
        public string Password { get; set; } = string.Empty;

        [Required]
        [Compare(nameof(Password), ErrorMessage = "Passwords do not match.")]
        public string ConfirmPassword { get; set; } = string.Empty;

        /// <summary>Must be "Patient" or "Doctor".</summary>
        [Required]
        [RegularExpression("^(Patient|Doctor)$", ErrorMessage = "Role must be Patient or Doctor.")]
        public string Role { get; set; } = "Patient";

        // ── Doctor-only fields ────────────────────────────────────────────────

        /// <summary>Profile picture — required when Role is Doctor.</summary>
        public IFormFile? ProfilePicture { get; set; }

        /// <summary>Medical certificate — required when Role is Doctor.</summary>
        public IFormFile? CertificateFile { get; set; }

        /// <summary>Short biography — required when Role is Doctor (max 500 words).</summary>
        [MaxLength(2000)]
        public string? Bio { get; set; }
    }
}
