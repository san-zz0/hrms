namespace HRMS.API.ResponseDtos;

public class PayrollDto
{
    public int PayRollId { get; set; }

    public string EmployeeCode { get; set; } = string.Empty;
    public string EmployeeName { get; set; } = string.Empty;

    public short DepartmentId { get; set; }

    // public short DesignationId { get; set; }

    public decimal GrossSalary { get; set; }
    public decimal TotalDeductions { get; set; }
    public decimal NetSalary { get; set; }

    public string? Status { get; set; }
}

public class PayrollDtoForAnEmployee
{
    public int PayRollId { get; set; }
    public byte PayRollMonth { get; set; }
    public short PayRollYear { get; set; }

    public decimal GrossSalary { get; set; }
    public decimal TotalDeductions { get; set; }
    public decimal NetSalary { get; set; }

    public string? Status { get; set; }

    public DateTime? PaidDate { get; set; }
}
