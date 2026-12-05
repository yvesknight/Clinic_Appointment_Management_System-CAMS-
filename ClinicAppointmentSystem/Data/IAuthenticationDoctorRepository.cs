using ClinicAppointmentSystem.Models;

namespace ClinicAppointmentSystem.Data;

public interface IAuthenticationDoctorRepository
{
    Doctor? GetByUserId(int userId);
}
