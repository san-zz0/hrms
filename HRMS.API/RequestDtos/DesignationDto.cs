namespace HRMS.API.RequestDtos;

public class DesignationDto
{
    public string DesignationName { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
    public short DepartmentId { get; set; }
}
