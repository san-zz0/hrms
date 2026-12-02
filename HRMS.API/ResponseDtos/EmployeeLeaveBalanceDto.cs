namespace HRMS.API.ResponseDtos;

public class EmployeeLeaveBalanceDto
{
    public int LeaveTypeId { get; set; }
    public string LeaveTypeName { get; set; } = string.Empty;
    public decimal AnnualAllowance { get; set; }
    public decimal OpeningBalance { get; set; }
    public decimal UsedDays { get; set; }
    public decimal AvailableDays { get; set; }
}
