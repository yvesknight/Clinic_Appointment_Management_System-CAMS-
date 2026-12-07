using ClinicAppointmentSystem.Models;
using Dapper;
using Microsoft.Data.SqlClient;

namespace ClinicAppointmentSystem.Data
{
    public class DoctorRepository : IAuthenticationDoctorRepository
    {
        // An appointment that hasn't been completed or cancelled, and whose end time was
        // more than 30 minutes ago, displays as "Missed" without that ever being written
        // to the row — so a doctor can still mark it Completed afterwards if it actually happened.
        private const string MissedStatusExpr =
            "CASE WHEN a.Status NOT IN ('Completed', 'Cancelled') AND a.EndAt <= DATEADD(MINUTE, -30, SYSUTCDATETIME()) THEN 'Missed' ELSE a.Status END";

        private readonly string _connectionString;

        public DoctorRepository(IConfiguration configuration)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection")
                ?? throw new InvalidOperationException(
                    "The 'DefaultConnection' connection string is missing from appsettings.json.");
        }

        private SqlConnection CreateConnection() => new(_connectionString);

        // ── Doctor lookup ────────────────────────────────────────────────────

        public async Task<int?> GetDoctorIdAsync(string email, CancellationToken ct = default)
        {
            const string sql = """
                SELECT d.DoctorId
                FROM Doctors d
                INNER JOIN Users u ON u.UserId = d.UserId
                WHERE u.Email = @Email AND u.Role = 'Doctor' AND u.IsActive = 1
                """;
            await using var connection = CreateConnection();
            return await connection.QuerySingleOrDefaultAsync<int?>(
                new CommandDefinition(sql, new { Email = email }, cancellationToken: ct));
        }

        // ── Appointments (Doctor view) ───────────────────────────────────────

        public async Task<IReadOnlyList<DoctorAppointment>> GetAppointmentsAsync(
            string email, string? filter, CancellationToken ct = default)
        {
            var sql = $"""
                SELECT a.AppointmentId, patientUser.FullName AS PatientName,
                       doctorUser.FullName AS DoctorName, a.StartAt, {MissedStatusExpr} AS Status,
                       service.Name AS ServiceName
                FROM Appointments a
                INNER JOIN Doctors d ON d.DoctorId = a.DoctorId
                INNER JOIN Users doctorUser ON doctorUser.UserId = d.UserId
                INNER JOIN Patients p ON p.PatientId = a.PatientId
                INNER JOIN Users patientUser ON patientUser.UserId = p.UserId
                INNER JOIN ConsultationServices service
                       ON service.ConsultationServiceId = a.ConsultationServiceId
                WHERE doctorUser.Email = @Email
                  AND (@Filter IS NULL OR @Filter = 'All'
                       OR (@Filter = 'Today'
                           AND a.StartAt >= CONVERT(date, GETDATE())
                           AND a.StartAt < DATEADD(day, 1, CONVERT(date, GETDATE())))
                       OR (@Filter = 'This Week'
                           AND a.StartAt >= CONVERT(date, GETDATE())
                           AND a.StartAt < DATEADD(day, 7, CONVERT(date, GETDATE())))
                       OR (@Filter = 'Pending' AND a.Status = 'Pending')
                       OR (@Filter = 'Completed' AND a.Status = 'Completed'))
                ORDER BY a.StartAt
                """;
            await using var connection = CreateConnection();
            var rows = await connection.QueryAsync<DoctorAppointment>(
                new CommandDefinition(sql,
                    new { Email = email, Filter = string.IsNullOrWhiteSpace(filter) ? "All" : filter },
                    cancellationToken: ct));
            return rows.AsList();
        }

        public async Task<DoctorAppointmentDetails?> GetAppointmentAsync(
            string email, int appointmentId, CancellationToken ct = default)
        {
            var sql = $"""
                SELECT a.AppointmentId, patientUser.FullName AS PatientName,
                       patientUser.Email AS PatientEmail, patientUser.PhoneNumber AS PatientPhone,
                       service.Name AS ServiceName, a.StartAt, a.EndAt, {MissedStatusExpr} AS Status
                FROM Appointments a
                INNER JOIN Doctors d ON d.DoctorId = a.DoctorId
                INNER JOIN Users doctorUser ON doctorUser.UserId = d.UserId
                INNER JOIN Patients p ON p.PatientId = a.PatientId
                INNER JOIN Users patientUser ON patientUser.UserId = p.UserId
                INNER JOIN ConsultationServices service
                       ON service.ConsultationServiceId = a.ConsultationServiceId
                WHERE doctorUser.Email = @Email AND a.AppointmentId = @AppointmentId
                """;
            await using var connection = CreateConnection();
            return await connection.QuerySingleOrDefaultAsync<DoctorAppointmentDetails>(
                new CommandDefinition(sql,
                    new { Email = email, AppointmentId = appointmentId },
                    cancellationToken: ct));
        }

        public async Task<bool> UpdateAppointmentStatusAsync(
            string email, int appointmentId, string status, CancellationToken ct = default)
        {
            const string sql = """
                UPDATE a
                SET Status = @Status, UpdatedAt = SYSUTCDATETIME()
                FROM Appointments a
                INNER JOIN Doctors d ON d.DoctorId = a.DoctorId
                INNER JOIN Users u ON u.UserId = d.UserId
                WHERE a.AppointmentId = @AppointmentId AND u.Email = @Email
                  AND a.Status NOT IN ('Completed', 'Cancelled')
                  AND (@Status <> 'Approved' OR a.Status = 'Pending')
                """;
            await using var connection = CreateConnection();
            var count = await connection.ExecuteAsync(new CommandDefinition(
                sql, new { Email = email, AppointmentId = appointmentId, Status = status },
                cancellationToken: ct));
            return count == 1;
        }

        // ── Profile ──────────────────────────────────────────────────────────

        public async Task<DoctorProfileData?> GetProfileAsync(string email, CancellationToken ct = default)
        {
            const string sql = """
                SELECT d.DoctorId, u.UserId, u.FullName, u.Email, u.PhoneNumber,
                       d.SpecializationId, s.Name AS Specialization, d.LicenseNumber,
                       d.Qualifications, d.YearsOfExperience, d.Biography AS Bio,
                       d.ProfilePicturePath
                FROM Doctors d
                INNER JOIN Users u ON u.UserId = d.UserId
                LEFT JOIN Specializations s ON s.SpecializationId = d.SpecializationId
                WHERE u.Email = @Email AND u.Role = 'Doctor'
                """;
            await using var connection = CreateConnection();
            var profile = await connection.QuerySingleOrDefaultAsync<DoctorProfileData>(
                new CommandDefinition(sql, new { Email = email }, cancellationToken: ct));
            if (profile is not null)
            {
                var names = profile.FullName.Split(' ', 2, StringSplitOptions.RemoveEmptyEntries);
                profile.FirstName = names.FirstOrDefault() ?? string.Empty;
                profile.LastName  = names.Length > 1 ? names[1] : string.Empty;
            }
            return profile;
        }

        public async Task<bool> UpdateProfileAsync(
            string email, DoctorProfileData profile, CancellationToken ct = default)
        {
            const string sql = """
                UPDATE u
                SET FullName = @FullName, Email = @NewEmail, PhoneNumber = @PhoneNumber
                FROM Users u
                INNER JOIN Doctors d ON d.UserId = u.UserId
                WHERE u.Email = @CurrentEmail;

                UPDATE Doctors
                SET SpecializationId   = @SpecializationId,
                    LicenseNumber      = @LicenseNumber,
                    Qualifications     = @Qualifications,
                    YearsOfExperience  = @YearsOfExperience,
                    Biography          = @Bio
                WHERE DoctorId = @DoctorId;
                """;
            await using var connection = CreateConnection();
            var affected = await connection.ExecuteAsync(new CommandDefinition(sql, new
            {
                CurrentEmail      = email,
                profile.FullName,
                NewEmail          = profile.Email,
                PhoneNumber       = profile.Phone,
                profile.DoctorId,
                profile.SpecializationId,
                profile.LicenseNumber,
                profile.Qualifications,
                profile.YearsOfExperience,
                profile.Bio
            }, cancellationToken: ct));
            return affected >= 2;
        }

        /// <summary>
        /// Updates the current doctor's profile picture and returns the previous picture's
        /// relative path (if any), so the caller can delete the now-orphaned file.
        /// </summary>
        public async Task<string?> UpdateProfilePictureAsync(
            string email, string newPicturePath, CancellationToken ct = default)
        {
            const string selectSql = """
                SELECT d.ProfilePicturePath
                FROM Doctors d
                INNER JOIN Users u ON u.UserId = d.UserId
                WHERE u.Email = @Email AND u.Role = 'Doctor'
                """;
            const string updateSql = """
                UPDATE d
                SET d.ProfilePicturePath = @NewPicturePath
                FROM Doctors d
                INNER JOIN Users u ON u.UserId = d.UserId
                WHERE u.Email = @Email AND u.Role = 'Doctor'
                """;
            await using var connection = CreateConnection();
            var previousPath = await connection.QuerySingleOrDefaultAsync<string?>(
                new CommandDefinition(selectSql, new { Email = email }, cancellationToken: ct));
            await connection.ExecuteAsync(new CommandDefinition(
                updateSql, new { Email = email, NewPicturePath = newPicturePath }, cancellationToken: ct));
            return previousPath;
        }

        // ── Specialization options ───────────────────────────────────────────

        public async Task<IReadOnlyList<SpecializationOption>> GetSpecializationsAsync(
            CancellationToken ct = default)
        {
            const string sql =
                "SELECT SpecializationId, Name FROM Specializations WHERE IsActive = 1 ORDER BY Name";
            await using var connection = CreateConnection();
            var rows = await connection.QueryAsync<SpecializationOption>(
                new CommandDefinition(sql, cancellationToken: ct));
            return rows.AsList();
        }

        // ── Schedules ────────────────────────────────────────────────────────

        public async Task<IReadOnlyList<DoctorSchedule>> GetSchedulesAsync(
            string email, CancellationToken ct = default)
        {
            const string sql = """
                SELECT s.ScheduleId, s.DayOfWeek, s.StartTime, s.EndTime, s.IsActive
                FROM DoctorSchedules s
                INNER JOIN Doctors d ON d.DoctorId = s.DoctorId
                INNER JOIN Users u ON u.UserId = d.UserId
                WHERE u.Email = @Email
                ORDER BY s.DayOfWeek, s.StartTime
                """;
            await using var connection = CreateConnection();
            var rows = await connection.QueryAsync<DoctorSchedule>(
                new CommandDefinition(sql, new { Email = email }, cancellationToken: ct));
            return rows.AsList();
        }

        public async Task ReplaceSchedulesAsync(
            string email, IEnumerable<DoctorScheduleInput> schedules, CancellationToken ct = default)
        {
            const string doctorSql = """
                SELECT d.DoctorId FROM Doctors d
                INNER JOIN Users u ON u.UserId = d.UserId
                WHERE u.Email = @Email AND u.Role = 'Doctor'
                """;

            await using var connection = CreateConnection();
            await connection.OpenAsync(ct);
            await using var transaction = await connection.BeginTransactionAsync(ct);

            var doctorId = await connection.QuerySingleOrDefaultAsync<int?>(
                new CommandDefinition(doctorSql, new { Email = email }, transaction,
                    cancellationToken: ct));
            if (doctorId is null) return;

            await connection.ExecuteAsync(new CommandDefinition(
                "DELETE FROM DoctorSchedules WHERE DoctorId = @DoctorId",
                new { DoctorId = doctorId.Value }, transaction, cancellationToken: ct));

            const string insertSql = """
                INSERT INTO DoctorSchedules (DoctorId, DayOfWeek, StartTime, EndTime, IsActive)
                VALUES (@DoctorId, @DayOfWeek, @StartTime, @EndTime, 1)
                """;
            foreach (var s in schedules)
            {
                await connection.ExecuteAsync(new CommandDefinition(insertSql, new
                {
                    DoctorId  = doctorId.Value,
                    s.DayOfWeek,
                    s.StartTime,
                    s.EndTime
                }, transaction, cancellationToken: ct));
            }

            await transaction.CommitAsync(ct);
        }

        // ── Admin-facing queries ─────────────────────────────────────────────

        private const string BaseSelect = @"
            SELECT d.DoctorId, d.UserId, u.FullName, u.Email, u.PhoneNumber,
                   d.SpecializationId, s.Name,
                   d.LicenseNumber, d.Qualifications, d.YearsOfExperience,
                   d.Biography, d.ProfilePicturePath, d.CertificatePath,
                   d.ApprovalStatus, d.ApprovalRequestSentAt, u.CreatedAt
            FROM Doctors d
            JOIN Users u ON u.UserId = d.UserId
            LEFT JOIN Specializations s ON s.SpecializationId = d.SpecializationId";

        private static Doctor MapDoctor(SqlDataReader reader) => new Doctor
        {
            DoctorId              = reader.GetInt32(0),
            UserId                = reader.GetInt32(1),
            FullName              = reader.GetString(2),
            Email                 = reader.GetString(3),
            PhoneNumber           = reader.IsDBNull(4)  ? null : reader.GetString(4),
            SpecializationId      = reader.IsDBNull(5)  ? null : reader.GetInt32(5),
            SpecializationName    = reader.IsDBNull(6)  ? null : reader.GetString(6),
            LicenseNumber         = reader.IsDBNull(7)  ? null : reader.GetString(7),
            Qualifications        = reader.IsDBNull(8)  ? null : reader.GetString(8),
            YearsOfExperience     = reader.GetInt32(9),
            Biography             = reader.IsDBNull(10) ? null : reader.GetString(10),
            ProfilePicturePath    = reader.IsDBNull(11) ? null : reader.GetString(11),
            CertificatePath       = reader.IsDBNull(12) ? null : reader.GetString(12),
            ApprovalStatus        = reader.GetString(13),
            ApprovalRequestSentAt = reader.IsDBNull(14) ? null : reader.GetDateTime(14),
            CreatedAt             = reader.GetDateTime(15)
        };

        public void Create(int userId, int? specializationId, string? licenseNumber,
            string? biography, string? profilePicturePath, string? certificatePath)
        {
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand(@"
                INSERT INTO Doctors
                    (UserId, SpecializationId, LicenseNumber, Biography,
                     ProfilePicturePath, CertificatePath, ApprovalStatus)
                VALUES
                    (@UserId, @SpecializationId, @LicenseNumber, @Biography,
                     @ProfilePicturePath, @CertificatePath, 'Pending')",
                connection);
            command.Parameters.AddWithValue("@UserId",             userId);
            command.Parameters.AddWithValue("@SpecializationId",   (object?)specializationId  ?? DBNull.Value);
            command.Parameters.AddWithValue("@LicenseNumber",      (object?)licenseNumber     ?? DBNull.Value);
            command.Parameters.AddWithValue("@Biography",          (object?)biography         ?? DBNull.Value);
            command.Parameters.AddWithValue("@ProfilePicturePath", (object?)profilePicturePath ?? DBNull.Value);
            command.Parameters.AddWithValue("@CertificatePath",    (object?)certificatePath   ?? DBNull.Value);

            connection.Open();
            command.ExecuteNonQuery();
        }

        public List<Doctor> GetAll(
            string? search = null, int? specializationId = null, string? approvalStatus = null)
        {
            var doctors = new List<Doctor>();
            var sql = BaseSelect;
            var conditions = new List<string>();
            if (!string.IsNullOrWhiteSpace(search))
                conditions.Add("(u.FullName LIKE @Search OR u.Email LIKE @Search)");
            if (specializationId.HasValue)
                conditions.Add("d.SpecializationId = @SpecializationId");
            if (!string.IsNullOrWhiteSpace(approvalStatus))
                conditions.Add("d.ApprovalStatus = @ApprovalStatus");
            if (conditions.Count > 0)
                sql += " WHERE " + string.Join(" AND ", conditions);
            sql += " ORDER BY u.CreatedAt DESC";

            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand(sql, connection);
            if (!string.IsNullOrWhiteSpace(search))
                command.Parameters.AddWithValue("@Search", $"%{search}%");
            if (specializationId.HasValue)
                command.Parameters.AddWithValue("@SpecializationId", specializationId.Value);
            if (!string.IsNullOrWhiteSpace(approvalStatus))
                command.Parameters.AddWithValue("@ApprovalStatus", approvalStatus);

            connection.Open();
            using var reader = command.ExecuteReader();
            while (reader.Read()) doctors.Add(MapDoctor(reader));
            return doctors;
        }

        public Doctor? GetById(int doctorId)
        {
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand(BaseSelect + " WHERE d.DoctorId = @DoctorId", connection);
            command.Parameters.AddWithValue("@DoctorId", doctorId);

            connection.Open();
            using var reader = command.ExecuteReader();
            return reader.Read() ? MapDoctor(reader) : null;
        }

        public Doctor? GetByUserId(int userId)
        {
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand(BaseSelect + " WHERE d.UserId = @UserId", connection);
            command.Parameters.AddWithValue("@UserId", userId);

            connection.Open();
            using var reader = command.ExecuteReader();
            return reader.Read() ? MapDoctor(reader) : null;
        }

        public int GetCountByStatus(string approvalStatus)
        {
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand(
                "SELECT COUNT(*) FROM Doctors WHERE ApprovalStatus = @ApprovalStatus", connection);
            command.Parameters.AddWithValue("@ApprovalStatus", approvalStatus);
            connection.Open();
            return (int)command.ExecuteScalar()!;
        }

        public void MarkApprovalRequested(int doctorId)
        {
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand(@"
                UPDATE Doctors
                SET ApprovalRequestSentAt = SYSUTCDATETIME()
                WHERE DoctorId = @DoctorId AND ApprovalRequestSentAt IS NULL",
                connection);
            command.Parameters.AddWithValue("@DoctorId", doctorId);

            connection.Open();
            command.ExecuteNonQuery();
        }

        public void Approve(int doctorId)
        {
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand(
                "UPDATE Doctors SET ApprovalStatus = 'Active' WHERE DoctorId = @DoctorId",
                connection);
            command.Parameters.AddWithValue("@DoctorId", doctorId);

            connection.Open();
            command.ExecuteNonQuery();
        }

        public void Decline(int doctorId)
        {
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand(
                "UPDATE Doctors SET ApprovalStatus = 'Declined' WHERE DoctorId = @DoctorId",
                connection);
            command.Parameters.AddWithValue("@DoctorId", doctorId);

            connection.Open();
            command.ExecuteNonQuery();
        }

        public int GetAppointmentCount(int doctorId)
        {
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand(
                "SELECT COUNT(*) FROM Appointments WHERE DoctorId = @DoctorId", connection);
            command.Parameters.AddWithValue("@DoctorId", doctorId);
            connection.Open();
            return (int)command.ExecuteScalar()!;
        }
    }
}
