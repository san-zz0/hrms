namespace HRMS.API.ResponseDtos;

public class AttendanceFiltered
{
    public int EmployeeId { get; set; }
    public string EmployeeCode { get; set; } = string.Empty;
    public string EmployeeName { get; set; } = string.Empty;
    public string DepartmentName { get; set; } = string.Empty;
    public TimeSpan? CheckIn { get; set; }
    public TimeSpan? CheckOut { get; set; }
    public int? WorkingMinutes { get; set; }
    public string EmployeeStatus { get; set; } = string.Empty;
}
