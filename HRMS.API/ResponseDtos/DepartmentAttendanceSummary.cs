namespace HRMS.API.ResponseDtos;

public class DepartmentAttendanceSummary
{
    public short DepartmentId { get; set; }
    public string DepartmentName { get; set; } = string.Empty;
    public int TotalEmployeesPresent { get; set; }
    public int TotalActiveEmployees { get; set; }
}
