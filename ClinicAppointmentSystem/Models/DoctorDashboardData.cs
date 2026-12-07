namespace ClinicAppointmentSystem.Models
{
    public class DoctorDashboardData
    {
        public int DoctorId { get; set; }
        public string DoctorName { get; set; } = string.Empty;
        public int TodayAppointments { get; set; }
        public int WeekAppointments { get; set; }
        public int PendingConfirmations { get; set; }
        public List<DoctorAppointment> TodayAppointmentList { get; set; } = [];
        public List<DoctorSchedule> Schedule { get; set; } = [];
    }

    public class DoctorAppointment
    {
        public int AppointmentId { get; set; }
        public string PatientName { get; set; } = string.Empty;
        public string DoctorName { get; set; } = string.Empty;
        public string ServiceName { get; set; } = string.Empty;
        public DateTime StartAt { get; set; }
        public string Status { get; set; } = string.Empty;
    }

    public class DoctorAppointmentDetails : DoctorAppointment
    {
        public string PatientEmail { get; set; } = string.Empty;
        public string? PatientPhone { get; set; }
        public DateTime EndAt { get; set; }
    }

    public class DoctorProfileData
    {
        public int DoctorId { get; set; }
        public int UserId { get; set; }
        public string FullName { get; set; } = string.Empty;
        public string FirstName { get; set; } = string.Empty;
        public string LastName { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string? Phone { get; set; }
        public int? SpecializationId { get; set; }
        public string? Specialization { get; set; }
        public string LicenseNumber { get; set; } = string.Empty;
        public string? Qualifications { get; set; }
        public int YearsOfExperience { get; set; }
        public string? Bio { get; set; }
        public string? ProfilePicturePath { get; set; }
    }

    public class SpecializationOption
    {
        public int SpecializationId { get; set; }
        public string Name { get; set; } = string.Empty;
    }

    public class DoctorScheduleInput
    {
        public int DayOfWeek { get; set; }
        public TimeSpan StartTime { get; set; }
        public TimeSpan EndTime { get; set; }
    }

    public class DoctorSchedule
    {
        public int ScheduleId { get; set; }
        public int DayOfWeek { get; set; }
        public TimeSpan StartTime { get; set; }
        public TimeSpan EndTime { get; set; }
        public bool IsActive { get; set; }
    }

    public class DoctorAvailabilityData
    {
        public List<DoctorSchedule> Schedules { get; set; } = [];
        public List<DoctorUnavailability> Unavailability { get; set; } = [];
    }
}
