using ClinicAppointmentSystem.Models;
using Microsoft.Data.SqlClient;

namespace ClinicAppointmentSystem.Data
{
    public class NotificationRepository
    {
        private readonly string _connectionString;

        public NotificationRepository(IConfiguration configuration)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection")!;
        }

        /// <summary>Inserts one notification for every user that holds the given role.</summary>
        public void NotifyRole(string role, string title, string message)
        {
            using var connection = new SqlConnection(_connectionString);
            connection.Open();

            var userIds = new List<int>();
            using (var getUsers = new SqlCommand("SELECT UserId FROM Users WHERE Role = @Role", connection))
            {
                getUsers.Parameters.AddWithValue("@Role", role);
                using var reader = getUsers.ExecuteReader();
                while (reader.Read()) userIds.Add(reader.GetInt32(0));
            }

            foreach (var userId in userIds)
            {
                using var insert = new SqlCommand(
                    "INSERT INTO Notifications (UserId, Title, Message) VALUES (@UserId, @Title, @Message)",
                    connection);
                insert.Parameters.AddWithValue("@UserId",  userId);
                insert.Parameters.AddWithValue("@Title",   title);
                insert.Parameters.AddWithValue("@Message", message);
                insert.ExecuteNonQuery();
            }
        }

        public List<Notification> GetRecentForUser(int userId, int take = 10)
        {
            var list = new List<Notification>();
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand(@"
                SELECT TOP (@Take) NotificationId, UserId, Title, Message, IsRead, CreatedAt
                FROM Notifications
                WHERE UserId = @UserId
                ORDER BY CreatedAt DESC",
                connection);
            command.Parameters.AddWithValue("@Take",   take);
            command.Parameters.AddWithValue("@UserId", userId);

            connection.Open();
            using var reader = command.ExecuteReader();
            while (reader.Read())
            {
                list.Add(new Notification
                {
                    NotificationId = reader.GetInt32(0),
                    UserId         = reader.GetInt32(1),
                    Title          = reader.GetString(2),
                    Message        = reader.GetString(3),
                    IsRead         = reader.GetBoolean(4),
                    CreatedAt      = reader.GetDateTime(5)
                });
            }
            return list;
        }

        public int GetUnreadCount(int userId)
        {
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand(
                "SELECT COUNT(*) FROM Notifications WHERE UserId = @UserId AND IsRead = 0", connection);
            command.Parameters.AddWithValue("@UserId", userId);

            connection.Open();
            return (int)command.ExecuteScalar()!;
        }

        public void MarkAllRead(int userId)
        {
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand(
                "UPDATE Notifications SET IsRead = 1 WHERE UserId = @UserId AND IsRead = 0", connection);
            command.Parameters.AddWithValue("@UserId", userId);

            connection.Open();
            command.ExecuteNonQuery();
        }
    }
}
