namespace HRMS.API.RequestDtos;

public class ApproveOrRejectLeaveRequestDto
{
    public int LeaveId { get; set; }

    // public int ApprovedBy { get; set; }
    public string? Remarks { get; set; }
}
