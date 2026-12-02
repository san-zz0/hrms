using System.Data;
using Dapper;
using HRMS.API.Data;
using HRMS.API.Interfaces;
using HRMS.API.RequestDtos;
using HRMS.API.ResponseDtos;

namespace HRMS.API.Repositories;

public class LeaveRepository : ILeaveRepository
{
    private readonly DapperContext _context;

    public LeaveRepository(DapperContext context)
    {
        _context = context;
    }

    public async Task<PagedResult<LeaveResponseDto>> GetLeaveRequestsAsync(
        LeaveRequestFilter filter,
        CancellationToken cancellationToken
    )
    {
        using var connection = _context.CreateConnection();

        var parameters = new DynamicParameters();

        parameters.Add("@Status", filter.Status);
        parameters.Add("@DepartmentId", filter.DepartmentId);
        parameters.Add("@FromDate", filter.FromDate);
        parameters.Add("@ToDate", filter.ToDate);

        int pageNumber = Math.Max(1, filter.PageNumber);
        int pageSize = Math.Clamp(filter.PageSize, 1, 100);

        int offset = (pageNumber - 1) * pageSize;

        parameters.Add("@Offset", offset);
        parameters.Add("@PageSize", pageSize);

        const string sql = """
            SELECT
                lr.LeaveId,
                e.EmployeeCode,
                e.EmployeeName,
                d.DepartmentName,
                lt.LeaveTypeName,
                lr.FromDate,
                lr.ToDate,
                lr.Reason,
                lr.[Status],
                approver.EmployeeId AS ApprovedBy,
                approver.EmployeeName AS ApproverName,
                lr.Remarks
            FROM LeaveRequests lr
            JOIN Employees e
                ON lr.EmployeeId = e.EmployeeId
            JOIN LeaveTypes lt
                ON lt.LeaveTypeId = lr.LeaveTypeId
            JOIN Departments d
                ON d.DepartmentId = e.DepartmentId
            LEFT JOIN Employees approver
                ON lr.ApprovedBy = approver.EmployeeId
            WHERE
                (@Status IS NULL OR lr.[Status] = @Status)
                AND (@DepartmentId IS NULL OR d.DepartmentId = @DepartmentId)
                AND (@FromDate IS NULL OR lr.FromDate >= @FromDate)
                AND (@ToDate IS NULL OR lr.ToDate < DATEADD(DAY, 1, @ToDate))
            ORDER BY lr.LeaveId DESC
            OFFSET @Offset ROWS
            FETCH NEXT @PageSize ROWS ONLY;

            SELECT COUNT(1)
            FROM LeaveRequests lr
            JOIN Employees e
                ON lr.EmployeeId = e.EmployeeId
            JOIN Departments d
                ON d.DepartmentId = e.DepartmentId
            WHERE
                (@Status IS NULL OR lr.[Status] = @Status)
                AND (@DepartmentId IS NULL OR d.DepartmentId = @DepartmentId)
                AND (@FromDate IS NULL OR lr.FromDate >= @FromDate)
                AND (@ToDate IS NULL OR lr.ToDate < DATEADD(DAY, 1, @ToDate));
            """;

        var command = new CommandDefinition(
            commandText: sql,
            parameters: parameters,
            commandType: CommandType.Text,
            cancellationToken: cancellationToken
        );

        using var multi = await connection.QueryMultipleAsync(command);

        var items = (await multi.ReadAsync<LeaveResponseDto>()).ToList();

        var totalRecords = await multi.ReadSingleAsync<int>();

        return new PagedResult<LeaveResponseDto>
        {
            Items = items,
            TotalRecords = totalRecords,
            PageNumber = pageNumber,
            PageSize = pageSize,
        };
    }

    public async Task ApproveLeaveRequestAsync(
        int approverId,
        ApproveOrRejectLeaveRequestDto request,
        CancellationToken cancellationToken
    )
    {
        using var connection = _context.CreateConnection();

        var parameters = new DynamicParameters();

        parameters.Add("@LeaveId", request.LeaveId);
        parameters.Add("@ApprovedBy", approverId);
        parameters.Add("@Remarks", request.Remarks);

        var command = new CommandDefinition(
            commandText: "ApproveLeaveRequest",
            parameters: parameters,
            commandType: CommandType.StoredProcedure,
            cancellationToken: cancellationToken
        );

        await connection.ExecuteAsync(command);
    }

    public async Task<bool> RejectLeaveRequestAsync(
        int approverId,
        ApproveOrRejectLeaveRequestDto request,
        CancellationToken cancellationToken
    )
    {
        const string sql =
            @"
        UPDATE LeaveRequests
        SET
            Status = @Status,
            ApprovedBy = @ApprovedBy,
            ApprovedAt = GETDATE(),
            Remarks = @Remarks
        WHERE LeaveId = @LeaveId
          AND Status = @PendingStatus;";

        var parameters = new
        {
            LeaveId = request.LeaveId,
            Status = "Rejected",
            PendingStatus = "Pending",
            ApprovedBy = approverId,
            Remarks = request.Remarks,
        };

        var command = new CommandDefinition(
            commandText: sql,
            parameters: parameters,
            cancellationToken: cancellationToken
        );

        using var connection = _context.CreateConnection();

        var affectedRows = await connection.ExecuteAsync(command);

        return affectedRows > 0;
    }

    public async Task<int> ApplyLeaveAsync(LeaveRequestDto request, int employeeId)
    {
        using var connection = _context.CreateConnection();

        const string sql =
            @"
            INSERT INTO LeaveRequests
            (
                FromDate,
                ToDate,
                Reason,
                EmployeeId,
                LeaveTypeId,
                Status
            )
            OUTPUT INSERTED.LeaveId
            VALUES
            (
                @FromDate,
                @ToDate,
                @Reason,
                @EmployeeId,
                @LeaveTypeId,
                'Pending'
            );";

        var parameters = new
        {
            request.FromDate,
            request.ToDate,
            request.Reason,
            EmployeeId = employeeId,
            request.LeaveTypeId,
        };

        return await connection.ExecuteScalarAsync<int>(sql, parameters);
    }

    public async Task<int> GetTotalPendingLeaveRequestsAsync(CancellationToken cancellationToken)
    {
        const string query =
            @"
        SELECT COUNT(LeaveId)
        FROM LeaveRequests
        WHERE [Status] = 'Pending';";

        using var connection = _context.CreateConnection();

        var command = new CommandDefinition(query, cancellationToken: cancellationToken);

        return await connection.ExecuteScalarAsync<int>(command);
    }

    public async Task<PagedResult<LeaveResponseDtoForAnEmployee>> GetLeaveRequestsAsync(
        LeaveRequestFilterForAnEmployee filter,
        int employeeId
    )
    {
        using var connection = _context.CreateConnection();

        var parameters = new DynamicParameters();

        parameters.Add("@EmployeeId", employeeId);
        parameters.Add("@Status", filter.Status);
        parameters.Add("@LeaveTypeId", filter.LeaveTypeId);
        parameters.Add("@FromDate", filter.FromDate);
        parameters.Add("@ToDate", filter.ToDate);

        filter.PageNumber = Math.Max(1, filter.PageNumber);
        filter.PageSize = Math.Clamp(filter.PageSize, 1, 100);

        var offset = (filter.PageNumber - 1) * filter.PageSize;

        parameters.Add("@Offset", offset);
        parameters.Add("@PageSize", filter.PageSize);

        var sql =
            @"
        SELECT
            lr.LeaveId,
            lt.LeaveTypeName,
            lr.FromDate,
            lr.ToDate,
            lr.Reason,
            lr.[Status],
            approver.EmployeeName AS ApprovedBy,
            lr.Remarks
        FROM LeaveRequests lr
        JOIN LeaveTypes lt
            ON lt.LeaveTypeId = lr.LeaveTypeId
        LEFT JOIN Employees approver
            ON lr.ApprovedBy = approver.EmployeeId
        WHERE lr.EmployeeId = @EmployeeId
            AND (@Status IS NULL OR lr.[Status] = @Status)
            AND (@LeaveTypeId IS NULL OR lr.LeaveTypeId = @LeaveTypeId)
            AND (@FromDate IS NULL OR lr.FromDate >= @FromDate)
            AND (@ToDate IS NULL OR lr.FromDate < DATEADD(DAY, 1, @ToDate))
        ORDER BY lr.LeaveId DESC
        OFFSET @Offset ROWS
        FETCH NEXT @PageSize ROWS ONLY;

        SELECT COUNT(1)
        FROM LeaveRequests lr
        WHERE lr.EmployeeId = @EmployeeId
            AND (@Status IS NULL OR lr.[Status] = @Status)
            AND (@LeaveTypeId IS NULL OR lr.LeaveTypeId = @LeaveTypeId)
            AND (@FromDate IS NULL OR lr.FromDate >= @FromDate)
            AND (@ToDate IS NULL OR lr.FromDate < DATEADD(DAY, 1, @ToDate));
    ";

        using var multi = await connection.QueryMultipleAsync(sql, parameters);

        var items = (await multi.ReadAsync<LeaveResponseDtoForAnEmployee>()).ToList();

        var totalRecords = await multi.ReadSingleAsync<int>();

        return new PagedResult<LeaveResponseDtoForAnEmployee>
        {
            Items = items,
            TotalRecords = totalRecords,
            PageNumber = filter.PageNumber,
            PageSize = filter.PageSize,
        };
    }

    public async Task<IEnumerable<EmployeeLeaveBalanceDto>> GetEmployeeLeaveBalancesAsync(
        int employeeId,
        short? year = null
    )
    {
        using var connection = _context.CreateConnection();

        var sql =
            @"
        SELECT
            LT.LeaveTypeId,
            LT.LeaveTypeName,
            LT.AnnualAllowance,
            ISNULL(LB.OpeningBalance, LT.AnnualAllowance) AS OpeningBalance,
            ISNULL(LB.UsedDays, 0) AS UsedDays,
            ISNULL(LB.AvailableDays, LT.AnnualAllowance) AS AvailableDays
        FROM LeaveTypes LT
        LEFT JOIN LeaveBalances LB
            ON LB.LeaveTypeId = LT.LeaveTypeId
            AND LB.EmployeeId = @EmployeeId
            AND LB.[Year] = @Year
        ORDER BY LT.LeaveTypeName;
    ";

        var parameters = new { EmployeeId = employeeId, Year = year ?? (short)DateTime.Today.Year };

        return await connection.QueryAsync<EmployeeLeaveBalanceDto>(sql, parameters);
    }

    public async Task<bool> DeleteLeaveRequestAsync(int leaveId, int employeeId)
    {
        using var connection = _context.CreateConnection();

        var sql =
            @"
        DELETE FROM LeaveRequests
        WHERE LeaveId = @LeaveId
          AND EmployeeId = @EmployeeId
          AND [Status] = 'Pending';
    ";

        var rowsAffected = await connection.ExecuteAsync(
            sql,
            new { LeaveId = leaveId, EmployeeId = employeeId }
        );

        return rowsAffected > 0;
    }

    public async Task<IEnumerable<LeaveType>> GetLeaveTypesAsync()
    {
        using var connection = _context.CreateConnection();

        const string sql =
            @"
        SELECT 
            LeaveTypeId,
            LeaveTypeName
        FROM LeaveTypes
        ORDER BY LeaveTypeName";

        return await connection.QueryAsync<LeaveType>(sql);
    }
}
