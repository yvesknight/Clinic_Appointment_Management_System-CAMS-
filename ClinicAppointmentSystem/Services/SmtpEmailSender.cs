using System.Net;
using System.Net.Mail;
using Microsoft.Extensions.Configuration;

namespace ClinicAppointmentSystem.Services;

public sealed class SmtpEmailSender : IEmailSender
{
    private readonly IConfiguration _configuration;

    public SmtpEmailSender(IConfiguration configuration)
    {
        _configuration = configuration;
    }

    public bool IsConfigured
    {
        get
        {
            var resetUrl = _configuration["Auth:PasswordResetUrl"];
            var hasSecureResetUrl = Uri.TryCreate(resetUrl, UriKind.Absolute, out var uri)
                && (uri.Scheme == Uri.UriSchemeHttps || (uri.IsLoopback && uri.Scheme == Uri.UriSchemeHttp));
            var username = _configuration["Smtp:Username"];
            var password = _configuration["Smtp:Password"];
            var credentialsAreComplete = string.IsNullOrWhiteSpace(username) == string.IsNullOrWhiteSpace(password);

            return !string.IsNullOrWhiteSpace(_configuration["Smtp:Host"])
                && int.TryParse(_configuration["Smtp:Port"], out var port)
                && port is > 0 and <= 65535
                && !string.IsNullOrWhiteSpace(_configuration["Smtp:FromAddress"])
                && hasSecureResetUrl
                && credentialsAreComplete
                && (!bool.TryParse(_configuration["Smtp:EnableSsl"], out var enableSsl) || enableSsl);
        }
    }

    public async Task SendPasswordResetAsync(
        string emailAddress,
        string resetToken,
        CancellationToken cancellationToken = default)
    {
        if (!IsConfigured)
            throw new InvalidOperationException("SMTP password reset delivery is not configured.");

        var host = _configuration["Smtp:Host"]!;
        var port = int.Parse(_configuration["Smtp:Port"]!);
        var fromAddress = _configuration["Smtp:FromAddress"]!;
        var fromName = _configuration["Smtp:FromName"] ?? "MediQueue Clinic";
        var resetUrl = $"{_configuration["Auth:PasswordResetUrl"]}?token={Uri.EscapeDataString(resetToken)}";

        using var message = new MailMessage
        {
            From = new MailAddress(fromAddress, fromName),
            Subject = "Reset your MediQueue Clinic password",
            Body = $"A password reset was requested for your account. Use this link within 30 minutes: {resetUrl}\r\n\r\nIf you did not request this change, you can ignore this message.",
            IsBodyHtml = false
        };
        message.To.Add(new MailAddress(emailAddress));

        using var client = new SmtpClient(host, port)
        {
            EnableSsl = true,
            DeliveryMethod = SmtpDeliveryMethod.Network,
            UseDefaultCredentials = false
        };

        var username = _configuration["Smtp:Username"];
        var password = _configuration["Smtp:Password"];
        if (!string.IsNullOrWhiteSpace(username))
            client.Credentials = new NetworkCredential(username, password ?? string.Empty);

        await client.SendMailAsync(message, cancellationToken);
    }
}
