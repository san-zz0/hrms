using HRMS.API.RequestDtos;
using HRMS.API.ResponseDtos;

namespace HRMS.API.Interfaces;

public interface IEmployeeRepository
{
    // Task<IEnumerable<Employee>> GetAllAsync(CancellationToken cancellationToken);

    // Task<Employee?> GetByIdAsync(int id, CancellationToken cancellationToken);

    Task<int> CreateAsync(
        EmployeeDto dto,
        // SalaryStructure salaryStructure,
        CancellationToken cancellationToken
    );

    Task<bool> UpdateAsync(int id, EmployeeDto dto, CancellationToken cancellationToken);

    Task<bool> DeleteAsync(int id, CancellationToken cancellationToken);

    Task<EmployeesFiltered> GetEmployeesAsync(
        EmployeeFilter filter,
        CancellationToken cancellationToken
    );
    Task<int?> GetEmployeeIdByEmailAsync(
        string email,
        CancellationToken cancellationToken = default
    );

    Task<int> UpdateSalaryStructureAsync(
        int id,
        SalaryStructureDto dto,
        CancellationToken cancellationToken
    );

    Task<int> InsertSalaryStructureAsync(
        SalaryStructureDto dto,
        CancellationToken cancellationToken
    );

    Task<bool> DeleteSalaryStructureAsync(
        int salaryStructureId,
        CancellationToken cancellationToken
    );

    Task<IEnumerable<SalaryStructureResponseForAnEmp>> GetSalaryStructuresByEmployeeIdAsync(
        int employeeId,
        CancellationToken cancellationToken
    );

    Task<EmployeeWithRole?> GetEmployeeDetailsAsync(
        int employeeId,
        CancellationToken cancellationToken
    );

    // Task<IEnumerable<SalaryStructureResponse>> GetSalaryStructuresAsync();
    Task<IEnumerable<SalaryStructureResponse>> GetSalaryStructuresAsync(
        int? departmentId,
        int? designationId,
        int pageNumber,
        int pageSize
    );

    Task<IEnumerable<SalaryStructureForAnEmployee>> GetSalaryStructuresByEmployeeCode(
        string employeeCode
    );
}
