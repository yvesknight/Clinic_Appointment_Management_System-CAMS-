using ClinicAppointmentSystem.Data;
using ClinicAppointmentSystem.DTOs.Admin;
using ClinicAppointmentSystem.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinicAppointmentSystem.Controllers
{
    [ApiController]
    [Route("api/consultation-services")]
    public class ConsultationServicesController : ControllerBase
    {
        private readonly ConsultationServiceRepository _serviceRepository;

        public ConsultationServicesController(ConsultationServiceRepository serviceRepository)
        {
            _serviceRepository = serviceRepository;
        }

        [HttpGet("~/api/public/consultation-services")]
        [AllowAnonymous]
        public IActionResult GetPublicActive()
        {
            return Ok(_serviceRepository.GetActive());
        }

        // ── GET /api/consultation-services ───────────────────────────────────
        /// <summary>
        /// Returns all consultation services. Available to any authenticated user
        /// (Patients need this for the booking form).
        /// </summary>
        [HttpGet]
        [Authorize]
        public IActionResult GetAll()
        {
            return Ok(_serviceRepository.GetAll());
        }

        // ── POST /api/consultation-services ──────────────────────────────────
        [HttpPost]
        [Authorize(Policy = "AdminOnly")]
        public IActionResult Create([FromBody] ConsultationServiceRequest request)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            _serviceRepository.Create(new ConsultationService
            {
                Name            = request.Name,
                Description     = request.Description,
                DurationMinutes = request.DurationMinutes,
                Price           = request.Price,
                IsActive        = request.IsActive
            });

            return Ok(new { message = "Consultation service created successfully." });
        }

        // ── PUT /api/consultation-services/{id} ───────────────────────────────
        [HttpPut("{id:int}")]
        [Authorize(Policy = "AdminOnly")]
        public IActionResult Update(int id, [FromBody] ConsultationServiceRequest request)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            var existing = _serviceRepository.GetById(id);
            if (existing == null) return NotFound(new { error = "Consultation service not found." });

            existing.Name            = request.Name;
            existing.Description     = request.Description;
            existing.DurationMinutes = request.DurationMinutes;
            existing.Price           = request.Price;
            existing.IsActive        = request.IsActive;

            _serviceRepository.Update(existing);
            return Ok(new { message = "Consultation service updated successfully." });
        }

        // ── DELETE /api/consultation-services/{id} ────────────────────────────
        [HttpDelete("{id:int}")]
        [Authorize(Policy = "AdminOnly")]
        public IActionResult Delete(int id)
        {
            var existing = _serviceRepository.GetById(id);
            if (existing == null) return NotFound(new { error = "Consultation service not found." });

            _serviceRepository.Delete(id);
            return Ok(new { message = "Consultation service deleted." });
        }
    }
}
