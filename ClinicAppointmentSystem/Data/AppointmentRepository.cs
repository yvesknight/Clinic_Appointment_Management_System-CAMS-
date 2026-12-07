using ClinicAppointmentSystem.Models;
using Microsoft.Data.SqlClient;

namespace ClinicAppointmentSystem.Data
{
    public class AppointmentRepository
    {
        private readonly string _connectionString;

        public AppointmentRepository(IConfiguration configuration)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection")!;
        }

        public int CountToday()
        {
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand(
                "SELECT COUNT(*) FROM Appointments WHERE CAST(StartAt AS DATE) = CAST(SYSUTCDATETIME() AS DATE)",
                connection);
            connection.Open();
            return (int)command.ExecuteScalar()!;
        }

        public int CountByStatus(string status)
        {
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand(
                "SELECT COUNT(*) FROM Appointments WHERE Status = @Status", connection);
            command.Parameters.AddWithValue("@Status", status);
            connection.Open();
            return (int)command.ExecuteScalar()!;
        }

        public int CountByStatusThisWeek(string status)
        {
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand(
                "SELECT COUNT(*) FROM Appointments WHERE Status = @Status AND StartAt >= DATEADD(day, -7, SYSUTCDATETIME())",
                connection);
            command.Parameters.AddWithValue("@Status", status);
            connection.Open();
            return (int)command.ExecuteScalar()!;
        }

        public List<DashboardAppointment> GetRecent(int take)
        {
            var results = new List<DashboardAppointment>();
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand(@"
                SELECT a.AppointmentId, pu.FullName, du.FullName, a.StartAt,
                       CASE WHEN a.Status NOT IN ('Completed', 'Cancelled')
                                 AND a.EndAt <= DATEADD(MINUTE, -30, SYSUTCDATETIME())
                            THEN 'Missed' ELSE a.Status END AS Status
                FROM Appointments a
                JOIN Patients p  ON p.PatientId = a.PatientId
                JOIN Users pu    ON pu.UserId   = p.UserId
                JOIN Doctors d   ON d.DoctorId  = a.DoctorId
                JOIN Users du    ON du.UserId   = d.UserId
                ORDER BY a.StartAt DESC
                OFFSET 0 ROWS FETCH NEXT @Take ROWS ONLY",
                connection);
            command.Parameters.AddWithValue("@Take", take);

            connection.Open();
            using var reader = command.ExecuteReader();
            while (reader.Read())
            {
                results.Add(new DashboardAppointment
                {
                    AppointmentId = reader.GetInt32(0),
                    PatientName   = reader.GetString(1),
                    DoctorName    = reader.GetString(2),
                    StartAt       = reader.GetDateTime(3),
                    Status        = reader.GetString(4)
                });
            }
            return results;
        }

        public int CountInRange(DateTime from, DateTime toExclusive)
        {
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand(
                "SELECT COUNT(*) FROM Appointments WHERE StartAt >= @From AND StartAt < @To",
                connection);
            command.Parameters.AddWithValue("@From", from);
            command.Parameters.AddWithValue("@To",   toExclusive);
            connection.Open();
            return (int)command.ExecuteScalar()!;
        }

        public int CountByStatusInRange(string status, DateTime from, DateTime toExclusive)
        {
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand(
                "SELECT COUNT(*) FROM Appointments WHERE Status = @Status AND StartAt >= @From AND StartAt < @To",
                connection);
            command.Parameters.AddWithValue("@Status", status);
            command.Parameters.AddWithValue("@From",   from);
            command.Parameters.AddWithValue("@To",     toExclusive);
            connection.Open();
            return (int)command.ExecuteScalar()!;
        }

        public List<SpecializationAppointmentCount> GetCountsBySpecialization(DateTime from, DateTime toExclusive)
        {
            var results = new List<SpecializationAppointmentCount>();
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand(@"
                SELECT ISNULL(s.Name, 'Not specified') AS SpecializationName, COUNT(*) AS AppointmentCount
                FROM Appointments a
                JOIN Doctors d ON d.DoctorId = a.DoctorId
                LEFT JOIN Specializations s ON s.SpecializationId = d.SpecializationId
                WHERE a.StartAt >= @From AND a.StartAt < @To
                GROUP BY s.Name
                ORDER BY COUNT(*) DESC",
                connection);
            command.Parameters.AddWithValue("@From", from);
            command.Parameters.AddWithValue("@To",   toExclusive);

            connection.Open();
            using var reader = command.ExecuteReader();
            while (reader.Read())
            {
                results.Add(new SpecializationAppointmentCount
                {
                    SpecializationName = reader.GetString(0),
                    AppointmentCount   = reader.GetInt32(1)
                });
            }
            return results;
        }
    }
}
