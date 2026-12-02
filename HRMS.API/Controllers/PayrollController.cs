using System.Globalization;
using System.Reflection.Metadata;
using System.Security.Claims;
using HRMS.API.Interfaces;
using HRMS.API.RequestDtos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace HRMS.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class PayrollController : ControllerBase
{
    private readonly IPayrollRepository _repository;

    public PayrollController(IPayrollRepository repository)
    {
        _repository = repository;
    }

    [HttpPost("generate")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GeneratePayroll([FromBody] GeneratePayrollRequest request)
    {
        // if (request.Month < 1 || request.Month > 12)
        // {
        //     return BadRequest("Invalid payroll month.");
        // }

        // if (request.Year < 2000)
        // {
        //     return BadRequest("Invalid payroll year.");
        // }

        try
        {
            int generatedCount = await _repository.GeneratePayrollAsync(
                request.Month,
                request.Year
            );

            return Ok(
                new
                {
                    message = generatedCount > 0
                        ? "Payroll generated successfully."
                        : "No new payroll records to generate.",

                    generatedCount,
                }
            );
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { message = "An error occurred while generating payroll." });
        }
    }

    // [HttpGet("GetPayrollByMonth")]
    // public async Task<IActionResult> GetPayrollByMonth(
    //     [FromQuery] byte month,
    //     [FromQuery] short year
    // )
    // {
    //     //     if (month < 1 || month > 12)
    //     //     {
    //     //         return BadRequest(new { message = "Month must be between 1 and 12." });
    //     //     }

    //     //     if (year < 1)
    //     //     {
    //     //         return BadRequest(new { message = "Invalid year." });
    //     //     }

    //     var result = await _repository.GetPayrollByMonthAsync(month, year);
    //     return Ok(result);
    // }

    [HttpGet("GetPayrollByMonth")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetPayrollByMonth(
        [FromQuery] byte month,
        [FromQuery] short year,
        [FromQuery] short? departmentId = null,
        [FromQuery] string? status = null,
        [FromQuery] int pageNumber = 1,
        [FromQuery] int pageSize = 10
    )
    {
        if (month < 1 || month > 12)
            return BadRequest("Month must be between 1 and 12.");

        if (year < 1)
            return BadRequest("Invalid year.");

        if (departmentId <= 0)
            return BadRequest("Invalid department ID.");

        if (pageNumber < 1 || pageSize < 1 || pageSize > 100)
            return BadRequest("Invalid pagination parameters.");

        string[] validStatuses = { "pending", "processed", "paid", "cancelled" };

        if (
            !string.IsNullOrWhiteSpace(status)
            && !validStatuses.Contains(status.Trim(), StringComparer.OrdinalIgnoreCase)
        )
        {
            return BadRequest("Invalid payroll status.");
        }

        var result = await _repository.GetPayrollByMonthAsync(
            month,
            year,
            departmentId,
            status,
            pageNumber,
            pageSize
        );

        return Ok(result);
    }

    [HttpPut("UpdateDeduction")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> UpdatePayrollDeduction(
        [FromQuery] int payRollId,
        [FromQuery] decimal totalDeductions
    )
    {
        // if (payRollId <= 0)
        //     return BadRequest("Invalid payroll ID.");

        // if (totalDeductions < 0)
        //     return BadRequest("Deduction cannot be negative.");

        var result = await _repository.UpdatePayrollDeductionAsync(payRollId, totalDeductions);

        if (!result)
            return BadRequest("Payroll not found or already processed.");

        return Ok(new { message = "Payroll deduction updated successfully." });
    }

    [HttpPut("MarkAsPaid")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> MarkPayrollAsPaid([FromBody] MarkPayrollPaidDto request)
    {
        // if (request.PayRollId <= 0)
        //     return BadRequest("Invalid payroll ID.");

        // if (request.PaidDate > DateTime.Now)
        //     return BadRequest("Paid date cannot be in the future.");

        var result = await _repository.MarkPayrollAsPaidAsync(request.PayRollId, request.PaidDate);

        if (!result)
            return BadRequest("Payroll not found or not approved.");

        return Ok(new { message = "Payroll marked as paid successfully." });
    }

    [HttpPut("CancelPayroll/{payRollId}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> CancelPayroll(int payRollId)
    {
        if (payRollId <= 0)
            return BadRequest("Invalid payroll ID.");

        var result = await _repository.CancelPayrollAsync(payRollId);

        if (!result)
            return BadRequest("Payroll not found or cannot be cancelled.");

        return Ok(new { message = "Payroll cancelled successfully." });
    }

    [HttpGet("GetPayrollByEmployee")]
    [Authorize(Roles = "Admin,Employee")]
    public async Task<IActionResult> GetPayrollByEmployee()
    {
        var employeeIdClaim = User.FindFirstValue(ClaimTypes.Sid);

        if (!int.TryParse(employeeIdClaim, out int employeeId))
            return Unauthorized("Invalid employee information.");

        // if (employeeId <= 0)
        //     return BadRequest("Invalid employee ID.");

        var result = await _repository.GetPayrollByEmployeeAsync(employeeId);

        return Ok(result);
    }

    // [HttpGet("GetPayrollByEmployee")]
    // public async Task<IActionResult> GetPayrollByEmployee([FromQuery] int employeeId)
    // {
    //     if (employeeId <= 0)
    //         return BadRequest("Invalid employee ID.");

    //     var result = await _repository.GetPayrollByEmployeeAsync(employeeId);

    //     return Ok(result);
    // }

    [HttpGet("status-summary")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetPayrollStatusSummary(
        int month,
        int year,
        CancellationToken cancellationToken
    )
    {
        if (month < 1 || month > 12)
            return BadRequest("Invalid month.");

        if (year < 2000)
            return BadRequest("Invalid year.");

        var result = await _repository.GetPayrollStatusSummaryAsync(month, year, cancellationToken);

        return Ok(result);
    }

    [HttpGet("pdf")]
    [Authorize(Roles = "Admin, Employee")]
    public async Task<IActionResult> GeneratePayrollPdf(
        [FromQuery] int employeeId,
        [FromQuery] int month,
        [FromQuery] int year,
        CancellationToken cancellationToken
    )
    {
        var isAdmin = User.IsInRole("Admin");
        var currentEmployeeId = User.FindFirstValue(ClaimTypes.Sid);

        if (
            !isAdmin
            && (
                !int.TryParse(currentEmployeeId, out var parsedEmployeeId)
                || parsedEmployeeId != employeeId
            )
        )
        {
            return Forbid();
        }

        var payslip = await _repository.GetPayrollForPdfAsync(
            employeeId,
            month,
            year,
            cancellationToken
        );

        if (payslip == null)
            return NotFound("Payroll not found.");

        var employee = payslip.Employee!;
        var salary = payslip.Salary;
        var payroll = payslip.Payroll!;

        var payrollPeriod = new DateTime(year, month, 1).ToString(
            "MMMM yyyy",
            CultureInfo.InvariantCulture
        );

        var status = payroll.Status ?? "UNKNOWN";

        var isPaid = string.Equals(status, "PAID", StringComparison.OrdinalIgnoreCase);

        var statusColor = isPaid ? Colors.Green.Darken2 : Colors.Orange.Darken2;

        var paidDate = payroll.PaidDate.HasValue
            ? payroll.PaidDate.Value.ToString("dd MMM yyyy", CultureInfo.InvariantCulture)
            : "Not paid";

        var pdf = QuestPDF
            .Fluent.Document.Create(container =>
            {
                container.Page(page =>
                {
                    page.Size(PageSizes.A4);
                    page.Margin(35);

                    page.DefaultTextStyle(x => x.FontSize(10));

                    // HEADER
                    page.Header()
                        .Column(header =>
                        {
                            header
                                .Item()
                                .Row(row =>
                                {
                                    row.RelativeItem()
                                        .Column(col =>
                                        {
                                            col.Item()
                                                .Text("HRMS")
                                                .FontSize(26)
                                                .Bold()
                                                .FontColor(Colors.Blue.Darken3);

                                            col.Item()
                                                .Text("Human Resource Management System")
                                                .FontSize(9)
                                                .FontColor(Colors.Grey.Darken1);
                                        });

                                    row.ConstantItem(150)
                                        .AlignRight()
                                        .AlignMiddle()
                                        .Text("EMPLOYEE PAYSLIP")
                                        .FontSize(13)
                                        .Bold()
                                        .FontColor(Colors.Grey.Darken2);
                                });

                            header
                                .Item()
                                .PaddingTop(12)
                                .LineHorizontal(1)
                                .LineColor(Colors.Grey.Lighten2);
                        });

                    // CONTENT
                    page.Content()
                        .PaddingVertical(20)
                        .Column(column =>
                        {
                            column.Spacing(18);

                            // PAYROLL SUMMARY
                            column
                                .Item()
                                .Background(Colors.Grey.Lighten4)
                                .Padding(15)
                                .Column(summary =>
                                {
                                    summary.Spacing(10);

                                    summary
                                        .Item()
                                        .Row(row =>
                                        {
                                            row.RelativeItem()
                                                .Column(col =>
                                                {
                                                    col.Item()
                                                        .Text("PAYROLL PERIOD")
                                                        .FontSize(8)
                                                        .Bold()
                                                        .FontColor(Colors.Grey.Darken1);

                                                    col.Item()
                                                        .Text(payrollPeriod)
                                                        .FontSize(16)
                                                        .Bold();
                                                });

                                            row.RelativeItem()
                                                .AlignRight()
                                                .Column(col =>
                                                {
                                                    col.Item()
                                                        .Text("PAYMENT STATUS")
                                                        .FontSize(8)
                                                        .Bold()
                                                        .FontColor(Colors.Grey.Darken1);

                                                    col.Item()
                                                        .Text(status.ToUpperInvariant())
                                                        .FontSize(12)
                                                        .Bold()
                                                        .FontColor(statusColor);
                                                });
                                        });

                                    summary
                                        .Item()
                                        .LineHorizontal(1)
                                        .LineColor(Colors.Grey.Lighten2);

                                    summary
                                        .Item()
                                        .Row(row =>
                                        {
                                            row.RelativeItem()
                                                .Column(col =>
                                                {
                                                    col.Item()
                                                        .Text("EMPLOYEE CODE")
                                                        .FontSize(8)
                                                        .FontColor(Colors.Grey.Darken1);

                                                    col.Item().Text(employee.EmployeeCode).Bold();
                                                });

                                            row.RelativeItem()
                                                .AlignRight()
                                                .Column(col =>
                                                {
                                                    col.Item()
                                                        .Text("PAYMENT DATE")
                                                        .FontSize(8)
                                                        .FontColor(Colors.Grey.Darken1);

                                                    col.Item().Text(paidDate).Bold();
                                                });
                                        });
                                });

                            // EMPLOYEE DETAILS
                            column
                                .Item()
                                .Column(details =>
                                {
                                    details.Spacing(10);

                                    details
                                        .Item()
                                        .Text("EMPLOYEE DETAILS")
                                        .FontSize(12)
                                        .Bold()
                                        .FontColor(Colors.Blue.Darken3);

                                    details
                                        .Item()
                                        .LineHorizontal(1)
                                        .LineColor(Colors.Grey.Lighten2);

                                    details
                                        .Item()
                                        .Row(row =>
                                        {
                                            row.RelativeItem()
                                                .Column(col =>
                                                {
                                                    col.Item()
                                                        .Text("Employee Name")
                                                        .FontColor(Colors.Grey.Darken1);

                                                    col.Item().Text(employee.EmployeeName).Bold();
                                                });

                                            row.RelativeItem()
                                                .Column(col =>
                                                {
                                                    col.Item()
                                                        .Text("Department")
                                                        .FontColor(Colors.Grey.Darken1);

                                                    col.Item().Text(employee.DepartmentName).Bold();
                                                });
                                        });

                                    details
                                        .Item()
                                        .Row(row =>
                                        {
                                            row.RelativeItem()
                                                .Column(col =>
                                                {
                                                    col.Item()
                                                        .Text("Designation")
                                                        .FontColor(Colors.Grey.Darken1);

                                                    col.Item()
                                                        .Text(employee.DesignationName)
                                                        .Bold();
                                                });

                                            row.RelativeItem()
                                                .Column(col =>
                                                {
                                                    col.Item()
                                                        .Text("Joining Date")
                                                        .FontColor(Colors.Grey.Darken1);

                                                    col.Item()
                                                        .Text(
                                                            employee.JoiningDate.ToString(
                                                                "dd MMM yyyy",
                                                                CultureInfo.InvariantCulture
                                                            )
                                                        )
                                                        .Bold();
                                                });
                                        });
                                });

                            // SALARY BREAKDOWN
                            column
                                .Item()
                                .Column(salarySection =>
                                {
                                    salarySection.Spacing(10);

                                    salarySection
                                        .Item()
                                        .Text("SALARY BREAKDOWN")
                                        .FontSize(12)
                                        .Bold()
                                        .FontColor(Colors.Blue.Darken3);

                                    salarySection
                                        .Item()
                                        .LineHorizontal(1)
                                        .LineColor(Colors.Grey.Lighten2);

                                    salarySection
                                        .Item()
                                        .Column(rows =>
                                        {
                                            rows.Spacing(12);

                                            if (salary != null)
                                            {
                                                AddSalaryRow(rows, "Basic Salary", salary.Basic);

                                                AddSalaryRow(rows, "HRA", salary.HRA);

                                                AddSalaryRow(rows, "Allowances", salary.Allowances);
                                            }

                                            rows.Item()
                                                .PaddingVertical(5)
                                                .LineHorizontal(1)
                                                .LineColor(Colors.Grey.Lighten2);

                                            AddSalaryRow(
                                                rows,
                                                "Gross Salary",
                                                payroll.GrossSalary,
                                                true
                                            );

                                            AddSalaryRow(
                                                rows,
                                                "Total Deductions",
                                                payroll.TotalDeductions
                                            );
                                        });
                                });

                            // NET SALARY
                            column
                                .Item()
                                .Background(Colors.Blue.Darken3)
                                .Padding(18)
                                .Row(row =>
                                {
                                    row.RelativeItem()
                                        .AlignMiddle()
                                        .Column(col =>
                                        {
                                            col.Item()
                                                .Text("NET SALARY")
                                                .FontSize(10)
                                                .Bold()
                                                .FontColor(Colors.White);

                                            col.Item()
                                                .Text("Amount payable to employee")
                                                .FontSize(8)
                                                .FontColor(Colors.Grey.Lighten2);
                                        });

                                    row.ConstantItem(180)
                                        .AlignRight()
                                        .AlignMiddle()
                                        .Text($"₹{payroll.NetSalary:N2}")
                                        .FontSize(20)
                                        .Bold()
                                        .FontColor(Colors.White);
                                });

                            // SALARY STRUCTURE INFORMATION
                            if (salary != null)
                            {
                                column
                                    .Item()
                                    .AlignRight()
                                    .Text(
                                        "Salary structure effective from: "
                                            + salary.EffectiveFrom.ToString(
                                                "dd MMM yyyy",
                                                CultureInfo.InvariantCulture
                                            )
                                    )
                                    .FontSize(8)
                                    .FontColor(Colors.Grey.Darken1);
                            }
                        });

                    // FOOTER
                    page.Footer()
                        .Column(footer =>
                        {
                            footer.Item().LineHorizontal(1).LineColor(Colors.Grey.Lighten2);

                            footer
                                .Item()
                                .PaddingTop(8)
                                .Row(row =>
                                {
                                    row.RelativeItem()
                                        .Text("This is a computer-generated payslip.")
                                        .FontSize(8)
                                        .FontColor(Colors.Grey.Darken1);

                                    row.RelativeItem()
                                        .AlignRight()
                                        .Text("CONFIDENTIAL")
                                        .FontSize(8)
                                        .Bold()
                                        .FontColor(Colors.Grey.Darken1);
                                });
                        });
                });
            })
            .GeneratePdf();

        return File(
            pdf,
            "application/pdf",
            $"Payslip_{employee.EmployeeCode}_{year}_{month:D2}.pdf"
        );
    }

    private static void AddSalaryRow(
        ColumnDescriptor column,
        string label,
        decimal amount,
        bool bold = false
    )
    {
        column
            .Item()
            .Row(row =>
            {
                if (bold)
                {
                    row.RelativeItem().Text(label).Bold();

                    row.ConstantItem(150).AlignRight().Text($"₹{amount:N2}").Bold();
                }
                else
                {
                    row.RelativeItem().Text(label);

                    row.ConstantItem(150).AlignRight().Text($"₹{amount:N2}");
                }
            });
    }
}