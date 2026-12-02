using HRMS.API.RequestDtos;
using HRMS.API.ResponseDtos;

namespace HRMS.API.Interfaces;

public interface IDepartmentRepository
{
    Task<IEnumerable<Departments>> GetAllAsync(CancellationToken cancellationToken);

    // Task<Department?> GetByIdAsync(short id, CancellationToken cancellationToken);
    Task<short> CreateAsync(DepartmentDto department, CancellationToken cancellationToken);
    Task<bool> UpdateAsync(short id, DepartmentDto department, CancellationToken cancellationToken);
    Task<bool> DeleteAsync(short id, CancellationToken cancellationToken);
    Task<string> GetDepartmentsWithDesignationsAsync(CancellationToken cancellationToken);
    Task<IEnumerable<DepartmentDetails>> GetDepartmentDetailsAsync(
        CancellationToken cancellationToken
    );
}
