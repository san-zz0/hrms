using HRMS.API.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HRMS.API.Controllers;

[Route("api/[controller]")]
[ApiController]
[Authorize(Roles = "Admin")]
public class DashboardController : ControllerBase
{
    private readonly IDashboardRepository _repository;

    public DashboardController(IDashboardRepository repository)
    {
        _repository = repository;
    }

    [HttpGet]
    public async Task<IActionResult> GetDashboard(
        [FromQuery] DateOnly fromDate,
        CancellationToken cancellationToken
    )
    {
        var result = await _repository.GetDashboardAsync(fromDate, cancellationToken);
        return Ok(result);
    }
}
