namespace HRMS.API.RequestDtos;

public class AttendanceFilter
{
    public DateOnly WorkDate { get; set; }
    public string? Status { get; set; } // PRESENT, LATE, HALFDAY, LEAVE, ABSENT | Null = (PRESENT, LATE, HALFDAY only)
    public short? DepartmentId { get; set; } // Null = All Departments
    public int PageNumber { get; set; } = 1;
    public int PageSize { get; set; } = 10;
}
