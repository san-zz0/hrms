using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using HRMS.API.Interfaces;
using HRMS.API.RequestDtos;
using HRMS.API.ResponseDtos;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace HRMS.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class UserController : ControllerBase
{
    private readonly IUserRepository _userRepository;
    private readonly IOtpRepository _otpRepository;
    private readonly IConfiguration _configuration;
    private readonly IEmailService _emailService;
    private readonly IPasswordHasher<LoginUser> _passwordHasher;

    public UserController(
        IUserRepository userRepository,
        IPasswordHasher<LoginUser> passwordHasher,
        IConfiguration configuration,
        IOtpRepository otpRepository,
        IEmailService emailService
    )
    {
        _userRepository = userRepository;
        _passwordHasher = passwordHasher;
        _configuration = configuration;
        _otpRepository = otpRepository;
        _emailService = emailService;
    }

    // LOGIN
    [HttpPost("login")]
    [EnableRateLimiting("LoginPolicy")]
    public async Task<IActionResult> Login(
        [FromBody] LoginRequest request,
        CancellationToken cancellationToken
    )
    {
        var user = await _userRepository.GetUserByUsernameAsync(
            request.Username,
            cancellationToken
        );

        if (user is null)
            return Unauthorized(new { message = "Invalid username or password." });

        var verificationResult = _passwordHasher.VerifyHashedPassword(
            user,
            user.PasswordHash,
            request.Password
        );

        if (verificationResult == PasswordVerificationResult.Failed)
            return Unauthorized(new { message = "Invalid username or password." });

        // Create Claims
        var claims = new List<Claim>
        {
            new Claim(ClaimTypes.NameIdentifier, user.UserId.ToString()),
            new Claim(ClaimTypes.Name, user.Username),
        };

        // Add EmployeeId if available
        if (user.EmployeeId.HasValue)
        {
            claims.Add(new Claim(ClaimTypes.Sid, user.EmployeeId.Value.ToString()));
        }

        // Add Roles
        foreach (var role in user.Roles)
        {
            claims.Add(new Claim(ClaimTypes.Role, role));
        }

        var identity = new ClaimsIdentity(
            claims,
            CookieAuthenticationDefaults.AuthenticationScheme
        );
        var principal = new ClaimsPrincipal(identity);

        await HttpContext.SignInAsync(CookieAuthenticationDefaults.AuthenticationScheme, principal);

        return Ok(
            new
            {
                message = "Login successful.",
                userId = user.UserId,
                username = user.Username,
                employeeId = user.EmployeeId,
                roles = user.Roles,
            }
        );
    }

    // LOGOUT
    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        await HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
        return Ok(new { message = "Logout successful." });
    }

    // GET CURRENT LOGGED-IN USER
    [HttpGet("me")]
    public IActionResult GetCurrentUser()
    {
        if (User.Identity?.IsAuthenticated != true)
            return Unauthorized();

        return Ok(
            new
            {
                userId = User.FindFirstValue(ClaimTypes.NameIdentifier),
                username = User.Identity.Name,
                employeeId = User.FindFirstValue(ClaimTypes.Sid),
                roles = User.FindAll(ClaimTypes.Role).Select(c => c.Value),
            }
        );
    }

    private string HashOtp(string email, string otp)
    {
        var secret = _configuration["OtpSecret"]
            ?? throw new InvalidOperationException("OTP secret is not configured.");

        using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(secret));

        var data = Encoding.UTF8.GetBytes($"{email}:{otp}");

        return Convert.ToHexString(hmac.ComputeHash(data));
    }

    [HttpPost("send-code")]
    public async Task<IActionResult> SendOtp(
        SendOtpRequest request,
        CancellationToken cancellationToken
    )
    {
        string email = request.Email.Trim().ToLowerInvariant();
        bool employeeExists = await _userRepository.EmployeeEmailExistsAsync(
            email,
            cancellationToken
        );

        if (!employeeExists)
        {
            return BadRequest(new { success = false, message = "Email is not registered." });
        }

        string otp = RandomNumberGenerator.GetInt32(100000, 1000000).ToString();

        Console.WriteLine("OTP=" + otp);

        string otpHash = HashOtp(email, otp);

        bool saved = await _otpRepository.SaveOtpAsync(email, otpHash);
        if (!saved)
        {
            return StatusCode(500, new { success = false, message = "Unable to save OTP" });
        }

        string body = $"""
            <h2>Email Verification</h2>
            <p>Your OTP is:</p>
            <h1>{otp}</h1>
            <p>This OTP expires in 5 minutes.</p>
            """;

        await _emailService.SendEmailAsync(email, "Email Verification OTP", body);

        return Ok(new { success = true, message = "OTP sent successfully" });
    }

    [HttpPost("verify-code")]
    public async Task<IActionResult> VerifyOtp(
        [FromBody] VerifyOtpRequest request,
        CancellationToken cancellationToken
    )
    {
        string email = request.Email.Trim().ToLowerInvariant();

        var record = await _otpRepository.GetOtpByEmailAsync(email);
        if (
            record == null
            || record.IsVerified
            || record.ExpiryTime <= DateTime.UtcNow
            || record.Attempts >= 5
        )
        {
            return BadRequest(new { success = false, message = "Invalid or expired OTP" });
        }

        string submittedHash = HashOtp(email, request.Otp);

        bool isValid = CryptographicOperations.FixedTimeEquals(
            Convert.FromHexString(record.OtpHash),
            Convert.FromHexString(submittedHash)
        );

        if (!isValid)
        {
            await _otpRepository.IncrementAttemptsAsync(record.Id);
            return BadRequest(new { success = false, message = "Invalid or expired OTP" });
        }

        if (
            string.IsNullOrWhiteSpace(request.Username)
            || string.IsNullOrWhiteSpace(request.Password)
        )
        {
            return BadRequest(
                new { success = false, message = "Username and password are required." }
            );
        }

        var loginUser = new LoginUser { Username = request.Username.Trim() }; // For hashing password
        string passwordHash = _passwordHasher.HashPassword(loginUser, request.Password);

        // Register user and assign default role [RoleId = 4]
        try
        {
            int userId = await _userRepository.CreateUserForEmployee(
                request.Email,
                request.Username.Trim(),
                passwordHash,
                cancellationToken
            );

            bool verified = await _otpRepository.VerifyOtpAsync(record.Id);
            if (!verified)
            {
                return StatusCode(
                    500,
                    new
                    {
                        success = false,
                        message = "Registration completed, but OTP status could not be updated.",
                    }
                );
            }

            return Ok(
                new
                {
                    success = true,
                    message = "Email verified and user registered successfully.",
                    userId,
                    username = request.Username.Trim(),
                    roleId = 4,
                }
            );
        }
        catch (Exception ex)
        {
            // Log exception in production
            return Conflict(
                new
                {
                    success = false,
                    // message = "Registration failed. Username may already exist.",
                    message = ex.Message,
                }
            );
        }
    }
}
