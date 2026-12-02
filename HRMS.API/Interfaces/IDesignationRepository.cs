using HRMS.API.RequestDtos;

namespace HRMS.API.Interfaces;

public interface IDesignationRepository
{
    // Task<IEnumerable<Designation>> GetAllAsync(CancellationToken cancellationToken);
    // Task<Designation?> GetByIdAsync(short id, CancellationToken cancellationToken);
    Task<short> CreateAsync(DesignationDto dto, CancellationToken cancellationToken);
    Task<bool> UpdateAsync(short id, DesignationDto dto, CancellationToken cancellationToken);
    Task<bool> DeleteAsync(short id, CancellationToken cancellationToken);
}
