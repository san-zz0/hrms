using HRMS.API.RequestDtos;
using HRMS.API.ResponseDtos;

namespace HRMS.API.Interfaces;

public interface IEmployeeAttendanceRepository
{
    Task<IEnumerable<AttendanceFiltered>> GetAttendanceAsync(
        AttendanceFilter request,
        CancellationToken cancellationToken = default
    );
    Task<IEnumerable<DepartmentAttendanceSummary>> GetDepartmentAttendanceSummaryAsync(
        CancellationToken cancellationToken = default
    );
    Task<IEnumerable<EmployeeAttendanceDto>> GetEmployeeAttendanceAsync(
        int employeeId,
        int pageNumber,
        int pageSize,
        CancellationToken cancellationToken
    );

    Task<bool> CheckInAsync(int employeeId);
    Task<bool> CheckOutAsync(int employeeId);
}
