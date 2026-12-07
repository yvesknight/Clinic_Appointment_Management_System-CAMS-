using ClinicAppointmentSystem.Models;
using Microsoft.Data.SqlClient;

namespace ClinicAppointmentSystem.Data
{
    public class PatientDashboardRepository
    {
        // Mirrors DoctorRepository.MissedStatusExpr: a non-final appointment whose end time
        // was more than 30 minutes ago displays as "Missed" without being written to the row.
        private const string MissedStatusExpr =
            "CASE WHEN a.Status NOT IN ('Completed', 'Cancelled') AND a.EndAt <= DATEADD(MINUTE, -30, SYSUTCDATETIME()) THEN 'Missed' ELSE a.Status END";

        private readonly string _connectionString;

        public PatientDashboardRepository(IConfiguration configuration)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection")!;
        }

        private static readonly string AppointmentSelect = $@"
            SELECT a.AppointmentId, du.FullName, s.Name, cs.Name, a.StartAt, {MissedStatusExpr} AS Status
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
                    ISNULL(SUM(CASE WHEN Status IN ('Pending','Approved') AND StartAt >= @Now THEN 1 ELSE 0 END), 0),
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
                " AND a.Status IN ('Pending','Approved') AND a.StartAt >= @Now ORDER BY a.StartAt",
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
        /// and is currently in a cancellable state (Pending or Approved).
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
                  AND a.Status IN ('Pending','Approved')",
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
            using var cmd = new SqlCommand($@"
                SELECT a.AppointmentId, du.FullName, s.Name, cs.Name, a.StartAt, {MissedStatusExpr} AS Status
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
            using var cmd = new SqlCommand($@"
                SELECT a.AppointmentId, du.FullName, s.Name, cs.Name, a.StartAt, {MissedStatusExpr} AS Status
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
        /// Books a new appointment for the patient identified by email, as 'Pending' until
        /// the doctor approves it. Returns the new AppointmentId, or an error reason if the
        /// patient wasn't found, the slot falls outside the doctor's working hours, falls in
        /// a declared unavailability period, or overlaps an existing appointment.
        /// </summary>
        public (int? AppointmentId, string? Error) Book(
            string email, int doctorId, int serviceId, DateTime startAt, DateTime endAt)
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
                if (result == null) return (null, "Patient profile not found.");
                patientId = (int)result;
            }

            var scheduleError = CheckDoctorAvailability(connection, doctorId, startAt, endAt);
            if (scheduleError is not null) return (null, scheduleError);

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
                if (conflicts > 0) return (null, "The selected time slot is not available. Please choose another.");
            }

            // Insert
            using var insert = new SqlCommand(@"
                INSERT INTO Appointments (PatientId, DoctorId, ConsultationServiceId, StartAt, EndAt, Status, CreatedAt)
                OUTPUT INSERTED.AppointmentId
                VALUES (@PatientId, @DoctorId, @ServiceId, @StartAt, @EndAt, 'Pending', SYSUTCDATETIME())",
                connection);
            insert.Parameters.AddWithValue("@PatientId", patientId);
            insert.Parameters.AddWithValue("@DoctorId",  doctorId);
            insert.Parameters.AddWithValue("@ServiceId", serviceId);
            insert.Parameters.AddWithValue("@StartAt",   startAt);
            insert.Parameters.AddWithValue("@EndAt",     endAt);

            return ((int)insert.ExecuteScalar()!, null);
        }

        /// <summary>
        /// Returns an error message if the requested window falls outside the doctor's
        /// active weekly schedule (when one is configured) or inside a declared
        /// unavailability period; otherwise null.
        /// </summary>
        private static string? CheckDoctorAvailability(
            SqlConnection connection, int doctorId, DateTime startAt, DateTime endAt)
        {
            using (var cmd = new SqlCommand(
                "SELECT COUNT(*) FROM DoctorSchedules WHERE DoctorId = @DoctorId AND IsActive = 1",
                connection))
            {
                cmd.Parameters.AddWithValue("@DoctorId", doctorId);
                var scheduleRowCount = (int)cmd.ExecuteScalar()!;

                if (scheduleRowCount > 0)
                {
                    using var fitCmd = new SqlCommand(@"
                        SELECT COUNT(*) FROM DoctorSchedules
                        WHERE DoctorId = @DoctorId AND IsActive = 1 AND DayOfWeek = @DayOfWeek
                          AND StartTime <= @StartTime AND EndTime >= @EndTime",
                        connection);
                    fitCmd.Parameters.AddWithValue("@DoctorId",  doctorId);
                    fitCmd.Parameters.AddWithValue("@DayOfWeek", (int)startAt.DayOfWeek);
                    fitCmd.Parameters.AddWithValue("@StartTime", startAt.TimeOfDay);
                    fitCmd.Parameters.AddWithValue("@EndTime",   endAt.TimeOfDay);
                    var fits = (int)fitCmd.ExecuteScalar()!;
                    if (fits == 0)
                        return "The doctor is not available at that date or time. Please pick a time within their working hours.";
                }
            }

            using (var unavailCmd = new SqlCommand(@"
                SELECT COUNT(*) FROM DoctorUnavailability
                WHERE DoctorId = @DoctorId AND StartAt < @EndAt AND EndAt > @StartAt",
                connection))
            {
                unavailCmd.Parameters.AddWithValue("@DoctorId", doctorId);
                unavailCmd.Parameters.AddWithValue("@StartAt",  startAt);
                unavailCmd.Parameters.AddWithValue("@EndAt",    endAt);
                var unavailable = (int)unavailCmd.ExecuteScalar()!;
                if (unavailable > 0)
                    return "The doctor has marked that date and time as unavailable. Please pick another slot.";
            }

            return null;
        }

        /// <summary>
        /// Reschedules an existing appointment if it belongs to this patient
        /// and the new slot is free and within the doctor's availability.
        /// Returns an error reason on ownership mismatch, status conflict,
        /// availability conflict, or slot conflict.
        /// </summary>
        public (bool Success, string? Error) Reschedule(
            string email, int appointmentId, DateTime newStartAt, DateTime newEndAt)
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
                  AND a.Status IN ('Pending','Approved')",
                connection))
            {
                cmd.Parameters.AddWithValue("@Id",    appointmentId);
                cmd.Parameters.AddWithValue("@Email", email);
                var result = cmd.ExecuteScalar();
                if (result == null)
                    return (false, "Appointment not found, not yours, or no longer reschedulable.");
                doctorId = (int)result;
            }

            var scheduleError = CheckDoctorAvailability(connection, doctorId, newStartAt, newEndAt);
            if (scheduleError is not null) return (false, scheduleError);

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
                if (conflicts > 0)
                    return (false, "The selected time slot is not available. Please choose another.");
            }

            using var update = new SqlCommand(@"
                UPDATE Appointments
                SET StartAt = @StartAt, EndAt = @EndAt, UpdatedAt = SYSUTCDATETIME()
                WHERE AppointmentId = @AppointmentId",
                connection);
            update.Parameters.AddWithValue("@StartAt",       newStartAt);
            update.Parameters.AddWithValue("@EndAt",         newEndAt);
            update.Parameters.AddWithValue("@AppointmentId", appointmentId);
            return update.ExecuteNonQuery() == 1
                ? (true, null)
                : (false, "Reschedule failed unexpectedly. Please try again.");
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

        // ── Doctor availability (patient-facing booking helper) ──────────────

        /// <summary>
        /// Returns the given doctor's active weekly working hours and any upcoming
        /// declared unavailability periods, so the booking UI can restrict date/time pickers.
        /// </summary>
        public DoctorAvailabilityData GetDoctorAvailability(int doctorId)
        {
            var data = new DoctorAvailabilityData();
            using var connection = new SqlConnection(_connectionString);
            connection.Open();

            using (var cmd = new SqlCommand(@"
                SELECT ScheduleId, DayOfWeek, StartTime, EndTime, IsActive
                FROM DoctorSchedules
                WHERE DoctorId = @DoctorId AND IsActive = 1
                ORDER BY DayOfWeek, StartTime",
                connection))
            {
                cmd.Parameters.AddWithValue("@DoctorId", doctorId);
                using var r = cmd.ExecuteReader();
                while (r.Read())
                {
                    data.Schedules.Add(new DoctorSchedule
                    {
                        ScheduleId = r.GetInt32(0),
                        DayOfWeek  = r.GetByte(1),
                        StartTime  = r.GetTimeSpan(2),
                        EndTime    = r.GetTimeSpan(3),
                        IsActive   = r.GetBoolean(4)
                    });
                }
            }

            using (var cmd = new SqlCommand(@"
                SELECT UnavailabilityId, StartAt, EndAt, Reason, CreatedAt
                FROM DoctorUnavailability
                WHERE DoctorId = @DoctorId AND EndAt >= SYSUTCDATETIME()
                ORDER BY StartAt",
                connection))
            {
                cmd.Parameters.AddWithValue("@DoctorId", doctorId);
                using var r = cmd.ExecuteReader();
                while (r.Read())
                {
                    data.Unavailability.Add(new DoctorUnavailability
                    {
                        UnavailabilityId = r.GetInt32(0),
                        StartAt          = r.GetDateTime(1),
                        EndAt            = r.GetDateTime(2),
                        Reason           = r.IsDBNull(3) ? null : r.GetString(3),
                        CreatedAt        = r.GetDateTime(4)
                    });
                }
            }

            return data;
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
                       d.ApprovalStatus, d.ApprovalRequestSentAt, u.CreatedAt,
                       d.Qualifications, d.YearsOfExperience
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
                    CreatedAt          = r.GetDateTime(13),
                    Qualifications     = r.IsDBNull(14) ? null : r.GetString(14),
                    YearsOfExperience  = r.GetInt32(15)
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
