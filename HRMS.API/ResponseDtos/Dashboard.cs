namespace HRMS.API.ResponseDtos;

public class Dashboard
{
    public int TotalEmployees { get; set; }
    public int TotalActiveEmployees { get; set; }
    public int TotalEmployeesPresent { get; set; }
    public int TotalLeaveToday { get; set; }
    public int TotalNewEmployeesThisMonth { get; set; }

    public IEnumerable<DepartmentEmployeeCount> DepartmentWiseEmployees { get; set; } = [];
    public IEnumerable<WeeklyAttendanceCount> WeeklyAttendance { get; set; } = [];
}

public class DepartmentEmployeeCount
{
    public string DepartmentName { get; set; } = string.Empty;
    public int TotalEmployees { get; set; }
}

public class WeeklyAttendanceCount
{
    public DateOnly WorkDate { get; set; }
    public int TotalEmployeesPresent { get; set; }
}
