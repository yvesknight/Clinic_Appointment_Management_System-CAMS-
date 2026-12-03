using System.ComponentModel.DataAnnotations;

namespace ClinicAppointmentSystem.DTOs.Doctor
{
    public class ReplaceSchedulesRequest
    {
        [Required]
        public List<ScheduleEntryRequest> Schedules { get; set; } = [];
    }

    public class ScheduleEntryRequest
    {
        /// <summary>0 = Sunday … 6 = Saturday (matches .NET DayOfWeek).</summary>
        [Range(0, 6)]
        public int DayOfWeek { get; set; }

        /// <summary>e.g. "08:00:00"</summary>
        [Required]
        public TimeSpan StartTime { get; set; }

        /// <summary>e.g. "16:00:00"</summary>
        [Required]
        public TimeSpan EndTime { get; set; }
    }
}
