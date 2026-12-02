namespace HRMS.API.RequestDtos;

public class EmployeeFilter
{
    public int? DepartmentId { get; set; }
    public int? DesignationId { get; set; }
    public bool? IsActive { get; set; }

    public DateOnly? JoiningDate { get; set; }
    public string? Search { get; set; }
    public string SortBy { get; set; } = "EmployeeId";
    public string SortDirection { get; set; } = "DESC";
    public int PageNumber { get; set; } = 1;
    public int PageSize { get; set; } = 10;
}
