using HRMS.API.Interfaces;
using HRMS.API.RequestDtos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HRMS.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class DesignationsController : ControllerBase
{
    private readonly IDesignationRepository _repository;

    public DesignationsController(IDesignationRepository repository)
    {
        _repository = repository;
    }

    [HttpPost]
    public async Task<IActionResult> Create(DesignationDto dto, CancellationToken cancellationToken)
    {
        var id = await _repository.CreateAsync(dto, cancellationToken);
        return Created(
            "",
            new { DesignationId = id, Message = "Designation created successfully" }
        );
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(
        short id,
        [FromBody] DesignationDto dto,
        CancellationToken cancellationToken
    )
    {
        var result = await _repository.UpdateAsync(id, dto, cancellationToken);

        if (!result)
            return NotFound(new { Message = "Designation not found" });

        return Ok(new { Message = "Designation updated successfully" });
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(short id, CancellationToken cancellationToken)
    {
        var result = await _repository.DeleteAsync(id, cancellationToken);

        if (!result)
            return NotFound(new { Message = "Designation not found" });

        return Ok(new { Message = "Designation deleted successfully" });
    }
}
