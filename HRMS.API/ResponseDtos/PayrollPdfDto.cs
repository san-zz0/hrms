namespace HRMS.API.ResponseDtos;

public class PayrollPdfDto
{
    public EmployeePdfInfo? Employee { get; set; }
    public SalaryStructurePdfInfo? Salary { get; set; }
    public PayrollPdfInfo? Payroll { get; set; }
}

public class EmployeePdfInfo
{
    public string EmployeeCode { get; set; } = "";
    public string EmployeeName { get; set; } = "";
    public DateTime JoiningDate { get; set; }
    public string DepartmentName { get; set; } = "";
    public string DesignationName { get; set; } = "";
}

public class SalaryStructurePdfInfo
{
    public decimal Basic { get; set; }
    public decimal HRA { get; set; }
    public decimal Allowances { get; set; }
    public DateTime EffectiveFrom { get; set; }
}

public class PayrollPdfInfo
{
    public decimal GrossSalary { get; set; }
    public decimal TotalDeductions { get; set; }
    public decimal NetSalary { get; set; }
    public string Status { get; set; } = "";
    public DateTime? PaidDate { get; set; }
}
