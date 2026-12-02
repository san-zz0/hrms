using Dapper;
using HRMS.API.Data;
using HRMS.API.Interfaces;
using HRMS.API.ResponseDtos;

namespace HRMS.API.Repositories;

public class DashboardRepository : IDashboardRepository
{
    private readonly DapperContext _context;

    public DashboardRepository(DapperContext context)
    {
        _context = context;
    }

    /*
        Attendance status: present, absent, leave, halfday
        -- SELECT COUNT(*) FROM EmployeeAttendance WHERE [Status] = 'Leave'
    */

    public async Task<Dashboard> GetDashboardAsync(
        DateOnly fromDate,
        CancellationToken cancellationToken
    )
    {
        const string sql = """
                SELECT
                    (SELECT COUNT(*) FROM Employees)
                        AS TotalEmployees,
                    (SELECT COUNT(*) FROM Employees WHERE IsActive = 1)
                        AS TotalActiveEmployees,
                    (SELECT COUNT(*) FROM EmployeeAttendance WHERE [Status] NOT IN ('Absent', 'Leave') AND WorkDate = CAST(GETDATE() AS DATE))
                        AS TotalEmployeesPresent,
                    (SELECT COUNT(*) FROM LeaveRequests WHERE [Status] = 'Approved' AND ToDate > GETDATE())
                        AS TotalLeaveToday,
                    (SELECT COUNT(*) FROM Employees WHERE MONTH(JoiningDate) = MONTH(GETDATE()) AND YEAR(JoiningDate) = YEAR(GETDATE()))
                        AS TotalNewEmployeesThisMonth;

                SELECT
                    d.DepartmentName,
                    COUNT(EmployeeId) AS TotalEmployees
                FROM Employees e
                RIGHT JOIN Departments d
                    ON e.DepartmentId = d.DepartmentId
                GROUP BY d.DepartmentName
                ORDER BY TotalEmployees DESC;

                SELECT
                    WorkDate,
                    COUNT(*) AS TotalEmployeesPresent
                FROM EmployeeAttendance
                WHERE WorkDate > @FromDate
                    AND [Status] NOT IN ('Absent', 'Leave')
                GROUP BY WorkDate
                ORDER BY WorkDate;
            """;

        using var connection = _context.CreateConnection();

        using var multi = await connection.QueryMultipleAsync(
            new CommandDefinition(
                sql,
                new { FromDate = fromDate },
                cancellationToken: cancellationToken
            )
        );

        var dashboard = await multi.ReadFirstOrDefaultAsync<Dashboard>() ?? new Dashboard();
        dashboard.DepartmentWiseEmployees = [.. await multi.ReadAsync<DepartmentEmployeeCount>()];
        dashboard.WeeklyAttendance = [.. await multi.ReadAsync<WeeklyAttendanceCount>()];
        return dashboard;
    }
}
