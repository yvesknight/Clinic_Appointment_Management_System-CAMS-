using ClinicAppointmentSystem.Models;
using Microsoft.Data.SqlClient;

namespace ClinicAppointmentSystem.Data
{
    public class ConsultationServiceRepository
    {
        private readonly string _connectionString;

        public ConsultationServiceRepository(IConfiguration configuration)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection")!;
        }

        private const string SelectColumns =
            "ConsultationServiceId, Name, Description, DurationMinutes, Price, IsActive, CreatedAt";

        private static ConsultationService MapService(SqlDataReader reader) => new ConsultationService
        {
            ConsultationServiceId = reader.GetInt32(0),
            Name                  = reader.GetString(1),
            Description           = reader.IsDBNull(2) ? null : reader.GetString(2),
            DurationMinutes       = reader.GetInt32(3),
            Price                 = reader.GetDecimal(4),
            IsActive              = reader.GetBoolean(5),
            CreatedAt             = reader.GetDateTime(6)
        };

        public List<ConsultationService> GetAll()
        {
            var list = new List<ConsultationService>();
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand(
                $"SELECT {SelectColumns} FROM ConsultationServices ORDER BY Name", connection);

            connection.Open();
            using var reader = command.ExecuteReader();
            while (reader.Read()) list.Add(MapService(reader));
            return list;
        }

        public List<ConsultationService> GetActive()
        {
            var list = new List<ConsultationService>();
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand(
                $"SELECT {SelectColumns} FROM ConsultationServices WHERE IsActive = 1 ORDER BY Name", connection);

            connection.Open();
            using var reader = command.ExecuteReader();
            while (reader.Read()) list.Add(MapService(reader));
            return list;
        }

        public ConsultationService? GetById(int id)
        {
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand(
                $"SELECT {SelectColumns} FROM ConsultationServices WHERE ConsultationServiceId = @Id",
                connection);
            command.Parameters.AddWithValue("@Id", id);

            connection.Open();
            using var reader = command.ExecuteReader();
            return reader.Read() ? MapService(reader) : null;
        }

        public void Create(ConsultationService service)
        {
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand(@"
                INSERT INTO ConsultationServices (Name, Description, DurationMinutes, Price, IsActive)
                VALUES (@Name, @Description, @DurationMinutes, @Price, @IsActive)",
                connection);
            command.Parameters.AddWithValue("@Name",            service.Name);
            command.Parameters.AddWithValue("@Description",     (object?)service.Description ?? DBNull.Value);
            command.Parameters.AddWithValue("@DurationMinutes", service.DurationMinutes);
            command.Parameters.AddWithValue("@Price",           service.Price);
            command.Parameters.AddWithValue("@IsActive",        service.IsActive);

            connection.Open();
            command.ExecuteNonQuery();
        }

        public void Update(ConsultationService service)
        {
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand(@"
                UPDATE ConsultationServices
                SET Name = @Name, Description = @Description,
                    DurationMinutes = @DurationMinutes, Price = @Price, IsActive = @IsActive
                WHERE ConsultationServiceId = @Id",
                connection);
            command.Parameters.AddWithValue("@Name",            service.Name);
            command.Parameters.AddWithValue("@Description",     (object?)service.Description ?? DBNull.Value);
            command.Parameters.AddWithValue("@DurationMinutes", service.DurationMinutes);
            command.Parameters.AddWithValue("@Price",           service.Price);
            command.Parameters.AddWithValue("@IsActive",        service.IsActive);
            command.Parameters.AddWithValue("@Id",              service.ConsultationServiceId);

            connection.Open();
            command.ExecuteNonQuery();
        }

        public void Delete(int id)
        {
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand(
                "DELETE FROM ConsultationServices WHERE ConsultationServiceId = @Id", connection);
            command.Parameters.AddWithValue("@Id", id);

            connection.Open();
            command.ExecuteNonQuery();
        }
    }
}
