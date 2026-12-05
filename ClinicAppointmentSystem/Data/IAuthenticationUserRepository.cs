using ClinicAppointmentSystem.Models;

namespace ClinicAppointmentSystem.Data;

public interface IAuthenticationUserRepository
{
    Task<User?> GetByEmailAsync(string email, CancellationToken cancellationToken = default);
    Task<User?> GetByIdAsync(int userId, CancellationToken cancellationToken = default);
    Task SetOnlineAsync(int userId, bool isOnline, CancellationToken cancellationToken = default);
    Task InvalidateSessionsAsync(int userId, bool setOffline, CancellationToken cancellationToken = default);
}
