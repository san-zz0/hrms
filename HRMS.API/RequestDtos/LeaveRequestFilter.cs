namespace HRMS.API.RequestDtos;

public class LeaveRequestFilter
{
    public string? Status { get; set; }
    public int? DepartmentId { get; set; }

    public DateTime? FromDate { get; set; }
    public DateTime? ToDate { get; set; }

    public int PageNumber { get; set; } = 1;
    public int PageSize { get; set; } = 10;
}

public class LeaveRequestFilterForAnEmployee
{
    // public int EmployeeId { get; set; }
    public string? Status { get; set; }
    public int? LeaveTypeId { get; set; }
    public DateTime? FromDate { get; set; }
    public DateTime? ToDate { get; set; }
    public int PageNumber { get; set; } = 1;
    public int PageSize { get; set; } = 10;
}
