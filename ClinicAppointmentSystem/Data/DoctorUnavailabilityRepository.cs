using ClinicAppointmentSystem.Models;
using Dapper;
using Microsoft.Data.SqlClient;

namespace ClinicAppointmentSystem.Data
{
    public class DoctorUnavailabilityRepository
    {
        private readonly string _connectionString;

        public DoctorUnavailabilityRepository(IConfiguration configuration)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection")
                ?? throw new InvalidOperationException(
                    "The 'DefaultConnection' connection string is missing from appsettings.json.");
        }

        private SqlConnection CreateConnection() => new(_connectionString);

        public async Task<IReadOnlyList<DoctorUnavailability>> GetAsync(
            string email, CancellationToken ct = default)
        {
            const string sql = """
                SELECT u.UnavailabilityId, u.StartAt, u.EndAt, u.Reason, u.CreatedAt
                FROM DoctorUnavailability u
                INNER JOIN Doctors d ON d.DoctorId = u.DoctorId
                INNER JOIN Users account ON account.UserId = d.UserId
                WHERE account.Email = @Email
                ORDER BY u.StartAt
                """;
            await using var connection = CreateConnection();
            var rows = await connection.QueryAsync<DoctorUnavailability>(
                new CommandDefinition(sql, new { Email = email }, cancellationToken: ct));
            return rows.AsList();
        }

        /// <summary>
        /// Inserts a new unavailability period if it does not overlap with any existing one.
        /// Returns false when an overlap is detected (no insert performed).
        /// </summary>
        public async Task<bool> AddAsync(
            string email, DateTime startAt, DateTime endAt, string? reason,
            CancellationToken ct = default)
        {
            const string sql = """
                INSERT INTO DoctorUnavailability (DoctorId, StartAt, EndAt, Reason)
                SELECT d.DoctorId, @StartAt, @EndAt, @Reason
                FROM Doctors d
                INNER JOIN Users account ON account.UserId = d.UserId
                WHERE account.Email = @Email
                  AND NOT EXISTS (
                      SELECT 1 FROM DoctorUnavailability existing
                      WHERE existing.DoctorId = d.DoctorId
                        AND existing.StartAt < @EndAt
                        AND existing.EndAt > @StartAt)
                """;
            await using var connection = CreateConnection();
            var affected = await connection.ExecuteAsync(new CommandDefinition(sql, new
            {
                Email   = email,
                StartAt = startAt,
                EndAt   = endAt,
                Reason  = string.IsNullOrWhiteSpace(reason) ? null : reason.Trim()
            }, cancellationToken: ct));
            return affected == 1;
        }
    }
}
