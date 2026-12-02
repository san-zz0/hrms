namespace HRMS.API.ResponseDtos;

public class EmployeesFiltered
{
    public IEnumerable<ExtendedEmployee> Employees { get; set; } = [];
    public int TotalCount { get; set; }
}

public class ExtendedEmployee
{
    public int EmployeeId { get; set; }
    public string EmployeeCode { get; set; } = string.Empty;
    public string EmployeeName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string? Phone { get; set; }
    public DateOnly JoiningDate { get; set; }
    public bool IsActive { get; set; } = true;
    public short DesignationId { get; set; }
    public decimal GrossSalary { get; set; }
}
