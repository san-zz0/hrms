namespace HRMS.API.ResponseDtos;

public class PayrollStatusSummary
{
    public int PendingCount { get; set; }
    public int ProcessedCount { get; set; }
    public int PaidCount { get; set; }
    public int CancelledCount { get; set; }
}
