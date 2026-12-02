using Dapper;
using HRMS.API.Data;
using HRMS.API.Interfaces;
using HRMS.API.RequestDtos;
using HRMS.API.ResponseDtos;

namespace HRMS.API.Repositories;

public class EmployeeAttendanceRepository : IEmployeeAttendanceRepository
{
    private readonly DapperContext _context;

    public EmployeeAttendanceRepository(DapperContext context)
    {
        _context = context;
    }

    public async Task<IEnumerable<AttendanceFiltered>> GetAttendanceAsync(
        AttendanceFilter attendanceFilter,
        CancellationToken cancellationToken = default
    )
    {
        const string sql = """
            ;WITH AttendanceData AS
            (
                SELECT
                    e.EmployeeId,
                    e.EmployeeCode,
                    e.EmployeeName,
                    e.DepartmentId,
                    d.DepartmentName,
                    ea.CheckIn,
                    ea.CheckOut,
                    ea.WorkingMinutes,

                    CASE
                        WHEN EXISTS
                        (
                            SELECT 1
                            FROM LeaveRequests lr
                            WHERE lr.EmployeeId = e.EmployeeId
                              AND lr.[Status] = 'Approved'
                              AND @WorkDate BETWEEN lr.FromDate AND lr.ToDate
                        ) THEN 'LEAVE'

                        WHEN ea.AttendanceId IS NULL THEN 'ABSENT'

                        WHEN ea.[Status] = 'HalfDay' THEN 'HALFDAY'

                        WHEN CAST(ea.CheckIn AS TIME) > '09:30:00'
                            THEN 'LATE'

                        ELSE 'PRESENT'
                    END AS EmployeeStatus

                FROM Employees e

                INNER JOIN Departments d
                    ON d.DepartmentId = e.DepartmentId

                LEFT JOIN EmployeeAttendance ea
                    ON ea.EmployeeId = e.EmployeeId
                    AND ea.WorkDate = @WorkDate

                WHERE
                    e.IsActive = 1
                    AND e.JoiningDate <= @WorkDate
            )

            SELECT
                EmployeeId,
                EmployeeCode,
                EmployeeName,
                DepartmentName,
                CheckIn,
                CheckOut,
                WorkingMinutes,
                EmployeeStatus

            FROM AttendanceData

            WHERE
                EmployeeStatus = COALESCE(@Status, EmployeeStatus)

                AND (
                    @DepartmentId IS NULL
                    OR DepartmentId = @DepartmentId
                )

                AND (
                    @Status IS NOT NULL
                    OR EmployeeStatus IN ('PRESENT', 'LATE', 'HALFDAY')
                )

            ORDER BY CheckIn DESC, EmployeeId DESC

            OFFSET (@PageNumber - 1) * @PageSize ROWS
            FETCH NEXT @PageSize ROWS ONLY;
            """;

        var parameters = new
        {
            attendanceFilter.WorkDate,
            attendanceFilter.Status,
            attendanceFilter.DepartmentId,
            PageNumber = Math.Max(1, attendanceFilter.PageNumber),
            PageSize = Math.Clamp(attendanceFilter.PageSize, 1, 100),
        };

        using var connection = _context.CreateConnection();

        return await connection.QueryAsync<AttendanceFiltered>(
            new CommandDefinition(sql, parameters, cancellationToken: cancellationToken)
        );
    }

    public async Task<IEnumerable<DepartmentAttendanceSummary>> GetDepartmentAttendanceSummaryAsync(
        CancellationToken cancellationToken = default
    )
    {
        const string sql = """
                SELECT
                    d.departmentId,
                    d.DepartmentName,
                    COUNT(ea.EmployeeId) AS TotalEmployeesPresent,
                    COUNT(CASE
                        WHEN e.IsActive = 1 THEN e.EmployeeId
                    END) AS TotalActiveEmployees
                FROM Departments d
                LEFT JOIN Employees e
                    ON d.DepartmentId = e.DepartmentId
                LEFT JOIN EmployeeAttendance ea
                    ON e.EmployeeId = ea.EmployeeId
                    AND ea.WorkDate = CAST(GETDATE() AS DATE)
                    AND ea.[Status] IN ('Present', 'HalfDay')
                GROUP BY
                    d.DepartmentName, d.departmentId
            """;

        using var connection = _context.CreateConnection();
        return await connection.QueryAsync<DepartmentAttendanceSummary>(
            new CommandDefinition(sql, cancellationToken: cancellationToken)
        );
    }

    public async Task<IEnumerable<EmployeeAttendanceDto>> GetEmployeeAttendanceAsync(
        int employeeId,
        int pageNumber,
        int pageSize,
        CancellationToken cancellationToken
    )
    {
        const string sql =
            @"
        SELECT
            t.WorkDate,
            ea.CheckIn,
            ea.CheckOut,
            ea.WorkingMinutes,
            CASE
                WHEN lr.EmployeeId IS NOT NULL THEN 'Leave'
                WHEN ea.EmployeeId IS NOT NULL THEN ea.[Status]
                ELSE 'Absent'
            END AS [Status]
        FROM
        (
            SELECT
                DATEADD(
                    DAY,
                    -((@PageNumber - 1) * @PageSize + n),
                    CAST(GETDATE() AS DATE)
                ) AS WorkDate
            FROM (VALUES
                (0),(1),(2),(3),(4),
                (5),(6),(7),(8),(9)
            ) AS Numbers(n)
        ) t
        LEFT JOIN EmployeeAttendance ea
            ON t.WorkDate = ea.WorkDate
            AND ea.EmployeeId = @EmployeeId
        LEFT JOIN LeaveRequests lr
            ON t.WorkDate BETWEEN lr.FromDate AND lr.ToDate
            AND lr.EmployeeId = @EmployeeId
            AND lr.[Status] = 'Approved'
        ORDER BY t.WorkDate DESC;";

        var command = new CommandDefinition(
            sql,
            new
            {
                EmployeeId = employeeId,
                PageNumber = pageNumber,
                PageSize = pageSize,
            },
            cancellationToken: cancellationToken
        );
        using var connection = _context.CreateConnection();
        return await connection.QueryAsync<EmployeeAttendanceDto>(command);
    }

    public async Task<bool> CheckInAsync(int employeeId)
    {
        using var connection = _context.CreateConnection();

        var query =
            @"
        IF NOT EXISTS (
            SELECT 1
            FROM EmployeeAttendance
            WHERE EmployeeId = @EmployeeId
              AND WorkDate = CAST(GETDATE() AS DATE)
        )
        BEGIN
            INSERT INTO EmployeeAttendance
            (
                WorkDate,
                CheckIn,
                Status,
                EmployeeId
            )
            VALUES
            (
                CAST(GETDATE() AS DATE),
                CAST(GETDATE() AS TIME),
                'Present',
                @EmployeeId
            );

            SELECT 1;
        END
        ELSE
        BEGIN
            SELECT 0;
        END";

        var result = await connection.ExecuteScalarAsync<int>(
            query,
            new { EmployeeId = employeeId }
        );

        return result == 1;
    }

    public async Task<bool> CheckOutAsync(int employeeId)
    {
        using var connection = _context.CreateConnection();

        var query =
            @"
        UPDATE EmployeeAttendance
        SET CheckOut = CAST(GETDATE() AS TIME)
        WHERE EmployeeId = @EmployeeId
          AND WorkDate = CAST(GETDATE() AS DATE)
          AND CheckIn IS NOT NULL
          AND CheckOut IS NULL";

        var result = await connection.ExecuteAsync(query, new { EmployeeId = employeeId });

        return result > 0;
    }
}
