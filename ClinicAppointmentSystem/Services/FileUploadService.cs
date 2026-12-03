namespace ClinicAppointmentSystem.Services
{
    /// <summary>
    /// Handles saving uploaded files (doctor profile pictures and certificates)
    /// to wwwroot/uploads/doctors/ and returns the relative URL path.
    /// </summary>
    public class FileUploadService
    {
        private readonly IWebHostEnvironment _env;
        private readonly IConfiguration _configuration;

        private static readonly string[] DefaultAllowedImages        = [".jpg", ".jpeg", ".png"];
        private static readonly string[] DefaultAllowedCertificates  = [".jpg", ".jpeg", ".png", ".pdf"];
        private const long DefaultMaxBytes = 5 * 1024 * 1024; // 5 MB

        public FileUploadService(IWebHostEnvironment env, IConfiguration configuration)
        {
            _env           = env;
            _configuration = configuration;
        }

        /// <summary>
        /// Attempts to save an image upload (profile picture).
        /// Returns (relativePath, null) on success or (null, errorMessage) on failure.
        /// </summary>
        public (string? Path, string? Error) TrySaveImage(IFormFile file)
        {
            var allowed = _configuration
                .GetSection("FileUpload:AllowedImageExtensions")
                .Get<string[]>() ?? DefaultAllowedImages;

            return TrySave(file, allowed);
        }

        /// <summary>
        /// Attempts to save a certificate upload (image or PDF).
        /// Returns (relativePath, null) on success or (null, errorMessage) on failure.
        /// </summary>
        public (string? Path, string? Error) TrySaveCertificate(IFormFile file)
        {
            var allowed = _configuration
                .GetSection("FileUpload:AllowedCertificateExtensions")
                .Get<string[]>() ?? DefaultAllowedCertificates;

            return TrySave(file, allowed);
        }

        // ── private ─────────────────────────────────────────────────────────

        private (string? Path, string? Error) TrySave(IFormFile file, string[] allowedExtensions)
        {
            if (file == null || file.Length == 0)
                return (null, "No file provided.");

            var maxBytes = _configuration.GetValue<long>("FileUpload:MaxFileSizeBytes", DefaultMaxBytes);
            if (file.Length > maxBytes)
                return (null, $"File exceeds the maximum allowed size of {maxBytes / 1024 / 1024} MB.");

            var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
            if (!allowedExtensions.Contains(extension))
                return (null, $"File type \"{extension}\" is not allowed. Permitted types: {string.Join(", ", allowedExtensions)}.");

            var folder = _configuration["FileUpload:DoctorUploadsFolder"] ?? "uploads/doctors";
            var uploadPath = Path.Combine(_env.WebRootPath ?? Path.Combine(Directory.GetCurrentDirectory(), "wwwroot"), folder);
            Directory.CreateDirectory(uploadPath);

            var fileName = $"{Guid.NewGuid()}{extension}";
            var fullPath = Path.Combine(uploadPath, fileName);

            using var stream = new FileStream(fullPath, FileMode.Create);
            file.CopyTo(stream);

            return ($"/{folder}/{fileName}", null);
        }
    }
}
