namespace HRMS.API.RequestDtos;

public class DepartmentDto
{
    public string DepartmentName { get; set; } = string.Empty;
    public string EmployeeCode { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
}
