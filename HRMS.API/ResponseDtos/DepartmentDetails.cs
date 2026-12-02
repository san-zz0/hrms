namespace HRMS.API.ResponseDtos;

// Response
public class DepartmentDetails
{
    public int DepartmentId { get; set; }
    public string DepartmentName { get; set; } = string.Empty;
    public int TotalEmployees { get; set; }
    public string? EmployeeCode { get; set; }
    public string? EmployeeName { get; set; }
    public bool IsActive { get; set; }
}
