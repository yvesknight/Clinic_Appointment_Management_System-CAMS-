using ClinicAppointmentSystem.Models;
using Microsoft.Data.SqlClient;

namespace ClinicAppointmentSystem.Data
{
    public class UserRepository
    {
        private readonly string _connectionString;

        public UserRepository(IConfiguration configuration)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection")
                ?? throw new InvalidOperationException(
                    "The 'DefaultConnection' connection string is missing from appsettings.json.");
        }

        private static readonly string SelectColumns =
            "UserId, FullName, Email, PhoneNumber, PasswordHash, Role, IsActive, IsOnline, DateOfBirth, Gender, Address, CreatedAt";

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
            CreatedAt   = reader.GetDateTime(11)
        };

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
