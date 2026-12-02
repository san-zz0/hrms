using System.ComponentModel.DataAnnotations;

namespace HRMS.API.RequestDtos;

public class SendOtpRequest
{
    [Required]
    [EmailAddress]
    public string Email { get; set; } = "";
}
