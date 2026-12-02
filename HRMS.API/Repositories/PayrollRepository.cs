using System.Data;
using Dapper;
using HRMS.API.Data;
using HRMS.API.Interfaces;
using HRMS.API.ResponseDtos;

namespace HRMS.API.Repositories;

public class PayrollRepository : IPayrollRepository
{
    private readonly DapperContext _context;

    public PayrollRepository(DapperContext context)
    {
        _context = context;
    }

    public async Task<int> GeneratePayrollAsync(byte month, short year)
    {
        using var connection = _context.CreateConnection();

        var parameters = new { Month = month, Year = year };

        return await connection.QuerySingleAsync<int>(
            "GeneratePayroll",
            parameters,
            commandType: CommandType.StoredProcedure
        );
    }

    public async Task<PagedResult<PayrollDto>> GetPayrollByMonthAsync(
        byte month,
        short year,
        short? departmentId,
        string? status,
        int pageNumber,
        int pageSize
    )
    {
        const string query =
            @"
        SELECT COUNT(*)
        FROM Payroll P
        INNER JOIN Employees E
            ON P.EmployeeId = E.EmployeeId
        WHERE P.PayRollMonth = @Month
          AND P.PayRollYear = @Year
          AND (@DepartmentId IS NULL OR E.DepartmentId = @DepartmentId)
          AND (@Status IS NULL OR P.Status = @Status);

        SELECT
            P.PayRollId,
            E.EmployeeCode,
            E.EmployeeName,
            E.DepartmentId,
            P.GrossSalary,
            P.TotalDeductions,
            P.NetSalary,
            P.Status
        FROM Payroll P
        INNER JOIN Employees E
            ON P.EmployeeId = E.EmployeeId
        WHERE P.PayRollMonth = @Month
          AND P.PayRollYear = @Year
          AND (@DepartmentId IS NULL OR E.DepartmentId = @DepartmentId)
          AND (@Status IS NULL OR P.Status = @Status)
        ORDER BY E.EmployeeCode
        OFFSET @Offset ROWS
        FETCH NEXT @PageSize ROWS ONLY;";

        using var connection = _context.CreateConnection();

        using var multi = await connection.QueryMultipleAsync(
            query,
            new
            {
                Month = month,
                Year = year,
                DepartmentId = departmentId,
                Status = string.IsNullOrWhiteSpace(status) ? null : status.Trim(),
                Offset = (pageNumber - 1) * pageSize,
                PageSize = pageSize,
            }
        );

        var totalRecords = await multi.ReadSingleAsync<int>();
        var data = await multi.ReadAsync<PayrollDto>();

        return new PagedResult<PayrollDto>
        {
            Items = data,
            TotalRecords = totalRecords,
            PageNumber = pageNumber,
            PageSize = pageSize,
        };
    }

    // public async Task<IEnumerable<PayrollDto>> GetPayrollByMonthAsync(byte month, short year)
    // {
    //     const string query =
    //         @"
    //     SELECT
    //         P.PayRollId,
    //         E.EmployeeCode,
    //         E.EmployeeName,
    //         E.DepartmentId,
    //         E.DesignationId,
    //         P.GrossSalary,
    //         P.TotalDeductions,
    //         P.NetSalary,
    //         P.Status
    //     FROM Payroll P
    //     INNER JOIN Employees E
    //         ON P.EmployeeId = E.EmployeeId
    //     WHERE P.PayRollMonth = @Month
    //       AND P.PayRollYear = @Year
    //     ORDER BY E.EmployeeCode;";

    //     using var connection = _context.CreateConnection();
    //     return await connection.QueryAsync<PayrollDto>(query, new { Month = month, Year = year });
    // }

    public async Task<bool> UpdatePayrollDeductionAsync(int payRollId, decimal totalDeductions)
    {
        const string query =
            @"
        UPDATE Payroll
        SET
            TotalDeductions = @TotalDeductions,
            Status = 'processed'
        WHERE PayRollId = @PayRollId
          AND Status = 'pending'
          AND @TotalDeductions >= 0
          AND @TotalDeductions <= GrossSalary;";

        using var connection = _context.CreateConnection();

        var rowsAffected = await connection.ExecuteAsync(
            query,
            new { PayRollId = payRollId, TotalDeductions = totalDeductions }
        );

        return rowsAffected > 0;
    }

    public async Task<bool> MarkPayrollAsPaidAsync(int payRollId, DateTime paidDate)
    {
        const string query =
            @"
        UPDATE Payroll
        SET
            Status = 'paid',
            PaidDate = @PaidDate
        WHERE PayRollId = @PayRollId
          AND Status = 'processed';";

        using var connection = _context.CreateConnection();

        var rowsAffected = await connection.ExecuteAsync(
            query,
            new { PayRollId = payRollId, PaidDate = paidDate }
        );

        return rowsAffected > 0;
    }

    public async Task<bool> CancelPayrollAsync(int payRollId)
    {
        const string query =
            @"
        UPDATE Payroll
        SET Status = 'cancelled'
        WHERE PayRollId = @PayRollId
          AND Status IN ('pending', 'processed');";

        using var connection = _context.CreateConnection();

        var rowsAffected = await connection.ExecuteAsync(query, new { PayRollId = payRollId });

        return rowsAffected > 0;
    }

    public async Task<IEnumerable<PayrollDtoForAnEmployee>> GetPayrollByEmployeeAsync(
        int employeeId
    )
    {
        const string query =
            @"
        SELECT
            P.PayRollId,
            P.PayRollMonth,
            P.PayRollYear,
            P.GrossSalary,
            P.TotalDeductions,
            P.NetSalary,
            P.Status,
            P.PaidDate
        FROM Payroll P
        INNER JOIN Employees E
            ON P.EmployeeId = E.EmployeeId
        WHERE P.EmployeeId = @EmployeeId
        ORDER BY P.PayRollYear DESC, P.PayRollMonth DESC;";

        using var connection = _context.CreateConnection();

        return await connection.QueryAsync<PayrollDtoForAnEmployee>(
            query,
            new { EmployeeId = employeeId }
        );
    }

    public async Task<PayrollStatusSummary> GetPayrollStatusSummaryAsync(
        int month,
        int year,
        CancellationToken cancellationToken
    )
    {
        const string query = """
            SELECT
                COUNT(CASE WHEN Status = 'Pending' THEN 1 END) AS PendingCount,
                COUNT(CASE WHEN Status = 'Processed' THEN 1 END) AS ProcessedCount,
                COUNT(CASE WHEN Status = 'Paid' THEN 1 END) AS PaidCount,
                COUNT(CASE WHEN Status = 'Cancelled' THEN 1 END) AS CancelledCount
            FROM Payroll
            WHERE PayrollMonth = @Month
              AND PayrollYear = @Year;
            """;

        using var connection = _context.CreateConnection();

        var command = new CommandDefinition(
            query,
            new { Month = month, Year = year },
            cancellationToken: cancellationToken
        );

        return await connection.QuerySingleAsync<PayrollStatusSummary>(command);
    }

    /* -- -- */
    // public async Task<dynamic?> GetPayrollForPdfAsync(
    //     int employeeId,
    //     int month,
    //     int year,
    //     CancellationToken cancellationToken
    // )
    // {
    //     using var connection = _context.CreateConnection();

    //     const string sql = """
    //         SELECT
    //             PayRollId,
    //             GrossSalary,
    //             TotalDeductions,
    //             NetSalary,
    //             [Status]
    //         FROM Payroll
    //         WHERE PayRollMonth = @Month
    //           AND PayRollYear = @Year
    //           AND EmployeeId = @EmployeeId;
    //         """;

    //     return await connection.QueryFirstOrDefaultAsync(
    //         new CommandDefinition(
    //             sql,
    //             new
    //             {
    //                 EmployeeId = employeeId,
    //                 Month = month,
    //                 Year = year,
    //             },
    //             cancellationToken: cancellationToken
    //         )
    //     );
    // }

    // public async Task<PayrollPdfDto?> GetPayrollForPdfAsync(
    //     int employeeId,
    //     int month,
    //     int year,
    //     CancellationToken cancellationToken
    // )
    // {
    //     using var connection = _context.CreateConnection();

    //     var sql = """
    //         SELECT
    //             e.EmployeeCode,
    //             e.EmployeeName,
    //             e.JoiningDate,
    //             dp.DepartmentName,
    //             ds.DesignationName
    //         FROM Employees e
    //         INNER JOIN Designations ds
    //             ON e.DesignationId = ds.DesignationId
    //         INNER JOIN Departments dp
    //             ON dp.DepartmentId = e.DepartmentId
    //         WHERE e.EmployeeId = @EmployeeId;

    //         SELECT TOP (1)
    //             Basic,
    //             HRA,
    //             Allowances,
    //             EffectiveFrom
    //         FROM SalaryStructures
    //         WHERE EmployeeId = @EmployeeId
    //           AND EffectiveFrom <= EOMONTH(DATEFROMPARTS(@Year, @Month, 1))
    //         ORDER BY EffectiveFrom DESC;

    //         SELECT
    //             PayRollMonth,
    //             PayRollYear,
    //             GrossSalary,
    //             TotalDeductions,
    //             NetSalary,
    //             [Status],
    //             PaidDate
    //         FROM Payroll
    //         WHERE EmployeeId = @EmployeeId
    //           AND PayRollMonth = @Month
    //           AND PayRollYear = @Year;
    //         """;

    //     using var results = await connection.QueryMultipleAsync(
    //         new CommandDefinition(
    //             sql,
    //             new
    //             {
    //                 EmployeeId = employeeId,
    //                 Month = month,
    //                 Year = year,
    //             },
    //             cancellationToken: cancellationToken
    //         )
    //     );

    //     var employee = await results.ReadFirstOrDefaultAsync<EmployeePdfInfo>();
    //     var salary = await results.ReadFirstOrDefaultAsync<SalaryStructurePdfInfo>();
    //     var payroll = await results.ReadFirstOrDefaultAsync<PayrollPdfInfo>();

    //     if (employee == null || payroll == null)
    //         return null;

    //     return new PayrollPdfDto
    //     {
    //         Employee = employee,
    //         Salary = salary,
    //         Payroll = payroll,
    //     };
    // }

    public async Task<PayrollPdfDto?> GetPayrollForPdfAsync(
        int employeeId,
        int month,
        int year,
        CancellationToken cancellationToken
    )
    {
        using var connection = _context.CreateConnection();

        var sql = """
            -- 1. Employee details
            SELECT
                e.EmployeeCode,
                e.EmployeeName,
                e.JoiningDate,
                dp.DepartmentName,
                ds.DesignationName
            FROM Employees e
            INNER JOIN Designations ds
                ON e.DesignationId = ds.DesignationId
            INNER JOIN Departments dp
                ON dp.DepartmentId = e.DepartmentId
            WHERE e.EmployeeId = @EmployeeId;

            -- 2. Salary structure applicable for the payroll month
            SELECT TOP (1)
                Basic,
                HRA,
                Allowances,
                EffectiveFrom
            FROM SalaryStructures
            WHERE EmployeeId = @EmployeeId
              AND EffectiveFrom <= EOMONTH(DATEFROMPARTS(@Year, @Month, 1))
            ORDER BY EffectiveFrom DESC;

            -- 3. Payroll details for the requested month and year
            SELECT TOP (1)
                GrossSalary,
                TotalDeductions,
                NetSalary,
                [Status],
                PaidDate
            FROM Payroll
            WHERE EmployeeId = @EmployeeId
              AND PayrollMonth = @Month
              AND PayrollYear = @Year
            ORDER BY PaidDate DESC;
            """;

        using var results = await connection.QueryMultipleAsync(
            new CommandDefinition(
                sql,
                new
                {
                    EmployeeId = employeeId,
                    Month = month,
                    Year = year,
                },
                cancellationToken: cancellationToken
            )
        );

        var employee = await results.ReadFirstOrDefaultAsync<EmployeePdfInfo>();

        var salary = await results.ReadFirstOrDefaultAsync<SalaryStructurePdfInfo>();

        var payroll = await results.ReadFirstOrDefaultAsync<PayrollPdfInfo>();

        if (employee == null || payroll == null)
            return null;

        return new PayrollPdfDto
        {
            Employee = employee,
            Salary = salary,
            Payroll = payroll,
        };
    }
}
