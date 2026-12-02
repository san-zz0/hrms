namespace HRMS.API.ResponseDtos;

public class LoginUser
{
    public int UserId { get; set; }
    public int? EmployeeId { get; set; }
    public string Username { get; set; } = "";
    public string PasswordHash { get; set; } = "";

    public List<string> Roles { get; set; } = [];
}
