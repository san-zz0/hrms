namespace HRMS.API.ResponseDtos;

public class LeaveResponseDto
{
    public int LeaveId { get; set; }
    public string EmployeeCode { get; set; } = string.Empty;
    public string EmployeeName { get; set; } = string.Empty;
    public string DepartmentName { get; set; } = string.Empty;
    public string LeaveTypeName { get; set; } = string.Empty;

    public DateTime FromDate { get; set; }
    public DateTime ToDate { get; set; }

    public string? Reason { get; set; }
    public string Status { get; set; } = string.Empty;

    public int? ApprovedBy { get; set; }
    public string? ApproverName { get; set; }

    public string? Remarks { get; set; }
}

public class LeaveResponseDtoForAnEmployee
{
    public int LeaveId { get; set; }
    public string LeaveTypeName { get; set; } = string.Empty;
    public DateTime FromDate { get; set; }
    public DateTime ToDate { get; set; }
    public string Reason { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public string? ApprovedBy { get; set; }
    public string? Remarks { get; set; }
}
