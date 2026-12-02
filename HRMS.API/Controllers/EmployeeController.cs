using System.Security.Claims;
using HRMS.API.Interfaces;
using HRMS.API.RequestDtos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HRMS.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class EmployeesController : ControllerBase
{
    private readonly IEmployeeRepository _repository;
    private readonly IEmailService _emailService;

    public EmployeesController(IEmployeeRepository repository, IEmailService emailService)
    {
        _repository = repository;
        _emailService = emailService;
    }

    [Authorize(Roles = "Admin")]
    [HttpPut("salary-structure/{id:int}")]
    public async Task<IActionResult> UpdateSalaryStructure(
        int id,
        SalaryStructureDto dto,
        CancellationToken cancellationToken
    )
    {
        var result = await _repository.UpdateSalaryStructureAsync(id, dto, cancellationToken);

        if (result == 0)
            return NotFound();

        return NoContent();
    }

    [Authorize(Roles = "Admin")]
    [HttpPost("salary-structure")]
    public async Task<IActionResult> InsertSalaryStructure(
        SalaryStructureDto dto,
        CancellationToken cancellationToken
    )
    {
        var id = await _repository.InsertSalaryStructureAsync(dto, cancellationToken);
        return Created("", new { SalaryStructureId = id });
    }

    [HttpDelete("salary-structure/{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeleteSalaryStructure(
        int id,
        CancellationToken cancellationToken
    )
    {
        var result = await _repository.DeleteSalaryStructureAsync(id, cancellationToken);

        if (!result)
            return BadRequest(
                "Salary record cannot be deleted. Only the latest salary record can be deleted, and the employee must have another salary record."
            );

        return NoContent();
    }

    // POST: api/employees
    // [HttpPost]
    // public async Task<IActionResult> Create(EmployeeDto dto, CancellationToken cancellationToken)
    // {
    //     Employee employee = new Employee
    //     {
    //         EmployeeName = dto.EmployeeName,
    //         Email = dto.Email,
    //         Phone = dto.Phone,
    //         JoiningDate = dto.JoiningDate,
    //         IsActive = dto.IsActive,
    //         DesignationId = dto.DesignationId,
    //     };

    //     var id = await _repository.CreateAsync(employee, cancellationToken);

    //     return CreatedAtAction(
    //         nameof(GetById),
    //         new { id },
    //         new { EmployeeId = id, Message = "Employee created successfully" }
    //     );
    // }
    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Create(EmployeeDto dto, CancellationToken cancellationToken)
    {
        var id = await _repository.CreateAsync(dto, cancellationToken);

        return Created("", new { EmployeeId = id, Message = "Employee created successfully" });
    }

    // PUT: api/employees/1
    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")] // change
    public async Task<IActionResult> Update(
        int id,
        [FromBody] EmployeeDto dto,
        CancellationToken cancellationToken
    )
    {
        var result = await _repository.UpdateAsync(id, dto, cancellationToken);

        if (!result)
            return NotFound(new { Message = "Employee not found" });

        return Ok(new { Message = "Employee updated successfully" });
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
    {
        var result = await _repository.DeleteAsync(id, cancellationToken);

        if (!result)
            return NotFound(new { Message = "Employee not found" });

        return Ok(new { Message = "Employee deleted successfully" });
    }

    [HttpGet]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetEmployees(
        [FromQuery] EmployeeFilter filter,
        CancellationToken cancellationToken
    )
    {
        var result = await _repository.GetEmployeesAsync(filter, cancellationToken);
        return Ok(result);
    }

    [HttpGet("salary-structure/employee")]
    [Authorize(Roles = "Admin,Employee")]
    public async Task<IActionResult> GetSalaryStructures(CancellationToken cancellationToken)
    {
        var employeeIdClaim = User.FindFirstValue(ClaimTypes.Sid);

        if (!int.TryParse(employeeIdClaim, out int employeeId))
            return Unauthorized("Invalid employee information.");

        var salaryStructures = await _repository.GetSalaryStructuresByEmployeeIdAsync(
            employeeId,
            cancellationToken
        );

        if (salaryStructures == null || !salaryStructures.Any())
        {
            return NotFound(new { message = "No salary structures found for this employee." });
        }

        return Ok(salaryStructures);
    }

    [HttpGet("details/employee")]
    [Authorize(Roles = "Admin,Employee")]
    public async Task<IActionResult> GetEmployeeDetails(CancellationToken cancellationToken)
    {
        var employeeIdClaim = User.FindFirstValue(ClaimTypes.Sid);

        if (!int.TryParse(employeeIdClaim, out int employeeId))
            return Unauthorized("Invalid employee information.");

        var employee = await _repository.GetEmployeeDetailsAsync(employeeId, cancellationToken);

        if (employee is null)
            return NotFound(new { Message = $"Employee with ID {employeeId} not found." });

        return Ok(employee);
    }

    [HttpGet("salary-structure")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetSalaryStructures(
        int? departmentId = null,
        int? designationId = null,
        int pageNumber = 1,
        int pageSize = 10
    )
    {
        var result = await _repository.GetSalaryStructuresAsync(
            departmentId,
            designationId,
            pageNumber,
            pageSize
        );

        var totalRecords = result.FirstOrDefault()?.TotalRecords ?? 0;

        return Ok(
            new
            {
                Data = result,
                TotalRecords = totalRecords,
                PageNumber = pageNumber,
                PageSize = pageSize,
                TotalPages = (int)Math.Ceiling((double)totalRecords / pageSize),
            }
        );
    }

    [HttpGet("salary-structure/{employeeCode}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetSalaryStructures(string employeeCode)
    {
        var salaryStructures = await _repository.GetSalaryStructuresByEmployeeCode(employeeCode);

        if (!salaryStructures.Any())
            return NotFound("No salary structures found for this employee.");

        return Ok(salaryStructures);
    }
}
