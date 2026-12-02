using Dapper;
using HRMS.API.Data;
using HRMS.API.Interfaces;
using HRMS.API.RequestDtos;

namespace HRMS.API.Repositories;

public class DesignationRepository : IDesignationRepository
{
    private readonly DapperContext _context;

    public DesignationRepository(DapperContext context)
    {
        _context = context;
    }

    // GET ALL
    // public async Task<IEnumerable<Designation>> GetAllAsync(CancellationToken cancellationToken)
    // {
    //     const string sql = """
    //         SELECT
    //             DesignationId,
    //             DesignationName,
    //             IsActive,
    //             DepartmentId
    //         FROM Designations
    //         ORDER BY DesignationId DESC;
    //     """;

    //     using var connection = _context.CreateConnection();

    //     return await connection.QueryAsync<Designation>(
    //         new CommandDefinition(sql, cancellationToken: cancellationToken)
    //     );
    // }

    // GET BY ID
    // public async Task<Designation?> GetByIdAsync(short id, CancellationToken cancellationToken)
    // {
    //     const string sql = """
    //         SELECT
    //             DesignationId,
    //             DesignationName,
    //             IsActive,
    //             DepartmentId
    //         FROM Designations
    //         WHERE DesignationId = @DesignationId;
    //     """;

    //     using var connection = _context.CreateConnection();

    //     return await connection.QueryFirstOrDefaultAsync<Designation>(
    //         new CommandDefinition(
    //             sql,
    //             new { DesignationId = id },
    //             cancellationToken: cancellationToken
    //         )
    //     );
    // }

    // CREATE
    public async Task<short> CreateAsync(DesignationDto dto, CancellationToken cancellationToken)
    {
        const string sql = """
                INSERT INTO Designations
                (
                    DesignationName,
                    IsActive,
                    DepartmentId
                )
                VALUES
                (
                    @DesignationName,
                    @IsActive,
                    @DepartmentId
                );

                SELECT CAST(SCOPE_IDENTITY() AS SMALLINT);
            """;

        using var connection = _context.CreateConnection();

        return await connection.ExecuteScalarAsync<short>(
            new CommandDefinition(sql, dto, cancellationToken: cancellationToken)
        );
    }

    // UPDATE
    public async Task<bool> UpdateAsync(
        short id,
        DesignationDto dto,
        CancellationToken cancellationToken
    )
    {
        const string sql = """
                UPDATE Designations
                SET
                    DesignationName = @DesignationName,
                    IsActive = @IsActive,
                    DepartmentId = @DepartmentId
                WHERE DesignationId = @DesignationId;
            """;

        using var connection = _context.CreateConnection();

        var rows = await connection.ExecuteAsync(
            new CommandDefinition(
                sql,
                new
                {
                    DesignationId = id,
                    DesignationName = dto.DesignationName,
                    DepartmentId = dto.DepartmentId,
                    IsActive = dto.IsActive,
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
                DELETE FROM Designations
                WHERE DesignationId = @DesignationId;
            """;

        using var connection = _context.CreateConnection();

        var rows = await connection.ExecuteAsync(
            new CommandDefinition(
                sql,
                new { DesignationId = id },
                cancellationToken: cancellationToken
            )
        );

        return rows > 0;
    }
}
