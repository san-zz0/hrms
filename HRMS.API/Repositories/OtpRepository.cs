using Dapper;
using HRMS.API.Data;
using HRMS.API.Interfaces;
using HRMS.API.ResponseDtos;

namespace HRMS.API.Repositories;

public class OtpRepository : IOtpRepository
{
    private readonly DapperContext _context;

    public OtpRepository(DapperContext context)
    {
        _context = context;
    }

    public async Task<bool> SaveOtpAsync(string email, string otpHash)
    {
        using var connection = _context.CreateConnection();

        var sql = """
            IF EXISTS (
                SELECT 1 FROM EmailOtp WHERE Email = @Email
            )
            BEGIN
                UPDATE EmailOtp
                SET
                    OtpHash = @OtpHash,
                    ExpiryTime = DATEADD(MINUTE, 5, SYSUTCDATETIME()),
                    Attempts = 0,
                    IsVerified = 0,
                    CreatedAt = SYSUTCDATETIME()
                WHERE Email = @Email;
            END
            ELSE
            BEGIN
                INSERT INTO EmailOtp
                (
                    Email,
                    OtpHash,
                    ExpiryTime,
                    Attempts,
                    IsVerified,
                    CreatedAt
                )
                VALUES
                (
                    @Email,
                    @OtpHash,
                    DATEADD(MINUTE, 5, SYSUTCDATETIME()),
                    0,
                    0,
                    SYSUTCDATETIME()
                );
            END
            """;

        int rows = await connection.ExecuteAsync(sql, new { Email = email, OtpHash = otpHash });
        return rows > 0;
    }

    public async Task<EmailOtp?> GetOtpByEmailAsync(string email)
    {
        using var connection = _context.CreateConnection();

        const string sql = """
            SELECT *
            FROM EmailOtp
            WHERE Email = @Email;
            """;

        return await connection.QuerySingleOrDefaultAsync<EmailOtp>(sql, new { Email = email });
    }

    public async Task<bool> IncrementAttemptsAsync(long id)
    {
        using var connection = _context.CreateConnection();

        const string sql = """
            UPDATE EmailOtp
            SET Attempts = Attempts + 1
            WHERE Id = @Id
              AND Attempts < 5
              AND IsVerified = 0
              AND ExpiryTime > SYSUTCDATETIME();
            """;

        int rows = await connection.ExecuteAsync(sql, new { Id = id });

        return rows > 0;
    }

    public async Task<bool> VerifyOtpAsync(long id)
    {
        using var connection = _context.CreateConnection();

        const string sql = """
            UPDATE EmailOtp
            SET IsVerified = 1
            WHERE Id = @Id
              AND IsVerified = 0
              AND Attempts < 5
              AND ExpiryTime > SYSUTCDATETIME();
            """;

        int rows = await connection.ExecuteAsync(sql, new { Id = id });

        return rows == 1;
    }

    public async Task<bool> DeleteOtpAsync(string email)
    {
        using var connection = _context.CreateConnection();

        const string sql = """
            DELETE FROM EmailOtp
            WHERE Email = @Email;
            """;

        int rows = await connection.ExecuteAsync(sql, new { Email = email });

        return rows > 0;
    }
}
