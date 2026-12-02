using HRMS.API.RequestDtos;
using HRMS.API.ResponseDtos;

namespace HRMS.API.Interfaces;

public interface ILeaveRepository
{
    Task<PagedResult<LeaveResponseDto>> GetLeaveRequestsAsync(
        LeaveRequestFilter filter,
        CancellationToken cancellationToken
    );

    Task ApproveLeaveRequestAsync(
        int employeeId,
        ApproveOrRejectLeaveRequestDto dto,
        CancellationToken cancellationToken
    );

    Task<bool> RejectLeaveRequestAsync(
        int employeeId,
        ApproveOrRejectLeaveRequestDto dto,
        CancellationToken cancellationToken
    );

    Task<int> ApplyLeaveAsync(LeaveRequestDto dto, int employeeId);

    Task<int> GetTotalPendingLeaveRequestsAsync(CancellationToken cancellationToken);

    Task<PagedResult<LeaveResponseDtoForAnEmployee>> GetLeaveRequestsAsync(
        LeaveRequestFilterForAnEmployee filter,
        int employeeId
    );

    Task<IEnumerable<EmployeeLeaveBalanceDto>> GetEmployeeLeaveBalancesAsync(
        int employeeId,
        short? year = null
    );

    Task<bool> DeleteLeaveRequestAsync(int leaveId, int employeeId);
    Task<IEnumerable<LeaveType>> GetLeaveTypesAsync();
}
