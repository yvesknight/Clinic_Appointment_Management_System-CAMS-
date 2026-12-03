using ClinicAppointmentSystem.Models;
using Microsoft.Data.SqlClient;

namespace ClinicAppointmentSystem.Data
{
    public class PatientRepository
    {
        private readonly string _connectionString;

        public PatientRepository(IConfiguration configuration)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection")!;
        }

        private const string BaseSelect = @"
            SELECT p.PatientId, p.UserId, u.FullName, u.Email, u.PhoneNumber,
                   u.DateOfBirth, u.Address, u.IsOnline, u.CreatedAt
            FROM Patients p
            JOIN Users u ON u.UserId = p.UserId";

        private static Patient MapPatient(SqlDataReader reader) => new Patient
        {
            PatientId   = reader.GetInt32(0),
            UserId      = reader.GetInt32(1),
            FullName    = reader.GetString(2),
            Email       = reader.GetString(3),
            PhoneNumber = reader.IsDBNull(4) ? null : reader.GetString(4),
            DateOfBirth = reader.IsDBNull(5) ? null : reader.GetDateTime(5),
            Address     = reader.IsDBNull(6) ? null : reader.GetString(6),
            IsOnline    = reader.GetBoolean(7),
            CreatedAt   = reader.GetDateTime(8)
        };

        public void Create(int userId)
        {
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand(
                "INSERT INTO Patients (UserId) VALUES (@UserId)", connection);
            command.Parameters.AddWithValue("@UserId", userId);

            connection.Open();
            command.ExecuteNonQuery();
        }

        public List<Patient> GetAll(string? search = null)
        {
            var patients = new List<Patient>();
            var sql = BaseSelect;
            if (!string.IsNullOrWhiteSpace(search))
                sql += " WHERE u.FullName LIKE @Search OR u.Email LIKE @Search";
            sql += " ORDER BY u.CreatedAt DESC";

            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand(sql, connection);
            if (!string.IsNullOrWhiteSpace(search))
                command.Parameters.AddWithValue("@Search", $"%{search}%");

            connection.Open();
            using var reader = command.ExecuteReader();
            while (reader.Read()) patients.Add(MapPatient(reader));
            return patients;
        }

        public Patient? GetById(int patientId)
        {
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand(
                BaseSelect + " WHERE p.PatientId = @PatientId", connection);
            command.Parameters.AddWithValue("@PatientId", patientId);

            connection.Open();
            using var reader = command.ExecuteReader();
            return reader.Read() ? MapPatient(reader) : null;
        }

        public int GetCount()
        {
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand("SELECT COUNT(*) FROM Patients", connection);
            connection.Open();
            return (int)command.ExecuteScalar()!;
        }

        public int GetNewThisWeekCount()
        {
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand(
                "SELECT COUNT(*) FROM Patients p JOIN Users u ON u.UserId = p.UserId WHERE u.CreatedAt >= DATEADD(day, -7, SYSUTCDATETIME())",
                connection);
            connection.Open();
            return (int)command.ExecuteScalar()!;
        }

        /// <summary>Deletes the patient row and the linked user account in one transaction.</summary>
        public void Delete(int patientId)
        {
            using var connection = new SqlConnection(_connectionString);
            connection.Open();
            using var transaction = connection.BeginTransaction();

            int userId;
            using (var getUser = new SqlCommand(
                "SELECT UserId FROM Patients WHERE PatientId = @PatientId", connection, transaction))
            {
                getUser.Parameters.AddWithValue("@PatientId", patientId);
                var result = getUser.ExecuteScalar();
                if (result == null) { transaction.Rollback(); return; }
                userId = (int)result;
            }

            using (var del = new SqlCommand(
                "DELETE FROM Patients WHERE PatientId = @PatientId", connection, transaction))
            {
                del.Parameters.AddWithValue("@PatientId", patientId);
                del.ExecuteNonQuery();
            }

            using (var del = new SqlCommand(
                "DELETE FROM Users WHERE UserId = @UserId", connection, transaction))
            {
                del.Parameters.AddWithValue("@UserId", userId);
                del.ExecuteNonQuery();
            }

            transaction.Commit();
        }

        public List<PatientMonthlyAppointment> GetMonthlyAppointments(int patientId)
        {
            var results = new List<PatientMonthlyAppointment>();
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand(@"
                SELECT a.StartAt, u.FullName, a.Status
                FROM Appointments a
                JOIN Doctors d ON d.DoctorId = a.DoctorId
                JOIN Users u ON u.UserId = d.UserId
                WHERE a.PatientId = @PatientId
                  AND a.StartAt >= DATEADD(day, -30, SYSUTCDATETIME())
                ORDER BY a.StartAt DESC",
                connection);
            command.Parameters.AddWithValue("@PatientId", patientId);

            connection.Open();
            using var reader = command.ExecuteReader();
            while (reader.Read())
            {
                results.Add(new PatientMonthlyAppointment
                {
                    StartAt    = reader.GetDateTime(0),
                    DoctorName = reader.GetString(1),
                    Status     = reader.GetString(2)
                });
            }
            return results;
        }

        public List<PaymentSummary> GetMonthlyPayments(int patientId)
        {
            var results = new List<PaymentSummary>();
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand(@"
                SELECT pay.PaidAt, pay.Amount
                FROM Payments pay
                JOIN Appointments a ON a.AppointmentId = pay.AppointmentId
                WHERE a.PatientId = @PatientId
                  AND pay.PaidAt >= DATEADD(day, -30, SYSUTCDATETIME())
                ORDER BY pay.PaidAt DESC",
                connection);
            command.Parameters.AddWithValue("@PatientId", patientId);

            connection.Open();
            using var reader = command.ExecuteReader();
            while (reader.Read())
            {
                results.Add(new PaymentSummary
                {
                    PaidAt = reader.GetDateTime(0),
                    Amount = reader.GetDecimal(1)
                });
            }
            return results;
        }
    }
}
