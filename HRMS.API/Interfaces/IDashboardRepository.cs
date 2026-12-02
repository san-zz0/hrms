using HRMS.API.ResponseDtos;

namespace HRMS.API.Interfaces;

public interface IDashboardRepository
{
    Task<Dashboard> GetDashboardAsync(DateOnly fromDate, CancellationToken cancellationToken);
}
