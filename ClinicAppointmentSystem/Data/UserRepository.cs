using ClinicAppointmentSystem.Models;
using System.Data;
using Microsoft.Data.SqlClient;

namespace ClinicAppointmentSystem.Data
{
    public class UserRepository : IAuthenticationUserRepository
    {
        private readonly string _connectionString;

        public UserRepository(IConfiguration configuration)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection")
                ?? throw new InvalidOperationException(
                    "The 'DefaultConnection' connection string is missing from appsettings.json.");
        }

        private static readonly string SelectColumns =
            "UserId, FullName, Email, PhoneNumber, PasswordHash, Role, IsActive, IsOnline, DateOfBirth, Gender, Address, CreatedAt, MfaEnabled, AuthVersion";

        private static User MapUser(SqlDataReader reader) => new User
        {
            UserId      = reader.GetInt32(0),
            FullName    = reader.GetString(1),
            Email       = reader.GetString(2),
            PhoneNumber = reader.IsDBNull(3) ? null : reader.GetString(3),
            PasswordHash = reader.GetString(4),
            Role        = reader.GetString(5),
            IsActive    = reader.GetBoolean(6),
            IsOnline    = reader.GetBoolean(7),
            DateOfBirth = reader.IsDBNull(8) ? null : reader.GetDateTime(8),
            Gender      = reader.IsDBNull(9) ? null : reader.GetString(9),
            Address     = reader.IsDBNull(10) ? null : reader.GetString(10),
            CreatedAt   = reader.GetDateTime(11),
            MfaEnabled  = reader.GetBoolean(12),
            AuthVersion = reader.GetInt32(13)
        };

        public async Task<User?> GetByEmailAsync(string email, CancellationToken cancellationToken = default)
        {
            await using var connection = new SqlConnection(_connectionString);
            await using var command = new SqlCommand(
                $"SELECT {SelectColumns} FROM Users WHERE Email = @Email", connection);
            command.Parameters.Add("@Email", SqlDbType.NVarChar, 512).Value = email.Trim();

            await connection.OpenAsync(cancellationToken);
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            return await reader.ReadAsync(cancellationToken) ? MapUser(reader) : null;
        }

        public async Task<User?> GetByIdAsync(int userId, CancellationToken cancellationToken = default)
        {
            await using var connection = new SqlConnection(_connectionString);
            await using var command = new SqlCommand(
                $"SELECT {SelectColumns} FROM Users WHERE UserId = @UserId", connection);
            command.Parameters.Add("@UserId", SqlDbType.Int).Value = userId;
            await connection.OpenAsync(cancellationToken);
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            return await reader.ReadAsync(cancellationToken) ? MapUser(reader) : null;
        }

        public async Task<int?> GetAuthVersionAsync( int userId, CancellationToken cancellationToken = default)
        {
            await using var connection = new SqlConnection(_connectionString);
            await using var command = new SqlCommand(
                "SELECT AuthVersion FROM Users WHERE UserId = @UserId AND IsActive = 1",
                connection);

            command.Parameters.Add("@UserId", SqlDbType.Int).Value = userId;

            await connection.OpenAsync(cancellationToken);

            var value = await command.ExecuteScalarAsync(cancellationToken);

            return value is null or DBNull ? null : Convert.ToInt32(value);
        }

        public async Task SetOnlineAsync(int userId, bool isOnline, CancellationToken cancellationToken = default)
        {
            await using var connection = new SqlConnection(_connectionString);
            await using var command = new SqlCommand(
                "UPDATE Users SET IsOnline = @IsOnline WHERE UserId = @UserId", connection);
            command.Parameters.Add("@IsOnline", SqlDbType.Bit).Value = isOnline;
            command.Parameters.Add("@UserId", SqlDbType.Int).Value = userId;
            await connection.OpenAsync(cancellationToken);
            await command.ExecuteNonQueryAsync(cancellationToken);
        }

        public async Task InvalidateSessionsAsync(int userId, bool setOffline, CancellationToken cancellationToken = default)
        {
            await using var connection = new SqlConnection(_connectionString);
            await using var command = new SqlCommand(@"
                UPDATE Users
                SET AuthVersion = AuthVersion + 1,
                    IsOnline = CASE WHEN @SetOffline = 1 THEN 0 ELSE IsOnline END
                WHERE UserId = @UserId", connection);
            command.Parameters.Add("@SetOffline", SqlDbType.Bit).Value = setOffline;
            command.Parameters.Add("@UserId", SqlDbType.Int).Value = userId;
            await connection.OpenAsync(cancellationToken);
            await command.ExecuteNonQueryAsync(cancellationToken);
        }

        public User? GetByEmail(string email)
        {
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand(
                $"SELECT {SelectColumns} FROM Users WHERE Email = @Email", connection);
            command.Parameters.AddWithValue("@Email", email);

            connection.Open();
            using var reader = command.ExecuteReader();
            return reader.Read() ? MapUser(reader) : null;
        }

        public User? GetById(int userId)
        {
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand(
                $"SELECT {SelectColumns} FROM Users WHERE UserId = @UserId", connection);
            command.Parameters.AddWithValue("@UserId", userId);

            connection.Open();
            using var reader = command.ExecuteReader();
            return reader.Read() ? MapUser(reader) : null;
        }

        public List<User> GetByRole(string role)
        {
            var users = new List<User>();
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand(
                $"SELECT {SelectColumns} FROM Users WHERE Role = @Role", connection);
            command.Parameters.AddWithValue("@Role", role);

            connection.Open();
            using var reader = command.ExecuteReader();
            while (reader.Read()) users.Add(MapUser(reader));
            return users;
        }

        public void SetOnline(int userId, bool isOnline)
        {
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand(
                "UPDATE Users SET IsOnline = @IsOnline WHERE UserId = @UserId", connection);
            command.Parameters.AddWithValue("@IsOnline", isOnline);
            command.Parameters.AddWithValue("@UserId", userId);

            connection.Open();
            command.ExecuteNonQuery();
        }

        /// <summary>Returns the new user's UserId.</summary>
        public int Create(User user)
        {
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand(@"
                INSERT INTO Users
                    (FullName, Email, PhoneNumber, PasswordHash, Role, IsActive, DateOfBirth, Gender, Address, CreatedAt)
                OUTPUT INSERTED.UserId
                VALUES
                    (@FullName, @Email, @PhoneNumber, @PasswordHash, @Role, @IsActive, @DateOfBirth, @Gender, @Address, @CreatedAt)",
                connection);
            command.Parameters.AddWithValue("@FullName",     user.FullName);
            command.Parameters.AddWithValue("@Email",        user.Email);
            command.Parameters.AddWithValue("@PhoneNumber",  (object?)user.PhoneNumber  ?? DBNull.Value);
            command.Parameters.AddWithValue("@PasswordHash", user.PasswordHash);
            command.Parameters.AddWithValue("@Role",         user.Role);
            command.Parameters.AddWithValue("@IsActive",     user.IsActive);
            command.Parameters.AddWithValue("@DateOfBirth",  (object?)user.DateOfBirth  ?? DBNull.Value);
            command.Parameters.AddWithValue("@Gender",       (object?)user.Gender       ?? DBNull.Value);
            command.Parameters.AddWithValue("@Address",      (object?)user.Address      ?? DBNull.Value);
            command.Parameters.AddWithValue("@CreatedAt",    user.CreatedAt);

            connection.Open();
            return (int)command.ExecuteScalar()!;
        }

        /// <summary>
        /// Removes a user by ID. Used to roll back a failed registration
        /// before the linked Patient/Doctor row could be created.
        /// </summary>
        public void Delete(int userId)
        {
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand("DELETE FROM Users WHERE UserId = @UserId", connection);
            command.Parameters.AddWithValue("@UserId", userId);

            connection.Open();
            command.ExecuteNonQuery();
        }
    }
}
