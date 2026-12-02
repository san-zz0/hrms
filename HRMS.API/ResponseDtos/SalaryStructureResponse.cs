namespace HRMS.API.ResponseDtos;

public class SalaryStructureResponse
{
    public int SalaryStructureId { get; set; }
    public string EmployeeCode { get; set; } = string.Empty;
    public string EmployeeName { get; set; } = string.Empty;
    public short DesignationId { get; set; }
    public short DepartmentId { get; set; }
    public decimal Basic { get; set; }
    public decimal HRA { get; set; }
    public decimal Allowances { get; set; }
    public DateTime EffectiveFrom { get; set; }
    public int TotalRecords { get; set; }
}

public class SalaryStructureForAnEmployee
{
    public int SalaryStructureId { get; set; }

    // public int EmployeeId { get; set; }
    public decimal Basic { get; set; }
    public decimal HRA { get; set; }
    public decimal Allowances { get; set; }
    public DateTime EffectiveFrom { get; set; }
}
