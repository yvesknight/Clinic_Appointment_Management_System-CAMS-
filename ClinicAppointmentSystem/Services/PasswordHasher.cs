namespace ClinicAppointmentSystem.Services
{
    /// <summary>
    /// Thin wrapper around BCrypt so the hashing algorithm is never called directly
    /// from controllers or repositories.
    /// </summary>
    public static class PasswordHasher
    {
        public static string HashPassword(string password)
            => BCrypt.Net.BCrypt.HashPassword(password);

        public static bool VerifyPassword(string password, string storedHash)
            => BCrypt.Net.BCrypt.Verify(password, storedHash);
    }
}
