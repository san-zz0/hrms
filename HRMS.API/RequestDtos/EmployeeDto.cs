namespace HRMS.API.RequestDtos;

public class EmployeeDto
{
    public string EmployeeName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string? Phone { get; set; }
    public DateOnly JoiningDate { get; set; }
    public bool IsActive { get; set; } = true;
    public short DesignationId { get; set; }
    public decimal Basic { get; set; }
    public decimal HRA { get; set; }
    public decimal Allowances { get; set; }
    public DateTime EffectiveFrom { get; set; }
}
