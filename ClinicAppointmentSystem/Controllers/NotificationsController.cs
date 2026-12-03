using ClinicAppointmentSystem.Data;
using ClinicAppointmentSystem.DTOs.Notifications;
using ClinicAppointmentSystem.Helpers;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinicAppointmentSystem.Controllers
{
    [ApiController]
    [Route("api/notifications")]
    [Authorize]
    public class NotificationsController : ControllerBase
    {
        private readonly NotificationRepository _notificationRepository;

        public NotificationsController(NotificationRepository notificationRepository)
        {
            _notificationRepository = notificationRepository;
        }

        // ── GET /api/notifications ───────────────────────────────────────────
        /// <summary>Returns the 10 most recent notifications for the current user.</summary>
        [HttpGet]
        public IActionResult GetRecent()
        {
            var userId = User.GetUserId();
            var notifications = _notificationRepository.GetRecentForUser(userId);
            var unreadCount   = _notificationRepository.GetUnreadCount(userId);

            var response = notifications.Select(n => new NotificationResponse
            {
                NotificationId = n.NotificationId,
                Title          = n.Title,
                Message        = n.Message,
                IsRead         = n.IsRead,
                CreatedAt      = n.CreatedAt
            }).ToList();

            return Ok(new { unreadCount, notifications = response });
        }

        // ── PUT /api/notifications/mark-read ────────────────────────────────
        /// <summary>Marks all unread notifications as read for the current user.</summary>
        [HttpPut("mark-read")]
        public IActionResult MarkAllRead()
        {
            _notificationRepository.MarkAllRead(User.GetUserId());
            return Ok(new { message = "All notifications marked as read." });
        }
    }
}
