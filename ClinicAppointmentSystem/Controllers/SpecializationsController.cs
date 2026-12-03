using ClinicAppointmentSystem.Data;
using ClinicAppointmentSystem.DTOs.Admin;
using ClinicAppointmentSystem.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinicAppointmentSystem.Controllers
{
    [ApiController]
    [Route("api/specializations")]
    public class SpecializationsController : ControllerBase
    {
        private readonly SpecializationRepository _specializationRepository;

        public SpecializationsController(SpecializationRepository specializationRepository)
        {
            _specializationRepository = specializationRepository;
        }

        // ── GET /api/specializations ─────────────────────────────────────────
        /// <summary>
        /// Returns all specializations. Available to any authenticated user
        /// (Doctors need this for their profile edit; Patients need it for search).
        /// </summary>
        [HttpGet]
        [Authorize]
        public IActionResult GetAll()
        {
            return Ok(_specializationRepository.GetAll());
        }

        // ── POST /api/specializations ────────────────────────────────────────
        [HttpPost]
        [Authorize(Policy = "AdminOnly")]
        public IActionResult Create([FromBody] SpecializationRequest request)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            _specializationRepository.Create(new Specialization
            {
                Name        = request.Name,
                Description = request.Description,
                IsActive    = request.IsActive
            });

            return Ok(new { message = "Specialization created successfully." });
        }

        // ── PUT /api/specializations/{id} ────────────────────────────────────
        [HttpPut("{id:int}")]
        [Authorize(Policy = "AdminOnly")]
        public IActionResult Update(int id, [FromBody] SpecializationRequest request)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            var existing = _specializationRepository.GetById(id);
            if (existing == null) return NotFound(new { error = "Specialization not found." });

            existing.Name        = request.Name;
            existing.Description = request.Description;
            existing.IsActive    = request.IsActive;

            _specializationRepository.Update(existing);
            return Ok(new { message = "Specialization updated successfully." });
        }

        // ── DELETE /api/specializations/{id} ─────────────────────────────────
        [HttpDelete("{id:int}")]
        [Authorize(Policy = "AdminOnly")]
        public IActionResult Delete(int id)
        {
            var existing = _specializationRepository.GetById(id);
            if (existing == null) return NotFound(new { error = "Specialization not found." });

            _specializationRepository.Delete(id);
            return Ok(new { message = "Specialization deleted." });
        }
    }
}
