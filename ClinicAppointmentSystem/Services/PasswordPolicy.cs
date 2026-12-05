using System.Text;

namespace ClinicAppointmentSystem.Services;

public static class PasswordPolicy
{
    public static bool IsValid(string? password)
    {
        if (string.IsNullOrWhiteSpace(password) || password.Length < 12)
            return false;

        return Encoding.UTF8.GetByteCount(password) <= 72;
    }
}
