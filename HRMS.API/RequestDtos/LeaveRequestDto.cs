namespace HRMS.API.RequestDtos;

public class LeaveRequestDto
{
    public DateTime FromDate { get; set; }

    public DateTime ToDate { get; set; }

    public string Reason { get; set; } = string.Empty;

    public byte LeaveTypeId { get; set; }
}
