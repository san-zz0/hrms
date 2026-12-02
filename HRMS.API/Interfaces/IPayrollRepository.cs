using HRMS.API.ResponseDtos;

namespace HRMS.API.Interfaces;

public interface IPayrollRepository
{
    Task<int> GeneratePayrollAsync(byte month, short year);

    // Task<IEnumerable<PayrollDto>> GetPayrollByMonthAsync(byte month, short year);
    Task<PagedResult<PayrollDto>> GetPayrollByMonthAsync(
        byte month,
        short year,
        short? departmentId,
        string? status,
        int pageNumber,
        int pageSize
    );
    Task<bool> UpdatePayrollDeductionAsync(int payRollId, decimal totalDeductions);
    Task<bool> MarkPayrollAsPaidAsync(int payRollId, DateTime paidDate);
    Task<bool> CancelPayrollAsync(int payRollId);
    Task<IEnumerable<PayrollDtoForAnEmployee>> GetPayrollByEmployeeAsync(int employeeId);
    Task<PayrollStatusSummary> GetPayrollStatusSummaryAsync(
        int month,
        int year,
        CancellationToken cancellationToken
    );

    /* -- -- */
    // Task<dynamic?> GetPayrollForPdfAsync(
    //     int employeeId,
    //     int month,
    //     int year,
    //     CancellationToken cancellationToken
    // );
    Task<PayrollPdfDto?> GetPayrollForPdfAsync(
        int employeeId,
        int month,
        int year,
        CancellationToken cancellationToken
    );
}
