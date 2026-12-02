using Dapper;
using HRMS.API.Data;
using HRMS.API.Interfaces;
using HRMS.API.ResponseDtos;

namespace HRMS.API.Repositories;

public class UserRepository : IUserRepository
{
    private readonly DapperContext _context;

    public UserRepository(DapperContext context)
    {
        _context = context;
    }

    // GET USER BY USERNAME
    public async Task<LoginUser?> GetUserByUsernameAsync(
        string username,
        CancellationToken cancellationToken
    )
    {
        const string sql = """
                SELECT
                    u.UserId,
                    u.EmployeeId,
                    u.Username,
                    u.PasswordHash
                FROM Users u
                WHERE u.Username = @Username;

                SELECT r.RoleName
                FROM UserRoles ur
                INNER JOIN Roles r
                    ON r.RoleId = ur.RoleId
                INNER JOIN Users u
                    ON u.UserId = ur.UserId
                WHERE u.Username = @Username;
            """;

        using var connection = _context.CreateConnection();

        using var multi = await connection.QueryMultipleAsync(
            new CommandDefinition(
                sql,
                new { Username = username },
                cancellationToken: cancellationToken
            )
        );

        var user = await multi.ReadSingleOrDefaultAsync<LoginUser>();

        if (user is null)
            return null;

        user.Roles = [.. await multi.ReadAsync<string>()];

        return user;
    }

    public async Task<bool> EmployeeEmailExistsAsync(
        string email,
        CancellationToken cancellationToken = default
    )
    {
        const string sql = """
            SELECT CASE
                WHEN EXISTS (
                    SELECT 1
                    FROM Employees
                    WHERE Email = @Email
                )
                THEN 1
                ELSE 0
            END;
            """;

        using var connection = _context.CreateConnection();

        var command = new CommandDefinition(
            sql,
            new { Email = email },
            cancellationToken: cancellationToken
        );

        return await connection.ExecuteScalarAsync<bool>(command);
    }

    public async Task<int> CreateUserForEmployee(
        string email,
        string username,
        string passwordHash,
        CancellationToken cancellationToken
    )
    {
        using var connection = _context.CreateConnection();

        var sql = """
            SET XACT_ABORT ON;

            BEGIN TRANSACTION;

            DECLARE @UserId INT;
            DECLARE @EmployeeId INT;

            SELECT @EmployeeId = EmployeeId
            FROM Employees
            WHERE Email = @Email;

            IF @EmployeeId IS NULL
            BEGIN
                THROW 50001, 'Employee email not found.', 1;
            END;

            INSERT INTO Users (EmployeeId, Username, PasswordHash)
            VALUES (@EmployeeId, @Username, @PasswordHash);

            SET @UserId = CAST(SCOPE_IDENTITY() AS INT);

            INSERT INTO UserRoles (UserId, RoleId)
            VALUES (@UserId, 4);

            COMMIT TRANSACTION;

            SELECT @UserId;
            """;

        return await connection.ExecuteScalarAsync<int>(
            new CommandDefinition(
                sql,
                new
                {
                    Email = email,
                    Username = username,
                    PasswordHash = passwordHash,
                },
                cancellationToken: cancellationToken
            )
        );
    }
}
