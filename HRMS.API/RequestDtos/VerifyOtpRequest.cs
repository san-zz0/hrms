using System.ComponentModel.DataAnnotations;

namespace HRMS.API.RequestDtos;

public class VerifyOtpRequest
{
    [Required]
    [EmailAddress]
    public string Email { get; set; } = ""; // Employee id can be found from this

    [Required]
    [RegularExpression(@"^\d{6}$")]
    public string Otp { get; set; } = "";

    public string Username { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
}
