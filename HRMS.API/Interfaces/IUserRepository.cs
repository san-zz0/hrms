using HRMS.API.ResponseDtos;

namespace HRMS.API.Interfaces;

public interface IUserRepository
{
    Task<LoginUser?> GetUserByUsernameAsync(string username, CancellationToken cancellationToken);
    Task<int> CreateUserForEmployee(
        string email,
        string username,
        string passwordHash,
        CancellationToken cancellationToken
    );
    Task<bool> EmployeeEmailExistsAsync(
        string email,
        CancellationToken cancellationToken = default
    );
}
