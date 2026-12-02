namespace HRMS.API.ResponseDtos;

public class EmployeeAttendanceDto
{
    public DateTime WorkDate { get; set; }
    public TimeSpan? CheckIn { get; set; }
    public TimeSpan? CheckOut { get; set; }
    public int? WorkingMinutes { get; set; }
    public string Status { get; set; } = string.Empty;
}
