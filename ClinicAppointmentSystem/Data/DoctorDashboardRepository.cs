using ClinicAppointmentSystem.Models;
using Dapper;
using Microsoft.Data.SqlClient;

namespace ClinicAppointmentSystem.Data
{
    public class DoctorDashboardRepository
    {
        private readonly string _connectionString;

        public DoctorDashboardRepository(IConfiguration configuration)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection")
                ?? throw new InvalidOperationException(
                    "The 'DefaultConnection' connection string is missing from appsettings.json.");
        }

        public async Task<DoctorDashboardData?> GetDashboardAsync(
            string email, DateTime date, CancellationToken ct = default)
        {
            var dayStart = date.Date;
            var nextDay  = dayStart.AddDays(1);
            var weekEnd  = dayStart.AddDays(7);

            const string doctorSql = """
                SELECT d.DoctorId, u.FullName AS DoctorName
                FROM Doctors d
                INNER JOIN Users u ON u.UserId = d.UserId
                WHERE u.Email = @Email AND u.IsActive = 1 AND u.Role = 'Doctor'
                """;

            const string countsSql = """
                SELECT
                    (SELECT COUNT(*) FROM Appointments
                     WHERE DoctorId = @DoctorId
                       AND StartAt >= @DayStart AND StartAt < @NextDay) AS TodayAppointments,
                    (SELECT COUNT(*) FROM Appointments
                     WHERE DoctorId = @DoctorId
                       AND StartAt >= @DayStart AND StartAt < @WeekEnd) AS WeekAppointments,
                    (SELECT COUNT(*) FROM Appointments
                     WHERE DoctorId = @DoctorId
                       AND Status NOT IN ('Completed', 'Cancelled')) AS PendingConfirmations
                """;

            const string appointmentsSql = """
                SELECT a.AppointmentId, patientUser.FullName AS PatientName,
                       doctorUser.FullName AS DoctorName, a.StartAt,
                       CASE WHEN a.Status NOT IN ('Completed', 'Cancelled')
                                 AND a.EndAt <= DATEADD(MINUTE, -30, SYSUTCDATETIME())
                            THEN 'Missed' ELSE a.Status END AS Status
                FROM Appointments a
                INNER JOIN Patients p ON p.PatientId = a.PatientId
                INNER JOIN Users patientUser ON patientUser.UserId = p.UserId
                INNER JOIN Doctors d ON d.DoctorId = a.DoctorId
                INNER JOIN Users doctorUser ON doctorUser.UserId = d.UserId
                WHERE a.DoctorId = @DoctorId
                  AND a.StartAt >= @DayStart AND a.StartAt < @NextDay
                ORDER BY a.StartAt
                """;

            const string scheduleSql = """
                SELECT ScheduleId, DayOfWeek, StartTime, EndTime, IsActive
                FROM DoctorSchedules
                WHERE DoctorId = @DoctorId AND IsActive = 1
                ORDER BY DayOfWeek, StartTime
                """;

            await using var connection = new SqlConnection(_connectionString);
            await connection.OpenAsync(ct);

            var doctor = await connection.QuerySingleOrDefaultAsync<DoctorDashboardData>(
                new CommandDefinition(doctorSql, new { Email = email }, cancellationToken: ct));

            if (doctor is null) return null;

            var parameters = new { doctor.DoctorId, DayStart = dayStart, NextDay = nextDay, WeekEnd = weekEnd };

            var counts = await connection.QuerySingleAsync<DoctorDashboardData>(
                new CommandDefinition(countsSql, parameters, cancellationToken: ct));
            var appointments = await connection.QueryAsync<DoctorAppointment>(
                new CommandDefinition(appointmentsSql, parameters, cancellationToken: ct));
            var schedule = await connection.QueryAsync<DoctorSchedule>(
                new CommandDefinition(scheduleSql, parameters, cancellationToken: ct));

            doctor.TodayAppointments    = counts.TodayAppointments;
            doctor.WeekAppointments     = counts.WeekAppointments;
            doctor.PendingConfirmations = counts.PendingConfirmations;
            doctor.TodayAppointmentList = appointments.AsList();
            doctor.Schedule             = schedule.AsList();

            return doctor;
        }
    }
}
