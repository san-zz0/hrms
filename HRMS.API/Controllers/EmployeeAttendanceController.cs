using System.Security.Claims;
using HRMS.API.Interfaces;
using HRMS.API.RequestDtos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HRMS.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class EmployeeAttendanceController : ControllerBase
{
    private readonly IEmployeeAttendanceRepository _repository;

    public EmployeeAttendanceController(IEmployeeAttendanceRepository repository)
    {
        _repository = repository;
    }

    [HttpGet]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetAttendance(
        [FromQuery] AttendanceFilter attendanceFilter,
        CancellationToken cancellationToken
    )
    {
        var result = await _repository.GetAttendanceAsync(attendanceFilter, cancellationToken);
        return Ok(result);
    }

    [Authorize(Roles = "Admin")]
    [HttpGet("department-attendance-summary")]
    public async Task<IActionResult> GetDepartmentAttendanceSummary(
        CancellationToken cancellationToken
    )
    {
        var result = await _repository.GetDepartmentAttendanceSummaryAsync(cancellationToken);
        return Ok(result);
    }

    [HttpGet("employee")]
    [Authorize(Roles = "Admin,Employee")]
    public async Task<IActionResult> GetEmployeeAttendance(
        [FromQuery] int pageNumber = 1,
        [FromQuery] int pageSize = 10,
        CancellationToken cancellationToken = default
    )
    {
        var employeeIdClaim = User.FindFirstValue(ClaimTypes.Sid);

        if (!int.TryParse(employeeIdClaim, out int employeeId))
            return Unauthorized("Invalid employee information.");

        var result = await _repository.GetEmployeeAttendanceAsync(
            employeeId,
            pageNumber,
            pageSize,
            cancellationToken
        );

        return Ok(result);
    }

    [HttpPost("check-in")]
    public async Task<IActionResult> CheckIn()
    {
        var employeeIdClaim = User.FindFirstValue(ClaimTypes.Sid);

        if (!int.TryParse(employeeIdClaim, out int employeeId))
            return Unauthorized("Invalid employee information.");

        var result = await _repository.CheckInAsync(employeeId);

        if (!result)
            return BadRequest("Employee already checked in today.");

        return Ok("Check-in successful.");
    }

    [HttpPost("check-out")]
    public async Task<IActionResult> CheckOut()
    {
        var employeeIdClaim = User.FindFirstValue(ClaimTypes.Sid);

        if (!int.TryParse(employeeIdClaim, out int employeeId))
            return Unauthorized("Invalid employee information.");

        var result = await _repository.CheckOutAsync(employeeId);

        if (!result)
            return BadRequest("Check-in record not found or already checked out.");

        return Ok("Check-out successful.");
    }
}
