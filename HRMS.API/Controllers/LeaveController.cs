using System.Security.Claims;
using HRMS.API.Interfaces;
using HRMS.API.RequestDtos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HRMS.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class LeaveController : ControllerBase
{
    private readonly ILeaveRepository _repository;

    public LeaveController(ILeaveRepository repository)
    {
        _repository = repository;
    }

    [HttpGet]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetLeaveRequests(
        [FromQuery] LeaveRequestFilter filter,
        CancellationToken cancellationToken
    )
    {
        var result = await _repository.GetLeaveRequestsAsync(filter, cancellationToken);
        return Ok(result);
    }

    [HttpPut("approve")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> ApproveLeaveRequest(
        [FromBody] ApproveOrRejectLeaveRequestDto dto,
        CancellationToken cancellationToken
    )
    {
        var employeeIdClaim = User.FindFirstValue(ClaimTypes.Sid);

        if (!int.TryParse(employeeIdClaim, out int employeeId))
            return Unauthorized("Invalid employee information.");

        try
        {
            await _repository.ApproveLeaveRequestAsync(employeeId, dto, cancellationToken);
            return Ok(new { success = true, message = "Leave request approved successfully." });
        }
        catch (Exception ex)
        {
            return StatusCode(
                500,
                new
                {
                    success = false,
                    // message = "An error occurred while approving the leave request.",
                    message = ex.Message,
                }
            );
        }
    }

    [HttpPut("reject")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> RejectLeaveRequest(
        [FromBody] ApproveOrRejectLeaveRequestDto request,
        CancellationToken cancellationToken
    )
    {
        var employeeIdClaim = User.FindFirstValue(ClaimTypes.Sid);

        if (!int.TryParse(employeeIdClaim, out int employeeId))
            return Unauthorized("Invalid employee information.");

        // if (!ModelState.IsValid)
        //     return BadRequest(ModelState);

        var result = await _repository.RejectLeaveRequestAsync(
            employeeId,
            request,
            cancellationToken
        );

        if (!result)
        {
            return BadRequest(
                new { Success = false, Message = "Leave request not found or already processed." }
            );
        }

        return Ok(new { Success = true, Message = "Leave request rejected successfully." });
    }

    [HttpPost("apply")]
    [Authorize(Roles = "Admin,Employee")]
    public async Task<IActionResult> ApplyLeave([FromBody] LeaveRequestDto request)
    {
        var employeeIdClaim = User.FindFirstValue(ClaimTypes.Sid);

        if (!int.TryParse(employeeIdClaim, out int employeeId))
            return Unauthorized("Invalid employee information.");

        int leaveId = await _repository.ApplyLeaveAsync(request, employeeId);
        return Ok(new { Message = "Leave request submitted successfully.", LeaveId = leaveId });
    }

    [HttpGet("total-pending-leave-requests")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetTotalPendingLeaveRequests(
        CancellationToken cancellationToken
    )
    {
        var total = await _repository.GetTotalPendingLeaveRequestsAsync(cancellationToken);
        return Ok(new { TotalPendingLeaveRequests = total });
    }

    [HttpGet("employee")]
    [Authorize(Roles = "Admin,Employee")]
    public async Task<IActionResult> GetEmployeeLeaves(
        [FromQuery] LeaveRequestFilterForAnEmployee filter
    )
    {
        var employeeIdClaim = User.FindFirstValue(ClaimTypes.Sid);

        if (!int.TryParse(employeeIdClaim, out int employeeId))
            return Unauthorized("Invalid employee information.");

        var result = await _repository.GetLeaveRequestsAsync(filter, employeeId);

        return Ok(result);
    }

    [HttpGet("employee/balances")]
    [Authorize(Roles = "Admin,Employee")]
    public async Task<IActionResult> GetEmployeeLeaveBalances([FromQuery] short? year)
    {
        var employeeIdClaim = User.FindFirstValue(ClaimTypes.Sid);

        if (!int.TryParse(employeeIdClaim, out int employeeId))
            return Unauthorized("Invalid employee information.");

        var result = await _repository.GetEmployeeLeaveBalancesAsync(employeeId, year);

        return Ok(result);
    }

    [HttpDelete("employee")]
    [Authorize(Roles = "Admin,Employee")]
    public async Task<IActionResult> DeleteLeaveRequest(int leaveId)
    {
        var employeeIdClaim = User.FindFirstValue(ClaimTypes.Sid);

        if (!int.TryParse(employeeIdClaim, out int employeeId))
            return Unauthorized("Invalid employee information.");

        var result = await _repository.DeleteLeaveRequestAsync(leaveId, employeeId);

        if (!result)
            return BadRequest("Leave request not found or cannot be deleted.");

        return Ok(new { Message = "Leave request deleted successfully." });
    }

    [HttpGet("leave-types")]
    [Authorize(Roles = "Admin,Employee")]
    public async Task<IActionResult> GetLeaveTypes()
    {
        var leaveTypes = await _repository.GetLeaveTypesAsync();

        return Ok(leaveTypes);
    }
}
