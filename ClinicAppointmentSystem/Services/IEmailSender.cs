namespace ClinicAppointmentSystem.Services;

public interface IEmailSender
{
    bool IsConfigured { get; }
    Task SendPasswordResetAsync(string emailAddress, string resetToken, CancellationToken cancellationToken = default);
}
