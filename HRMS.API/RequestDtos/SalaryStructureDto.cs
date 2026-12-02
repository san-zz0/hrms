namespace HRMS.API.RequestDtos;

public class SalaryStructureDto
{
    public int EmployeeId { get; set; }
    public decimal Basic { get; set; }
    public decimal HRA { get; set; }
    public decimal Allowances { get; set; }
    public DateTime EffectiveFrom { get; set; }
}

public class SalaryStructureResponseForAnEmp
{
    public decimal Basic { get; set; }
    public decimal HRA { get; set; }
    public decimal Allowances { get; set; }
    public DateTime EffectiveFrom { get; set; }
}
