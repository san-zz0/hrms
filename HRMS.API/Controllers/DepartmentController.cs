using HRMS.API.Interfaces;
using HRMS.API.RequestDtos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HRMS.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class DepartmentsController : ControllerBase
{
    private readonly IDepartmentRepository _repository;

    public DepartmentsController(IDepartmentRepository repository)
    {
        _repository = repository;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(CancellationToken cancellationToken)
    {
        var departments = await _repository.GetAllAsync(cancellationToken);
        return Ok(departments);
    }

    [HttpPost]
    public async Task<IActionResult> Create(DepartmentDto dto, CancellationToken cancellationToken)
    {
        var id = await _repository.CreateAsync(dto, cancellationToken);
        return Created("", new { DepartmentId = id, Message = "Department created successfully" });
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(
        short id,
        [FromBody] DepartmentDto dto,
        CancellationToken cancellationToken
    )
    {
        var result = await _repository.UpdateAsync(id, dto, cancellationToken);

        if (!result)
            return NotFound(new { Message = "Department not found" });

        return Ok(new { Message = "Department updated successfully" });
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(short id, CancellationToken cancellationToken)
    {
        var result = await _repository.DeleteAsync(id, cancellationToken);

        if (!result)
            return NotFound(new { Message = "Department not found" });

        return Ok(new { Message = "Department deleted successfully" });
    }

    [HttpGet("designation")]
    public async Task<IActionResult> GetDepartments(CancellationToken cancellationToken)
    {
        var result = await _repository.GetDepartmentsWithDesignationsAsync(cancellationToken);
        return Content(result, "application/json");
    }

    [HttpGet("details")]
    public async Task<IActionResult> GetDepartmentDetails(CancellationToken cancellationToken)
    {
        var result = await _repository.GetDepartmentDetailsAsync(cancellationToken);
        return Ok(result);
    }
}
