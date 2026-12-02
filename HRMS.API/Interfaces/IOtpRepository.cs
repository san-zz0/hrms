using HRMS.API.ResponseDtos;

namespace HRMS.API.Interfaces;

public interface IOtpRepository
{
    Task<bool> SaveOtpAsync(string email, string otpHash);

    Task<EmailOtp?> GetOtpByEmailAsync(string email);

    Task<bool> IncrementAttemptsAsync(long id);

    Task<bool> VerifyOtpAsync(long id);

    Task<bool> DeleteOtpAsync(string email);
}
