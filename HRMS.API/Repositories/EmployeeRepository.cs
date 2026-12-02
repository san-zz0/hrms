using System.Data;
using Dapper;
using HRMS.API.Data;
using HRMS.API.Interfaces;
using HRMS.API.RequestDtos;
using HRMS.API.ResponseDtos;

namespace HRMS.API.Repositories;

public class EmployeeRepository : IEmployeeRepository
{
    private readonly DapperContext _context;

    public EmployeeRepository(DapperContext context)
    {
        _context = context;
    }

    // GET ALL
    // public async Task<IEnumerable<Employee>> GetAllAsync(CancellationToken cancellationToken)
    // {
    //     const string sql = """
    //             SELECT
    //                 EmployeeId,
    //                 EmployeeCode,
    //                 EmployeeName,
    //                 Email,
    //                 Phone,
    //                 JoiningDate,
    //                 IsActive,
    //                 DesignationId
    //             FROM Employees
    //             ORDER BY EmployeeId DESC;
    //         """;

    //     using var connection = _context.CreateConnection();

    //     return await connection.QueryAsync<Employee>(
    //         new CommandDefinition(sql, cancellationToken: cancellationToken)
    //     );
    // }

    // GET BY ID
    // public async Task<Employee?> GetByIdAsync(int id, CancellationToken cancellationToken)
    // {
    //     // Department id here
    //     const string sql = """
    //             SELECT
    //                 EmployeeId,
    //                 EmployeeCode,
    //                 EmployeeName,
    //                 Email,
    //                 Phone,
    //                 JoiningDate,
    //                 IsActive,
    //                 DesignationId
    //             FROM Employees
    //             WHERE EmployeeId = @EmployeeId;
    //         """;

    //     using var connection = _context.CreateConnection();

    //     return await connection.QueryFirstOrDefaultAsync<Employee>(
    //         new CommandDefinition(
    //             sql,
    //             new { EmployeeId = id },
    //             cancellationToken: cancellationToken
    //         )
    //     );
    // }

    // CREATE
    // public async Task<int> CreateAsync(Employee employee, CancellationToken cancellationToken)
    // {
    //     // Find the department id: SELECT DepartmentId FROM Designations WHERE DesignationId = @DesignationId
    //     const string sql = """
    //             INSERT INTO Employees
    //             (
    //                 EmployeeName,
    //                 Email,
    //                 Phone,
    //                 JoiningDate,
    //                 IsActive,
    //                 DesignationId,
    //                 DepartmentId
    //             )
    //             VALUES
    //             (
    //                 @EmployeeName,
    //                 @Email,
    //                 @Phone,
    //                 @JoiningDate,
    //                 @IsActive,
    //                 @DesignationId,
    //                 (
    //                     SELECT DepartmentId FROM Designations WHERE DesignationId = @DesignationId
    //                 )
    //             );

    //             SELECT CAST(SCOPE_IDENTITY() AS INT);
    //         """;

    //     using var connection = _context.CreateConnection();

    //     return await connection.ExecuteScalarAsync<int>(
    //         new CommandDefinition(sql, employee, cancellationToken: cancellationToken)
    //     );
    // }

    public async Task<int> CreateAsync(
        EmployeeDto dto,
        // SalaryStructure salaryStructure,
        CancellationToken cancellationToken
    )
    {
        using var connection = _context.CreateConnection();

        var parameters = new
        {
            dto.EmployeeName,
            dto.Email,
            dto.Phone,
            dto.JoiningDate,
            dto.IsActive,
            dto.DesignationId,

            dto.Basic,
            dto.HRA,
            dto.Allowances,
            dto.EffectiveFrom,
        };

        return await connection.ExecuteScalarAsync<int>(
            new CommandDefinition(
                "CreateEmployee",
                parameters,
                commandType: CommandType.StoredProcedure,
                cancellationToken: cancellationToken
            )
        );
    }

    // UPDATE
    public async Task<bool> UpdateAsync(
        int id,
        EmployeeDto dto,
        CancellationToken cancellationToken
    )
    {
        const string sql = """
                UPDATE Employees
                SET
                    EmployeeName = @EmployeeName,
                    Email = @Email,
                    Phone = @Phone,
                    JoiningDate = @JoiningDate,
                    IsActive = @IsActive,
                    DesignationId = @DesignationId,
                    DepartmentId = (SELECT DepartmentId FROM Designations WHERE DesignationId = @DesignationId)
                WHERE EmployeeId = @EmployeeId;
            """;

        using var connection = _context.CreateConnection();

        var rows = await connection.ExecuteAsync(
            new CommandDefinition(
                sql,
                new
                {
                    EmployeeId = id,
                    EmployeeName = dto.EmployeeName,
                    Email = dto.Email,
                    Phone = dto.Phone,
                    JoiningDate = dto.JoiningDate,
                    IsActive = dto.IsActive,
                    DesignationId = dto.DesignationId,
                },
                cancellationToken: cancellationToken
            )
        );

        return rows > 0;
    }

    // DELETE
    public async Task<bool> DeleteAsync(int id, CancellationToken cancellationToken)
    {
        const string sql = """
                DELETE FROM Employees
                WHERE EmployeeId = @EmployeeId;
            """;

        using var connection = _context.CreateConnection();

        var rows = await connection.ExecuteAsync(
            new CommandDefinition(
                sql,
                new { EmployeeId = id },
                cancellationToken: cancellationToken
            )
        );

        return rows > 0;
    }

    // GET BY FILTERING
    // public async Task<EmployeesFiltered> GetEmployeesAsync(
    //     EmployeeFilter filter,
    //     CancellationToken cancellationToken
    // )
    // {
    //     using var connection = _context.CreateConnection();

    //     string sortBy = filter.SortBy switch
    //     {
    //         "EmployeeName" => "EmployeeName",
    //         "JoiningDate" => "JoiningDate",
    //         "EmployeeCode" => "EmployeeCode",
    //         _ => "EmployeeId",
    //     };

    //     var sql =
    //         """
    //             SELECT
    //                 EmployeeId,
    //                 EmployeeCode,
    //                 EmployeeName,
    //                 Email,
    //                 Phone,
    //                 JoiningDate,
    //                 IsActive,
    //                 DesignationId,
    //                 DepartmentId
    //             FROM Employees
    //             WHERE
    //                 (@DepartmentId IS NULL OR DepartmentId = @DepartmentId)
    //                 AND (@DesignationId IS NULL OR DesignationId = @DesignationId)
    //                 AND (@IsActive IS NULL OR IsActive = @IsActive)
    //                 AND (@JoiningDate IS NULL OR JoiningDate >= @JoiningDate)
    //                 AND (
    //                     @Search IS NULL
    //                     OR EmployeeName LIKE '%' + @Search + '%'
    //                     OR EmployeeCode LIKE @Search + '%'
    //                     OR Email LIKE '%' + @Search + '%'
    //                     OR Phone LIKE '%' + @Search + '%'
    //                 )
    //             ORDER BY
    //             """
    //         + " "
    //         + sortBy
    //         + " "
    //         + (
    //             filter.SortDirection.Equals("ASC", StringComparison.CurrentCultureIgnoreCase)
    //                 ? "ASC"
    //                 : "DESC"
    //         )
    //         + """
    //                 OFFSET @Offset ROWS
    //                 FETCH NEXT @PageSize ROWS ONLY;

    //                 SELECT COUNT(*)
    //                 FROM Employees
    //                 WHERE
    //                     (@DepartmentId IS NULL OR DepartmentId = @DepartmentId)
    //                     AND (@DesignationId IS NULL OR DesignationId = @DesignationId)
    //                     AND (@IsActive IS NULL OR IsActive = @IsActive)
    //                     AND (@JoiningDate IS NULL OR JoiningDate >= @JoiningDate)
    //                     AND (
    //                         @Search IS NULL
    //                         OR EmployeeName LIKE '%' + @Search + '%'
    //                         OR EmployeeCode LIKE '%' + @Search + '%'
    //                         OR Email LIKE '%' + @Search + '%'
    //                         OR Phone LIKE '%' + @Search + '%'
    //                     );
    //             """;

    //     var parameters = new
    //     {
    //         filter.DepartmentId,
    //         filter.DesignationId,
    //         filter.IsActive,
    //         filter.JoiningDate,
    //         Search = string.IsNullOrWhiteSpace(filter.Search) ? null : filter.Search.Trim(),
    //         Offset = (filter.PageNumber - 1) * filter.PageSize,
    //         filter.PageSize,
    //     };

    //     using var multi = await connection.QueryMultipleAsync(
    //         new CommandDefinition(sql, parameters, cancellationToken: cancellationToken)
    //     );

    //     var employees = await multi.ReadAsync<Employee>();
    //     var totalCount = await multi.ReadSingleAsync<int>();

    //     return new EmployeesFiltered { Employees = employees, TotalCount = totalCount };
    // }

    public async Task<EmployeesFiltered> GetEmployeesAsync(
        EmployeeFilter filter,
        CancellationToken cancellationToken
    )
    {
        using var connection = _context.CreateConnection();

        string sortBy = filter.SortBy switch
        {
            "EmployeeName" => "e.EmployeeName",
            "JoiningDate" => "e.JoiningDate",
            "EmployeeCode" => "e.EmployeeCode",
            "GrossSalary" => "GrossSalary",
            _ => "e.EmployeeId",
        };

        string sortDirection = filter.SortDirection.Equals(
            "ASC",
            StringComparison.OrdinalIgnoreCase
        )
            ? "ASC"
            : "DESC";

        var sql =
            """
                SELECT
                    e.EmployeeId,
                    e.EmployeeCode,
                    e.EmployeeName,
                    e.Email,
                    e.Phone,
                    e.JoiningDate,
                    e.IsActive,
                    e.DesignationId,
                    s.GrossSalary

                FROM Employees e

                OUTER APPLY
                (
                    SELECT TOP 1
                        (Basic + HRA + Allowances) AS GrossSalary
                    FROM SalaryStructures
                    WHERE EmployeeId = e.EmployeeId
                    ORDER BY EffectiveFrom DESC, SalaryStructureId DESC
                ) s

                WHERE
                    (@DepartmentId IS NULL OR e.DepartmentId = @DepartmentId)
                    AND (@DesignationId IS NULL OR e.DesignationId = @DesignationId)
                    AND (@IsActive IS NULL OR e.IsActive = @IsActive)
                    AND (@JoiningDate IS NULL OR e.JoiningDate >= @JoiningDate)
                    AND
                    (
                        @Search IS NULL
                        OR e.EmployeeName LIKE '%' + @Search + '%'
                        OR e.EmployeeCode LIKE @Search + '%'
                        OR e.Email LIKE '%' + @Search + '%'
                        OR e.Phone LIKE '%' + @Search + '%'
                    )

                ORDER BY
                """
            + " "
            + sortBy
            + " "
            + sortDirection
            + """

                OFFSET @Offset ROWS
                FETCH NEXT @PageSize ROWS ONLY;

                SELECT COUNT(*)
                FROM Employees e
                WHERE
                    (@DepartmentId IS NULL OR e.DepartmentId = @DepartmentId)
                    AND (@DesignationId IS NULL OR e.DesignationId = @DesignationId)
                    AND (@IsActive IS NULL OR e.IsActive = @IsActive)
                    AND (@JoiningDate IS NULL OR e.JoiningDate >= @JoiningDate)
                    AND
                    (
                        @Search IS NULL
                        OR e.EmployeeName LIKE '%' + @Search + '%'
                        OR e.EmployeeCode LIKE @Search + '%'
                        OR e.Email LIKE '%' + @Search + '%'
                        OR e.Phone LIKE '%' + @Search + '%'
                    );
                """;

        var parameters = new
        {
            filter.DepartmentId,
            filter.DesignationId,
            filter.IsActive,
            filter.JoiningDate,
            Search = string.IsNullOrWhiteSpace(filter.Search) ? null : filter.Search.Trim(),
            Offset = (filter.PageNumber - 1) * filter.PageSize,
            filter.PageSize,
        };

        using var multi = await connection.QueryMultipleAsync(
            new CommandDefinition(sql, parameters, cancellationToken: cancellationToken)
        );

        var employees = await multi.ReadAsync<ExtendedEmployee>();

        var totalCount = await multi.ReadSingleAsync<int>();

        return new EmployeesFiltered { Employees = employees, TotalCount = totalCount };
    }

    public async Task<int?> GetEmployeeIdByEmailAsync(
        string email,
        CancellationToken cancellationToken = default
    )
    {
        const string sql = """
            SELECT EmployeeId
            FROM Employees
            WHERE Email = @Email;
            """;

        using var connection = _context.CreateConnection();

        var command = new CommandDefinition(
            sql,
            new { Email = email },
            cancellationToken: cancellationToken
        );

        return await connection.QuerySingleOrDefaultAsync<int?>(command);
    }

    public async Task<int> UpdateSalaryStructureAsync(
        int id,
        SalaryStructureDto dto,
        CancellationToken cancellationToken
    )
    {
        const string sql =
            @"
            UPDATE SalaryStructures
            SET
                EmployeeId = @EmployeeId,
                [Basic] = @Basic,
                HRA = @HRA,
                Allowances = @Allowances,
                EffectiveFrom = @EffectiveFrom
            WHERE SalaryStructureId = @SalaryStructureId;";

        using var connection = _context.CreateConnection();

        var command = new CommandDefinition(
            sql,
            new
            {
                SalaryStructureId = id,
                EmployeeId = dto.EmployeeId,
                Basic = dto.Basic,
                HRA = dto.HRA,
                Allowances = dto.Allowances,
                EffectiveFrom = dto.EffectiveFrom,
            },
            commandType: CommandType.Text,
            cancellationToken: cancellationToken
        );

        return await connection.ExecuteAsync(command);
    }

    public async Task<int> InsertSalaryStructureAsync(
        SalaryStructureDto dto,
        CancellationToken cancellationToken
    )
    {
        const string sql =
            @"
        INSERT INTO SalaryStructures
        (
            EmployeeId,
            [Basic],
            HRA,
            Allowances,
            EffectiveFrom
        )
        VALUES
        (
            @EmployeeId,
            @Basic,
            @HRA,
            @Allowances,
            @EffectiveFrom
        );

        SELECT CAST(SCOPE_IDENTITY() AS INT);";

        using var connection = _context.CreateConnection();

        var command = new CommandDefinition(
            sql,
            dto,
            commandType: CommandType.Text,
            cancellationToken: cancellationToken
        );

        return await connection.ExecuteScalarAsync<int>(command);
    }

    public async Task<bool> DeleteSalaryStructureAsync(
        int salaryStructureId,
        CancellationToken cancellationToken
    )
    {
        const string sql =
            @"
        DELETE FROM SalaryStructures
        WHERE SalaryStructureId = @SalaryStructureId

        AND EXISTS
        (
            SELECT 1
            FROM SalaryStructures S
            WHERE S.SalaryStructureId = @SalaryStructureId

            -- Employee must have more than one salary record
            AND
            (
                SELECT COUNT(*)
                FROM SalaryStructures
                WHERE EmployeeId = S.EmployeeId
            ) > 1

            -- Only latest salary record can be deleted
            AND S.EffectiveFrom =
            (
                SELECT MAX(EffectiveFrom)
                FROM SalaryStructures
                WHERE EmployeeId = S.EmployeeId
            )
        );";

        using var connection = _context.CreateConnection();

        var command = new CommandDefinition(
            sql,
            new { SalaryStructureId = salaryStructureId },
            cancellationToken: cancellationToken
        );

        var affectedRows = await connection.ExecuteAsync(command);

        return affectedRows > 0;
    }

    public async Task<
        IEnumerable<SalaryStructureResponseForAnEmp>
    > GetSalaryStructuresByEmployeeIdAsync(int employeeId, CancellationToken cancellationToken)
    {
        const string sql =
            @"
        SELECT
            SalaryStructureId,
            Basic,
            HRA,
            Allowances,
            EffectiveFrom
        FROM SalaryStructures
        WHERE EmployeeId = @EmployeeId
        ORDER BY EffectiveFrom DESC;";

        using var connection = _context.CreateConnection();

        var command = new CommandDefinition(
            sql,
            new { EmployeeId = employeeId },
            cancellationToken: cancellationToken
        );

        return await connection.QueryAsync<SalaryStructureResponseForAnEmp>(command);
    }

    public async Task<EmployeeWithRole?> GetEmployeeDetailsAsync(
        int employeeId,
        CancellationToken cancellationToken
    )
    {
        const string sql = """
            SELECT
                e.EmployeeCode,
                e.EmployeeName,
                dep.DepartmentName,
                des.DesignationName,
                e.Email,
                e.Phone,
                e.JoiningDate,
                e.IsActive
            FROM Employees e
            JOIN Designations des
                ON e.DesignationId = des.DesignationId
            JOIN Departments dep
                ON dep.DepartmentId = des.DepartmentId
            WHERE e.EmployeeId = @EmployeeId;

            SELECT r.RoleName
            FROM Users u
            JOIN UserRoles ur
                ON u.UserId = ur.UserId
            JOIN Roles r
                ON r.RoleId = ur.RoleId
            WHERE u.EmployeeId = @EmployeeId;
            """;

        using var connection = _context.CreateConnection();

        var command = new CommandDefinition(
            sql,
            new { EmployeeId = employeeId },
            cancellationToken: cancellationToken
        );

        using var multi = await connection.QueryMultipleAsync(command);

        var employee = await multi.ReadSingleOrDefaultAsync<EmployeeWithRole>();

        if (employee is null)
            return null;

        employee.Roles = (await multi.ReadAsync<string>()).ToList();

        return employee;
    }

    public async Task<IEnumerable<SalaryStructureResponse>> GetSalaryStructuresAsync(
        int? departmentId,
        int? designationId,
        int pageNumber,
        int pageSize
    )
    {
        using var connection = _context.CreateConnection();

        const string sql =
            @"
        WITH LatestSalary AS
        (
            SELECT
                ss.SalaryStructureId,
                ss.EmployeeId,
                ss.Basic,
                ss.HRA,
                ss.Allowances,
                ss.EffectiveFrom,
                ROW_NUMBER() OVER (
                    PARTITION BY ss.EmployeeId
                    ORDER BY ss.EffectiveFrom DESC, ss.SalaryStructureId DESC
                ) AS RowNum
            FROM SalaryStructures ss
        ),
        EmployeeSalary AS
        (
            SELECT
                ls.SalaryStructureId,
                e.EmployeeId,
                e.EmployeeCode,
                e.EmployeeName,
                e.DesignationId,
                e.DepartmentId,
                ls.Basic,
                ls.HRA,
                ls.Allowances,
                ls.EffectiveFrom
            FROM LatestSalary ls
            INNER JOIN Employees e
                ON ls.EmployeeId = e.EmployeeId
            WHERE
                ls.RowNum = 1
                AND (@DepartmentId IS NULL OR e.DepartmentId = @DepartmentId)
                AND (@DesignationId IS NULL OR e.DesignationId = @DesignationId)
        )
        SELECT
            *,
            COUNT(*) OVER() AS TotalRecords
        FROM EmployeeSalary
        ORDER BY EffectiveFrom DESC, EmployeeId DESC
        OFFSET (@PageNumber - 1) * @PageSize ROWS
        FETCH NEXT @PageSize ROWS ONLY;";

        return await connection.QueryAsync<SalaryStructureResponse>(
            sql,
            new
            {
                DepartmentId = departmentId,
                DesignationId = designationId,
                PageNumber = pageNumber,
                PageSize = pageSize,
            }
        );
    }

    // public async Task<IEnumerable<SalaryStructureResponse>> GetSalaryStructuresAsync()
    // {
    //     using var connection = _context.CreateConnection();

    //     const string sql =
    //         @"
    //     WITH LatestSalary AS
    //     (
    //         SELECT
    //             ss.SalaryStructureId,
    //             ss.EmployeeId,
    //             ss.Basic,
    //             ss.HRA,
    //             ss.Allowances,
    //             ss.EffectiveFrom,
    //             ROW_NUMBER() OVER (
    //                 PARTITION BY ss.EmployeeId
    //                 ORDER BY ss.EffectiveFrom DESC, ss.SalaryStructureId DESC
    //             ) AS RowNum
    //         FROM SalaryStructures ss
    //     )
    //     SELECT
    //         ls.SalaryStructureId,
    //         e.EmployeeCode,
    //         e.EmployeeName,
    //         e.DesignationId,
    //         e.DepartmentId,
    //         ls.Basic,
    //         ls.HRA,
    //         ls.Allowances,
    //         ls.EffectiveFrom
    //     FROM LatestSalary ls
    //     INNER JOIN Employees e
    //         ON ls.EmployeeId = e.EmployeeId
    //     WHERE ls.RowNum = 1
    //     ORDER BY ls.EffectiveFrom DESC;";

    //     return await connection.QueryAsync<SalaryStructureResponse>(sql);
    // }

    public async Task<IEnumerable<SalaryStructureForAnEmployee>> GetSalaryStructuresByEmployeeCode(
        string employeeCode
    )
    {
        const string sql =
            @"
        SELECT
            ss.SalaryStructureId,
            ss.Basic,
            ss.HRA,
            ss.Allowances,
            ss.EffectiveFrom
        FROM SalaryStructures ss
        INNER JOIN Employees e
            ON e.EmployeeId = ss.EmployeeId
        WHERE e.EmployeeCode = @EmployeeCode
        ORDER BY ss.EffectiveFrom DESC;";

        using var connection = _context.CreateConnection();

        return await connection.QueryAsync<SalaryStructureForAnEmployee>(
            sql,
            new { EmployeeCode = employeeCode }
        );
    }
}
