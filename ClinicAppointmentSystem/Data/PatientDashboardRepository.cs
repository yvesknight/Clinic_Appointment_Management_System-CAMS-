using ClinicAppointmentSystem.Models;
using Microsoft.Data.SqlClient;

namespace ClinicAppointmentSystem.Data
{
    public class PatientDashboardRepository
    {
        private readonly string _connectionString;

        public PatientDashboardRepository(IConfiguration configuration)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection")!;
        }

        private const string AppointmentSelect = @"
            SELECT a.AppointmentId, du.FullName, s.Name, cs.Name, a.StartAt, a.Status
            FROM Appointments a
            JOIN Doctors d ON d.DoctorId = a.DoctorId
            JOIN Users du ON du.UserId = d.UserId
            JOIN Specializations s ON s.SpecializationId = d.SpecializationId
            JOIN ConsultationServices cs ON cs.ConsultationServiceId = a.ConsultationServiceId
            WHERE a.PatientId = @PatientId ";

        public PatientDashboardData? GetByEmail(string email)
        {
            using var connection = new SqlConnection(_connectionString);
            connection.Open();

            int patientId;
            var data = new PatientDashboardData();

            using (var cmd = new SqlCommand(@"
                SELECT p.PatientId, u.FullName
                FROM Patients p JOIN Users u ON u.UserId = p.UserId
                WHERE u.Email = @Email",
                connection))
            {
                cmd.Parameters.AddWithValue("@Email", email);
                using var r = cmd.ExecuteReader();
                if (!r.Read()) return null;
                patientId    = r.GetInt32(0);
                data.FullName = r.GetString(1);
            }

            var now = DateTime.UtcNow;

            using (var cmd = new SqlCommand(@"
                SELECT
                    ISNULL(SUM(CASE WHEN Status IN ('Scheduled','Confirmed') AND StartAt >= @Now THEN 1 ELSE 0 END), 0),
                    ISNULL(SUM(CASE WHEN Status = 'Completed' THEN 1 ELSE 0 END), 0),
                    ISNULL(SUM(CASE WHEN Status = 'Cancelled' THEN 1 ELSE 0 END), 0)
                FROM Appointments WHERE PatientId = @PatientId",
                connection))
            {
                cmd.Parameters.AddWithValue("@PatientId", patientId);
                cmd.Parameters.AddWithValue("@Now", now);
                using var r = cmd.ExecuteReader();
                r.Read();
                data.UpcomingCount  = r.GetInt32(0);
                data.CompletedCount = r.GetInt32(1);
                data.CancelledCount = r.GetInt32(2);
            }

            var selectPart = AppointmentSelect.Substring(AppointmentSelect.IndexOf("a.AppointmentId"));

            using (var cmd = new SqlCommand("SELECT TOP 1 " + selectPart +
                " AND a.Status IN ('Scheduled','Confirmed') AND a.StartAt >= @Now ORDER BY a.StartAt",
                connection))
            {
                cmd.Parameters.AddWithValue("@PatientId", patientId);
                cmd.Parameters.AddWithValue("@Now", now);
                using var r = cmd.ExecuteReader();
                if (r.Read()) data.Next = MapSummary(r);
            }

            using (var cmd = new SqlCommand("SELECT TOP 3 " + selectPart +
                " AND a.Status IN ('Completed','Cancelled') ORDER BY a.StartAt DESC",
                connection))
            {
                cmd.Parameters.AddWithValue("@PatientId", patientId);
                using var r = cmd.ExecuteReader();
                while (r.Read()) data.Recent.Add(MapSummary(r));
            }

            return data;
        }

        /// <summary>
        /// Cancels an appointment, but only when it belongs to this patient
        /// and is currently in a cancellable state (Scheduled or Confirmed).
        /// </summary>
        public bool Cancel(string email, int appointmentId)
        {
            using var connection = new SqlConnection(_connectionString);
            using var cmd = new SqlCommand(@"
                UPDATE a SET a.Status = 'Cancelled', a.UpdatedAt = @Now
                FROM Appointments a
                JOIN Patients p ON p.PatientId = a.PatientId
                JOIN Users u ON u.UserId = p.UserId
                WHERE a.AppointmentId = @Id AND u.Email = @Email
                  AND a.Status IN ('Scheduled','Confirmed')",
                connection);
            cmd.Parameters.AddWithValue("@Id",    appointmentId);
            cmd.Parameters.AddWithValue("@Email", email);
            cmd.Parameters.AddWithValue("@Now",   DateTime.UtcNow);

            connection.Open();
            return cmd.ExecuteNonQuery() > 0;
        }

        // ── Full appointment list (patient view) ─────────────────────────────

        public List<AppointmentSummary> GetAllAppointments(string email)
        {
            var results = new List<AppointmentSummary>();
            using var connection = new SqlConnection(_connectionString);
            using var cmd = new SqlCommand(@"
                SELECT a.AppointmentId, du.FullName, s.Name, cs.Name, a.StartAt, a.Status
                FROM Appointments a
                JOIN Patients p ON p.PatientId = a.PatientId
                JOIN Users pu ON pu.UserId = p.UserId
                JOIN Doctors d ON d.DoctorId = a.DoctorId
                JOIN Users du ON du.UserId = d.UserId
                JOIN Specializations s ON s.SpecializationId = d.SpecializationId
                JOIN ConsultationServices cs ON cs.ConsultationServiceId = a.ConsultationServiceId
                WHERE pu.Email = @Email
                ORDER BY a.StartAt DESC",
                connection);
            cmd.Parameters.AddWithValue("@Email", email);

            connection.Open();
            using var r = cmd.ExecuteReader();
            while (r.Read()) results.Add(MapSummary(r));
            return results;
        }

        public AppointmentSummary? GetAppointmentDetail(string email, int appointmentId)
        {
            using var connection = new SqlConnection(_connectionString);
            using var cmd = new SqlCommand(@"
                SELECT a.AppointmentId, du.FullName, s.Name, cs.Name, a.StartAt, a.Status
                FROM Appointments a
                JOIN Patients p ON p.PatientId = a.PatientId
                JOIN Users pu ON pu.UserId = p.UserId
                JOIN Doctors d ON d.DoctorId = a.DoctorId
                JOIN Users du ON du.UserId = d.UserId
                JOIN Specializations s ON s.SpecializationId = d.SpecializationId
                JOIN ConsultationServices cs ON cs.ConsultationServiceId = a.ConsultationServiceId
                WHERE pu.Email = @Email AND a.AppointmentId = @AppointmentId",
                connection);
            cmd.Parameters.AddWithValue("@Email",         email);
            cmd.Parameters.AddWithValue("@AppointmentId", appointmentId);

            connection.Open();
            using var r = cmd.ExecuteReader();
            return r.Read() ? MapSummary(r) : null;
        }

        // ── Booking ──────────────────────────────────────────────────────────

        /// <summary>
        /// Books a new appointment for the patient identified by email.
        /// Returns the new AppointmentId, or null if the slot is already taken.
        /// </summary>
        public int? Book(string email, int doctorId, int serviceId, DateTime startAt, DateTime endAt)
        {
            using var connection = new SqlConnection(_connectionString);
            connection.Open();

            // Resolve patientId
            int patientId;
            using (var cmd = new SqlCommand(
                "SELECT p.PatientId FROM Patients p JOIN Users u ON u.UserId = p.UserId WHERE u.Email = @Email",
                connection))
            {
                cmd.Parameters.AddWithValue("@Email", email);
                var result = cmd.ExecuteScalar();
                if (result == null) return null;
                patientId = (int)result;
            }

            // Check for slot conflict (doctor already has an appointment overlapping this window)
            using (var checkCmd = new SqlCommand(@"
                SELECT COUNT(*) FROM Appointments
                WHERE DoctorId = @DoctorId
                  AND Status NOT IN ('Cancelled')
                  AND StartAt < @EndAt AND EndAt > @StartAt",
                connection))
            {
                checkCmd.Parameters.AddWithValue("@DoctorId", doctorId);
                checkCmd.Parameters.AddWithValue("@StartAt",  startAt);
                checkCmd.Parameters.AddWithValue("@EndAt",    endAt);
                var conflicts = (int)checkCmd.ExecuteScalar()!;
                if (conflicts > 0) return null;
            }

            // Insert
            using var insert = new SqlCommand(@"
                INSERT INTO Appointments (PatientId, DoctorId, ConsultationServiceId, StartAt, EndAt, Status, CreatedAt)
                OUTPUT INSERTED.AppointmentId
                VALUES (@PatientId, @DoctorId, @ServiceId, @StartAt, @EndAt, 'Confirmed', SYSUTCDATETIME())",
                connection);
            insert.Parameters.AddWithValue("@PatientId", patientId);
            insert.Parameters.AddWithValue("@DoctorId",  doctorId);
            insert.Parameters.AddWithValue("@ServiceId", serviceId);
            insert.Parameters.AddWithValue("@StartAt",   startAt);
            insert.Parameters.AddWithValue("@EndAt",     endAt);

            return (int)insert.ExecuteScalar()!;
        }

        /// <summary>
        /// Reschedules an existing appointment if it belongs to this patient
        /// and the new slot is free.
        /// Returns false on ownership mismatch, status conflict, or slot conflict.
        /// </summary>
        public bool Reschedule(string email, int appointmentId, DateTime newStartAt, DateTime newEndAt)
        {
            using var connection = new SqlConnection(_connectionString);
            connection.Open();

            // Verify ownership and current status
            int doctorId;
            using (var cmd = new SqlCommand(@"
                SELECT a.DoctorId FROM Appointments a
                JOIN Patients p ON p.PatientId = a.PatientId
                JOIN Users u ON u.UserId = p.UserId
                WHERE a.AppointmentId = @Id AND u.Email = @Email
                  AND a.Status IN ('Scheduled','Confirmed')",
                connection))
            {
                cmd.Parameters.AddWithValue("@Id",    appointmentId);
                cmd.Parameters.AddWithValue("@Email", email);
                var result = cmd.ExecuteScalar();
                if (result == null) return false;
                doctorId = (int)result;
            }

            // Check new slot is free (excluding the appointment being rescheduled)
            using (var checkCmd = new SqlCommand(@"
                SELECT COUNT(*) FROM Appointments
                WHERE DoctorId = @DoctorId
                  AND AppointmentId <> @AppointmentId
                  AND Status NOT IN ('Cancelled')
                  AND StartAt < @EndAt AND EndAt > @StartAt",
                connection))
            {
                checkCmd.Parameters.AddWithValue("@DoctorId",      doctorId);
                checkCmd.Parameters.AddWithValue("@AppointmentId", appointmentId);
                checkCmd.Parameters.AddWithValue("@StartAt",       newStartAt);
                checkCmd.Parameters.AddWithValue("@EndAt",         newEndAt);
                var conflicts = (int)checkCmd.ExecuteScalar()!;
                if (conflicts > 0) return false;
            }

            using var update = new SqlCommand(@"
                UPDATE Appointments
                SET StartAt = @StartAt, EndAt = @EndAt, UpdatedAt = SYSUTCDATETIME()
                WHERE AppointmentId = @AppointmentId",
                connection);
            update.Parameters.AddWithValue("@StartAt",       newStartAt);
            update.Parameters.AddWithValue("@EndAt",         newEndAt);
            update.Parameters.AddWithValue("@AppointmentId", appointmentId);
            return update.ExecuteNonQuery() == 1;
        }

        // ── Patient profile ──────────────────────────────────────────────────

        public Patient? GetPatientByEmail(string email)
        {
            using var connection = new SqlConnection(_connectionString);
            using var cmd = new SqlCommand(@"
                SELECT p.PatientId, p.UserId, u.FullName, u.Email, u.PhoneNumber,
                       u.DateOfBirth, u.Address, u.IsOnline, u.CreatedAt
                FROM Patients p
                JOIN Users u ON u.UserId = p.UserId
                WHERE u.Email = @Email",
                connection);
            cmd.Parameters.AddWithValue("@Email", email);

            connection.Open();
            using var r = cmd.ExecuteReader();
            if (!r.Read()) return null;
            return new Patient
            {
                PatientId   = r.GetInt32(0),
                UserId      = r.GetInt32(1),
                FullName    = r.GetString(2),
                Email       = r.GetString(3),
                PhoneNumber = r.IsDBNull(4) ? null : r.GetString(4),
                DateOfBirth = r.IsDBNull(5) ? null : r.GetDateTime(5),
                Address     = r.IsDBNull(6) ? null : r.GetString(6),
                IsOnline    = r.GetBoolean(7),
                CreatedAt   = r.GetDateTime(8)
            };
        }

        public bool UpdateProfile(string email, string fullName, string? phone, string? address)
        {
            using var connection = new SqlConnection(_connectionString);
            using var cmd = new SqlCommand(@"
                UPDATE u
                SET FullName = @FullName, PhoneNumber = @Phone, Address = @Address
                FROM Users u
                JOIN Patients p ON p.UserId = u.UserId
                WHERE u.Email = @Email",
                connection);
            cmd.Parameters.AddWithValue("@FullName", fullName);
            cmd.Parameters.AddWithValue("@Phone",    (object?)phone   ?? DBNull.Value);
            cmd.Parameters.AddWithValue("@Address",  (object?)address ?? DBNull.Value);
            cmd.Parameters.AddWithValue("@Email",    email);

            connection.Open();
            return cmd.ExecuteNonQuery() == 1;
        }

        // ── Doctor search (patient-facing) ───────────────────────────────────

        public List<Doctor> FindDoctors(string? search, int? specializationId)
        {
            var conditions = new List<string> { "d.ApprovalStatus = 'Active'" };
            if (!string.IsNullOrWhiteSpace(search))
                conditions.Add("(u.FullName LIKE @Search OR u.Email LIKE @Search)");
            if (specializationId.HasValue)
                conditions.Add("d.SpecializationId = @SpecializationId");

            var sql = @"
                SELECT d.DoctorId, d.UserId, u.FullName, u.Email, u.PhoneNumber,
                       d.SpecializationId, s.Name,
                       d.LicenseNumber, d.Biography, d.ProfilePicturePath, d.CertificatePath,
                       d.ApprovalStatus, d.ApprovalRequestSentAt, u.CreatedAt
                FROM Doctors d
                JOIN Users u ON u.UserId = d.UserId
                LEFT JOIN Specializations s ON s.SpecializationId = d.SpecializationId
                WHERE " + string.Join(" AND ", conditions) + " ORDER BY u.FullName";

            var results = new List<Doctor>();
            using var connection = new SqlConnection(_connectionString);
            using var cmd = new SqlCommand(sql, connection);
            if (!string.IsNullOrWhiteSpace(search))
                cmd.Parameters.AddWithValue("@Search", $"%{search}%");
            if (specializationId.HasValue)
                cmd.Parameters.AddWithValue("@SpecializationId", specializationId.Value);

            connection.Open();
            using var r = cmd.ExecuteReader();
            while (r.Read())
            {
                results.Add(new Doctor
                {
                    DoctorId           = r.GetInt32(0),
                    UserId             = r.GetInt32(1),
                    FullName           = r.GetString(2),
                    Email              = r.GetString(3),
                    PhoneNumber        = r.IsDBNull(4)  ? null : r.GetString(4),
                    SpecializationId   = r.IsDBNull(5)  ? null : r.GetInt32(5),
                    SpecializationName = r.IsDBNull(6)  ? null : r.GetString(6),
                    LicenseNumber      = r.IsDBNull(7)  ? null : r.GetString(7),
                    Biography          = r.IsDBNull(8)  ? null : r.GetString(8),
                    ProfilePicturePath = r.IsDBNull(9)  ? null : r.GetString(9),
                    CertificatePath    = r.IsDBNull(10) ? null : r.GetString(10),
                    ApprovalStatus     = r.GetString(11),
                    ApprovalRequestSentAt = r.IsDBNull(12) ? null : r.GetDateTime(12),
                    CreatedAt          = r.GetDateTime(13)
                });
            }
            return results;
        }

        // ── Private helpers ──────────────────────────────────────────────────

        private static AppointmentSummary MapSummary(SqlDataReader r) => new()
        {
            AppointmentId = r.GetInt32(0),
            DoctorName    = "Dr. " + r.GetString(1),
            Specialization = r.GetString(2),
            Service       = r.GetString(3),
            StartAt       = r.GetDateTime(4),
            Status        = r.GetString(5)
        };
    }
}
