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

            return TrySave(file, allowed, validateImageContent: true);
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

        private (string? Path, string? Error) TrySave(
            IFormFile file, string[] allowedExtensions, bool validateImageContent = false)
        {
            if (file == null || file.Length == 0)
                return (null, "No file provided.");

            var maxBytes = _configuration.GetValue<long>("FileUpload:MaxFileSizeBytes", DefaultMaxBytes);
            if (file.Length > maxBytes)
                return (null, $"File exceeds the maximum allowed size of {maxBytes / 1024 / 1024} MB.");

            var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
            if (!allowedExtensions.Contains(extension))
                return (null, $"File type \"{extension}\" is not allowed. Permitted types: {string.Join(", ", allowedExtensions)}.");

            if (validateImageContent && !HasMatchingImageSignature(file, extension))
                return (null, "The uploaded file content does not match a supported JPEG or PNG image.");

            var folder = _configuration["FileUpload:DoctorUploadsFolder"] ?? "uploads/doctors";
            var uploadPath = Path.Combine(_env.WebRootPath ?? Path.Combine(Directory.GetCurrentDirectory(), "wwwroot"), folder);
            Directory.CreateDirectory(uploadPath);

            var fileName = $"{Guid.NewGuid()}{extension}";
            var fullPath = Path.Combine(uploadPath, fileName);

            using var stream = new FileStream(fullPath, FileMode.Create);
            file.CopyTo(stream);

            return ($"/{folder}/{fileName}", null);
        }

        private static bool HasMatchingImageSignature(IFormFile file, string extension)
        {
            using var stream = file.OpenReadStream();
            Span<byte> header = stackalloc byte[8];
            var bytesRead = stream.Read(header);

            var isPng = bytesRead >= 8 &&
                header[0] == 0x89 && header[1] == 0x50 && header[2] == 0x4E &&
                header[3] == 0x47 && header[4] == 0x0D && header[5] == 0x0A &&
                header[6] == 0x1A && header[7] == 0x0A;
            var isJpeg = bytesRead >= 3 &&
                header[0] == 0xFF && header[1] == 0xD8 && header[2] == 0xFF;

            return extension switch
            {
                ".png" => isPng,
                ".jpg" or ".jpeg" => isJpeg,
                _ => false
            };
        }
    }
}
