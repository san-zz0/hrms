using Dapper;
using HRMS.API.Data;
using HRMS.API.Interfaces;
using HRMS.API.RequestDtos;
using HRMS.API.ResponseDtos;

namespace HRMS.API.Repositories;

public class DepartmentRepository : IDepartmentRepository
{
    private readonly DapperContext _context;

    public DepartmentRepository(DapperContext context)
    {
        _context = context;
    }

    public async Task<IEnumerable<Departments>> GetAllAsync(CancellationToken cancellationToken)
    {
        const string sql = """
                SELECT
                    DepartmentId,
                    DepartmentName
                FROM Departments
                ORDER BY DepartmentName
            """;

        using var connection = _context.CreateConnection();
        return await connection.QueryAsync<Departments>(
            new CommandDefinition(sql, cancellationToken: cancellationToken)
        );
    }

    // GET BY ID
    // public async Task<Department?> GetByIdAsync(short id, CancellationToken cancellationToken)
    // {
    //     const string sql = """
    //             SELECT
    //                 DepartmentId,
    //                 DepartmentName,
    //                 DepartmentHeadId,
    //                 IsActive
    //             FROM Departments
    //             WHERE DepartmentId = @DepartmentId;
    //         """;

    //     using var connection = _context.CreateConnection();
    //     return await connection.QueryFirstOrDefaultAsync<Department>(
    //         new CommandDefinition(
    //             sql,
    //             new { DepartmentId = id },
    //             cancellationToken: cancellationToken
    //         )
    //     );
    // }

    // CREATE
    public async Task<short> CreateAsync(
        DepartmentDto department,
        CancellationToken cancellationToken
    )
    {
        const string sql = """
                INSERT INTO Departments
                (
                    DepartmentName,
                    DepartmentHeadId,
                    IsActive
                )
                VALUES
                (
                    @DepartmentName,
                    (SELECT EmployeeId FROM Employees WHERE EmployeeCode = @EmployeeCode),
                    @IsActive
                );

                SELECT CAST(SCOPE_IDENTITY() AS SMALLINT);
            """;

        using var connection = _context.CreateConnection();
        return await connection.ExecuteScalarAsync<short>(
            new CommandDefinition(
                sql,
                new
                {
                    department.DepartmentName,
                    department.IsActive,
                    department.EmployeeCode,
                },
                cancellationToken: cancellationToken
            )
        );
    }

    // UPDATE
    public async Task<bool> UpdateAsync(
        short id,
        DepartmentDto dto,
        CancellationToken cancellationToken
    )
    {
        const string sql = """
            UPDATE Departments
            SET
                DepartmentName = @DepartmentName,
                DepartmentHeadId = (SELECT EmployeeId FROM Employees WHERE EmployeeCode = @EmployeeCode),
                IsActive = @IsActive
            WHERE DepartmentId = @DepartmentId;
            """;

        using var connection = _context.CreateConnection();
        var rows = await connection.ExecuteAsync(
            new CommandDefinition(
                sql,
                new
                {
                    DepartmentId = id,
                    dto.DepartmentName,
                    dto.IsActive,
                    dto.EmployeeCode,
                },
                cancellationToken: cancellationToken
            )
        );

        return rows > 0;
    }

    // DELETE
    public async Task<bool> DeleteAsync(short id, CancellationToken cancellationToken)
    {
        const string sql = """
                DELETE FROM Departments
                WHERE DepartmentId = @DepartmentId;
            """;

        using var connection = _context.CreateConnection();
        var rows = await connection.ExecuteAsync(
            new CommandDefinition(
                sql,
                new { DepartmentId = id },
                cancellationToken: cancellationToken
            )
        );

        return rows > 0;
    }

    public async Task<string> GetDepartmentsWithDesignationsAsync(
        CancellationToken cancellationToken
    )
    {
        const string sql =
            @"
            SELECT
                dep.DepartmentId AS departmentId,
                dep.DepartmentName AS departmentName,
                JSON_QUERY((
                    SELECT
                        des.DesignationId AS designationId,
                        des.DesignationName AS designationName
                    FROM Designations des
                    WHERE des.DepartmentId = dep.DepartmentId
                    FOR JSON PATH
                )) AS designations
            FROM Departments dep
            FOR JSON PATH;
        ";

        using var connection = _context.CreateConnection();
        return await connection.QuerySingleAsync<string>(
            new CommandDefinition(sql, cancellationToken: cancellationToken)
        );
    }

    public async Task<IEnumerable<DepartmentDetails>> GetDepartmentDetailsAsync(
        CancellationToken cancellationToken
    )
    {
        const string sql =
            @"
            SELECT
                d.DepartmentId,
                d.DepartmentName,
                COALESCE(ec.TotalEmployees, 0) AS TotalEmployees,
                e.EmployeeCode,
                e.EmployeeName,
                d.IsActive
            FROM Departments d
            LEFT JOIN Employees e
                ON d.DepartmentHeadId = e.EmployeeId
            LEFT JOIN (
                SELECT DepartmentId, COUNT(*) AS TotalEmployees
                FROM Employees
                GROUP BY DepartmentId
            ) ec
                ON d.DepartmentId = ec.DepartmentId
            ORDER BY COALESCE(ec.TotalEmployees, 0) DESC;
        ";

        using var connection = _context.CreateConnection();
        return await connection.QueryAsync<DepartmentDetails>(
            new CommandDefinition(sql, cancellationToken: cancellationToken)
        );
    }
}
