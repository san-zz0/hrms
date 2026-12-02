namespace HRMS.API.ResponseDtos;

public class EmailOtp
{
    public long Id { get; set; }
    public string Email { get; set; } = "";
    public string OtpHash { get; set; } = "";
    public DateTime ExpiryTime { get; set; }
    public int Attempts { get; set; }
    public bool IsVerified { get; set; }
    public DateTime CreatedAt { get; set; }
}
