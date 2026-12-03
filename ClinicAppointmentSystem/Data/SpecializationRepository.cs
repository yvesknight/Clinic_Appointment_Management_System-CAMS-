using ClinicAppointmentSystem.Models;
using Microsoft.Data.SqlClient;

namespace ClinicAppointmentSystem.Data
{
    public class SpecializationRepository
    {
        private readonly string _connectionString;

        public SpecializationRepository(IConfiguration configuration)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection")!;
        }

        private const string SelectWithDoctorCount = @"
            SELECT s.SpecializationId, s.Name, s.Description, s.IsActive, s.CreatedAt,
                   (SELECT COUNT(*) FROM Doctors d WHERE d.SpecializationId = s.SpecializationId) AS DoctorCount
            FROM Specializations s";

        private static Specialization MapSpecialization(SqlDataReader reader) => new Specialization
        {
            SpecializationId = reader.GetInt32(0),
            Name             = reader.GetString(1),
            Description      = reader.IsDBNull(2) ? null : reader.GetString(2),
            IsActive         = reader.GetBoolean(3),
            CreatedAt        = reader.GetDateTime(4),
            DoctorCount      = reader.GetInt32(5)
        };

        public List<Specialization> GetAll()
        {
            var list = new List<Specialization>();
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand(SelectWithDoctorCount + " ORDER BY s.Name", connection);

            connection.Open();
            using var reader = command.ExecuteReader();
            while (reader.Read()) list.Add(MapSpecialization(reader));
            return list;
        }

        public Specialization? GetById(int specializationId)
        {
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand(
                SelectWithDoctorCount + " WHERE s.SpecializationId = @Id", connection);
            command.Parameters.AddWithValue("@Id", specializationId);

            connection.Open();
            using var reader = command.ExecuteReader();
            return reader.Read() ? MapSpecialization(reader) : null;
        }

        public void Create(Specialization specialization)
        {
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand(
                "INSERT INTO Specializations (Name, Description, IsActive) VALUES (@Name, @Description, @IsActive)",
                connection);
            command.Parameters.AddWithValue("@Name",        specialization.Name);
            command.Parameters.AddWithValue("@Description", (object?)specialization.Description ?? DBNull.Value);
            command.Parameters.AddWithValue("@IsActive",    specialization.IsActive);

            connection.Open();
            command.ExecuteNonQuery();
        }

        public void Update(Specialization specialization)
        {
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand(@"
                UPDATE Specializations
                SET Name = @Name, Description = @Description, IsActive = @IsActive
                WHERE SpecializationId = @Id",
                connection);
            command.Parameters.AddWithValue("@Name",        specialization.Name);
            command.Parameters.AddWithValue("@Description", (object?)specialization.Description ?? DBNull.Value);
            command.Parameters.AddWithValue("@IsActive",    specialization.IsActive);
            command.Parameters.AddWithValue("@Id",          specialization.SpecializationId);

            connection.Open();
            command.ExecuteNonQuery();
        }

        /// <summary>
        /// Unlinks any doctors assigned to this specialization before deleting it,
        /// so the delete never fails on the foreign key constraint.
        /// </summary>
        public void Delete(int specializationId)
        {
            using var connection = new SqlConnection(_connectionString);
            connection.Open();
            using var transaction = connection.BeginTransaction();

            using (var unlink = new SqlCommand(
                "UPDATE Doctors SET SpecializationId = NULL WHERE SpecializationId = @Id",
                connection, transaction))
            {
                unlink.Parameters.AddWithValue("@Id", specializationId);
                unlink.ExecuteNonQuery();
            }

            using (var delete = new SqlCommand(
                "DELETE FROM Specializations WHERE SpecializationId = @Id",
                connection, transaction))
            {
                delete.Parameters.AddWithValue("@Id", specializationId);
                delete.ExecuteNonQuery();
            }

            transaction.Commit();
        }
    }
}
