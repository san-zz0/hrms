create database db_hrms;
use db_hrms;

-- Tables
CREATE TABLE Departments (
    DepartmentId SMALLINT IDENTITY PRIMARY KEY,
    DepartmentName NVARCHAR(50) NOT NULL UNIQUE,
    DepartmentHeadId INT,
    IsActive BIT DEFAULT 1
);

INSERT INTO 
    Departments (DepartmentName, DepartmentHeadId)
VALUES 
    ('IT', NULL), 
    ('HR', NULL), 
    ('Finance', NULL),
    ('Marketing', NULL)

CREATE TABLE Designations (
    DesignationId SMALLINT IDENTITY PRIMARY KEY,
    DesignationName NVARCHAR(50) NOT NULL,
    IsActive BIT DEFAULT 1,
    DepartmentId SMALLINT NOT NULL,

    CONSTRAINT UQ_Designation_Department 
        UNIQUE(DesignationName, DepartmentId),
    CONSTRAINT FK_Designations_Departments
        FOREIGN KEY (DepartmentId)
        REFERENCES Departments(DepartmentId)
);

INSERT INTO 
    Designations (DesignationName, DepartmentId) 
VALUES 
    ('Software Developer', 1), 
    ('Security Analyst', 1), 
    ('HR Executive', 2),
    ('Accountant', 3),
    ('Finance Manager', 3),
    ('Marketing Executive', 4);

CREATE SEQUENCE EmployeeCodeSequence START WITH 1 INCREMENT BY 1;

CREATE TABLE Employees (
    EmployeeId INT IDENTITY PRIMARY KEY,
    EmployeeCode VARCHAR(9) NOT NULL DEFAULT ('EMP' + RIGHT('000000' + CAST(NEXT VALUE FOR EmployeeCodeSequence AS VARCHAR(6)), 6)),
    EmployeeName NVARCHAR(50) NOT NULL,
    Email VARCHAR(50) NOT NULL UNIQUE,
    Phone VARCHAR(15),
    JoiningDate DATE NOT NULL,
    -- Salary DECIMAL(18, 2) NOT NULL,
    IsActive BIT DEFAULT 1,
    DesignationId SMALLINT NOT NULL,
    DepartmentId SMALLINT NOT NULL, -- Denormalised for dashboard JOIN

    CONSTRAINT FK_Employees_Departments 
        FOREIGN KEY (DepartmentId) 
        REFERENCES Departments(DepartmentId),
    CONSTRAINT FK_Employees_Designations
        FOREIGN KEY (DesignationId)
        REFERENCES Designations(DesignationId)
);

INSERT INTO 
    Employees (EmployeeName, Email, Phone, DesignationId, JoiningDate, DepartmentId) 
VALUES 
    ('Thushar', 'thushar@gmail.com', '9876543220', 6, '2023-01-10', 4), 
    ('Rahul Raj', 'rahul@company.com', '9876543211', 2, '2023-01-10'),
    ('Anjali Nair', 'anjali@company.com', '9876543212', 3, '2024-02-01'),
    ('Sneha Menon', 'sneha@company.com', '9876543213', 1, '2022-06-10'),
    ('Meera Das', 'meera@company.com', '9876543214', 2, '2024-01-15');

ALTER TABLE Departments ADD CONSTRAINT FK_Departments_Employees FOREIGN KEY (DepartmentHeadId) REFERENCES Employees(EmployeeId);

CREATE TABLE Roles (
    RoleId SMALLINT IDENTITY PRIMARY KEY,
    RoleName VARCHAR(50) NOT NULL UNIQUE,
);

INSERT INTO Roles
    (RoleName)
VALUES
    ('Admin'),
    ('HR'),
    ('Manager'),
    ('Employee');
    

CREATE TABLE Users (
    EmployeeId INT NOT NULL UNIQUE,
    UserId INT IDENTITY PRIMARY KEY,
    Username VARCHAR(50) NOT NULL UNIQUE,
    PasswordHash NVARCHAR(256) NOT NULL,

    CONSTRAINT FK_Users_Employees 
        FOREIGN KEY (EmployeeId) 
        REFERENCES Employees(EmployeeId)
);


INSERT INTO Users
(
    Username,
    PasswordHash
)
VALUES
('admin', '$2a$12$qEuDr.nUyDZLctUXp7qXMeq1vYYcxchjcAvLPmpGbQvNL6fglm9zO'); -- admin admin

CREATE TABLE UserRoles (
    UserId INT,
    RoleId SMALLINT,
    
    CONSTRAINT PK_UserRoles PRIMARY KEY (UserId, RoleId),
    CONSTRAINT FK_UserRoles_Users
        FOREIGN KEY (UserId)
        REFERENCES Users(UserId),
    CONSTRAINT FK_UserRoles_Roles
        FOREIGN KEY (RoleId)
        REFERENCES Roles(RoleId)
);

INSERT INTO UserRoles 
(
    UserId,
    RoleId
)
VALUES
(1, 1);

CREATE TABLE EmployeeAttendance (
    AttendanceId INT IDENTITY PRIMARY KEY,
    WorkDate DATE NOT NULL,
    CheckIn TIME,
    CheckOut TIME,
    WorkingMinutes AS DATEDIFF(MINUTE, CheckIn, CheckOut) PERSISTED,
    Status VARCHAR(15), -- Present Absent Halfday Leave Holiday
    EmployeeId INT NOT NULL,

    CONSTRAINT FK_Attendance_Employees
        FOREIGN KEY (EmployeeId)
        REFERENCES Employees(EmployeeId),
    CONSTRAINT UQ_Attendance_Employees
        UNIQUE (EmployeeId, WorkDate)
);

INSERT INTO EmployeeAttendance
(
    EmployeeId,
    WorkDate,
    CheckIn,
    CheckOut,
    [Status]
)
VALUES
(4, '2026-11-22', '10:08', NULL, 'Present'),
(2, '2026-11-19', '09:00', '12:00', 'Halfday')
-- a trigger for employee attendance at 6:00 pm :: Absent

CREATE TABLE LeaveTypes(
    LeaveTypeId TINYINT IDENTITY PRIMARY KEY,
    LeaveTypeName VARCHAR(20) NOT NULL UNIQUE,
    AnnualAllowance DECIMAL(5, 2) NOT NULL,
);

INSERT INTO LeaveTypes
(
    LeaveTypeName,
    AnnualAllowance
)
VALUES
('Casual Leave', 12),
('Sick Leave', 12),
('Earned Leave', 15);


CREATE TABLE LeaveRequests(
    LeaveId INT IDENTITY PRIMARY KEY,
    FromDate DATE NOT NULL,
    ToDate DATE NOT NULL,
    Reason NVARCHAR(500) NOT NULL,
    Status VARCHAR(15), -- Pending Approved Rejected
    ApprovedBy INT,
    ApprovedAt SMALLDATETIME, -- Seconds : 00
    Remarks NVARCHAR(500),
    EmployeeId INT NOT NULL,
    LeaveTypeId TINYINT NOT NULL,

    CONSTRAINT FK_LeaveRequests_Employees
        FOREIGN KEY (EmployeeId)
        REFERENCES Employees(EmployeeId),
    CONSTRAINT FK_LeaveRequests_LeaveTypes
        FOREIGN KEY (LeaveTypeId)
        REFERENCES LeaveTypes(LeaveTypeId),
    CONSTRAINT FK_LeaveRequests_Users
        FOREIGN KEY (ApprovedBy)
        -- REFERENCES Users(UserId),
        REFERENCES Employees(EmployeeId),
);

INSERT INTO LeaveRequests
(
    EmployeeId,
    LeaveTypeId,
    FromDate,
    ToDate,
    Reason,
    Status,
    ApprovedBy,
    ApprovedAt,
    Remarks
)
VALUES
(3, 3, '2026-12-05', '2026-12-17', 'Sleep leave', 'Pending', null, null, null),
(4, 1, '2026-11-20', '2026-11-21', 'Personal work', 'Rejected', 1, '2026-11-19 14:35:45', 'Insufficient staffing'),
(2, 3, '2026-11-25', '2026-11-27', 'Family function', 'Approved', 1, GETDATE(), 'Approved');


CREATE TABLE LeaveBalances(
    EmployeeId INT NOT NULL,
    LeaveTypeId TINYINT NOT NULL,
    [Year] SMALLINT NOT NULL,
    OpeningBalance DECIMAL(5,2)  NOT NULL DEFAULT 0,
    UsedDays DECIMAL(5,2) NOT NULL DEFAULT 0,
    AvailableDays DECIMAL(5,2) NOT NULL,

    CONSTRAINT PK_LeaveBalances
        PRIMARY KEY(EmployeeId, LeaveTypeId, [Year]),
    CONSTRAINT FK_LeaveBalances_Employees
        FOREIGN KEY (EmployeeId)
        REFERENCES Employees(EmployeeId),
    CONSTRAINT FK_LeaveBalances_LeaveTypes
        FOREIGN KEY (LeaveTypeId)
        REFERENCES LeaveTypes(LeaveTypeId),
);

INSERT INTO LeaveBalances
(
    EmployeeId,
    LeaveTypeId,
    [Year],
    OpeningBalance,
    UsedDays,
    AvailableDays
)
VALUES
(2, 3, 2026, 20, 3, 17);

-- Stored procedure with transaction for Leave approved and Balance update

CREATE TABLE SalaryStructures (
    SalaryStructureId INT PRIMARY KEY IDENTITY,
    EmployeeId INT NOT NULL,
    [Basic] DECIMAL(18,2)  NOT NULL,
    HRA DECIMAL(18,2) NOT NULL DEFAULT 0,
    Allowances DECIMAL(18,2)  NOT NULL DEFAULT 0,
    -- Deductions DECIMAL(18,2) NOT NULL DEFAULT 0,
    EffectiveFrom DATE NOT NULL,

    CONSTRAINT FK_SalaryStructures_Employees
        FOREIGN KEY (EmployeeId)
        REFERENCES Employees(EmployeeId),
);

-- Contains old and new salary records of the same employee. [Not updations]

INSERT INTO SalaryStructures
(
    EmployeeId,
    Basic,
    HRA,
    Allowances,
    EffectiveFrom
)
VALUES
(1, 40000, 16000, 9000, '2023-01-13'),
(2, 30000, 9000, 6000, '2023-01-10'),
(3, 20000, 6000, 4000, '2026-02-01'),
(4, 35000, 12000, 8000, '2026-06-10'),
(5, 18000, 5500, 4500, '2024-01-15');


CREATE TABLE Payroll (
    PayRollId INT IDENTITY PRIMARY KEY,
    EmployeeId INT NOT NULL,
    PayRollMonth TINYINT NOT NULL,
    PayRollYear SMALLINT NOT NULL,
    GrossSalary DECIMAL(18,2) NOT NULL, -- Gross = basic + hra + allowances
    TotalDeductions DECIMAL(18,2) NOT NULL DEFAULT 0, -- Tax, Unpaid leave etc
    NetSalary AS (GrossSalary - TotalDeductions) PERSISTED,
    Status VARCHAR(15), -- pending processed paid cancelled

    CONSTRAINT FK_Payroll_Employees
        FOREIGN KEY (EmployeeId)
        REFERENCES Employees(EmployeeId),
    CONSTRAINT UQ_Payroll_Employee_Month_Year
        UNIQUE(EmployeeId, PayRollMonth, PayRollYear)
    -- Payroll between 1 and 12, > 0 checks 
);

ALTER TABLE Payroll
ADD CONSTRAINT DF_Payroll_Status
DEFAULT 'pending' FOR Status;

ALTER TABLE Payroll
ADD CONSTRAINT CK_Payroll_Month
CHECK (PayRollMonth BETWEEN 1 AND 12);

ALTER TABLE Payroll
ADD CONSTRAINT CK_Payroll_Status
CHECK (Status IN ('pending', 'processed', 'paid', 'cancelled'));

ALTER TABLE SalaryStructures
ADD CONSTRAINT UQ_SalaryStructures_Employee_EffectiveFrom
UNIQUE(EmployeeId, EffectiveFrom);

go
CREATE PROCEDURE GeneratePayroll
    @Month TINYINT,
    @Year SMALLINT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    IF @Month NOT BETWEEN 1 AND 12
        THROW 50001, 'Invalid payroll month.', 1;

    DECLARE @PayrollDate DATE =
        DATEFROMPARTS(@Year, @Month, 1);

    BEGIN TRY
        BEGIN TRANSACTION;

        INSERT INTO Payroll
        (
            EmployeeId,
            PayRollMonth,
            PayRollYear,
            GrossSalary,
            TotalDeductions,
            Status
        )
        SELECT
            E.EmployeeId,
            @Month,
            @Year,
            S.Basic + S.HRA + S.Allowances,
            0,
            'pending'
        FROM Employees E

        CROSS APPLY
        (
            SELECT TOP 1
                SS.Basic,
                SS.HRA,
                SS.Allowances
            FROM SalaryStructures SS
            WHERE SS.EmployeeId = E.EmployeeId
              AND SS.EffectiveFrom <= EOMONTH(@PayrollDate)
            ORDER BY SS.EffectiveFrom DESC,
                     SS.SalaryStructureId DESC
        ) S

        WHERE E.IsActive = 1
          AND E.JoiningDate <= EOMONTH(@PayrollDate)

          AND NOT EXISTS
          (
              SELECT 1
              FROM Payroll P
              WHERE P.EmployeeId = E.EmployeeId
                AND P.PayRollMonth = @Month
                AND P.PayRollYear = @Year
          );

        DECLARE @GeneratedCount INT = @@ROWCOUNT;

        COMMIT TRANSACTION;

        SELECT @GeneratedCount AS GeneratedCount;

    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;

        THROW;
    END CATCH
END;
GO

ALTER TABLE Payroll
ADD PaidDate DATETIME NULL;
-- Also the payment id would be needed
-- cancel date, cancel reason

SELECT
            COUNT(DISTINCT EmployeeId) AS TotalEmployees,

            COALESCE(SUM(GrossSalary), 0) AS GrossSalary,

            COALESCE(SUM(TotalDeductions), 0) AS TotalDeductions,

            COALESCE(SUM(NetSalary), 0) AS NetSalary,

            COUNT(CASE WHEN Status = 'Pending' THEN 1 END) AS PendingCount,

            COUNT(CASE WHEN Status = 'Processed' THEN 1 END) AS ProcessedCount,

            COUNT(CASE WHEN Status = 'Paid' THEN 1 END) AS PaidCount,

            COUNT(CASE WHEN Status = 'Cancelled' THEN 1 END) AS CancelledCount

        FROM Payroll
        WHERE [Month] = 11 AND [Year] = 2026;

INSERT INTO Payroll
(
    EmployeeId,
    PayrollMonth,
    PayrollYear,
    GrossSalary,
    TotalDeductions, 
    Status
)
VALUES
(1, 11, 2026, 65000, 5000, 'Paid'),
(2, 11, 2026, 45000, 3500, 'Paid'),
(3, 11, 2026, 30000, 2000, 'Processed'),
(4, 11, 2026, 55000, 4500, 'Processed'),
(5, 11, 2026, 28000, 1500, 'Processed');

-- index
CREATE INDEX IX_Employees_DepartmentId ON Employees(DepartmentId);

-- QUERY WORK AREA
-- DASHBOARD
select * from EmployeeAttendance;
select COUNT(*) AS TotalEmployees from Employees;
select COUNT(*) AS TotalActiveEmployees from Employees WHERE IsActive = 1;
select COUNT(*) AS TotalEmployeesPresent from EmployeeAttendance WHERE [Status] NOT IN ('Absent', 'Leave') AND WorkDate = CAST(GETDATE() AS DATE);
select COUNT(*) AS TotalLeaveToday from LeaveRequests where [Status] = 'Approved' and ToDate > GETDATE();
select COUNT(*) AS TotalNewEmployeesThisMonth from Employees WHERE MONTH(JoiningDate) = MONTH(GETDATE()) AND YEAR(JoiningDate) = YEAR(GETDATE()); -- NOT INDEX FRIENDLY

/*
Percentage calculations [FRONTEND]
Active - Active/Total * 100
Present Today - Present/Active * 100
Leave - Leave/Total * 100
*/

SELECT d.DepartmentName, COUNT(EmployeeId) AS TotalEmployees from Employees e right join Departments d on e.DepartmentId = d.DepartmentId GROUP by d.DepartmentName ORDER BY TotalEmployees DESC;
SELECT WorkDate, COUNT(*) AS TotalEmployeesPresent from EmployeeAttendance WHERE WorkDate > '2026-11-16' AND [Status] NOT IN ('Absent', 'Leave') GROUP BY WorkDate;

-- EMPLOYEES
SELECT 
    EmployeeCode, 
    EmployeeName, 
    Email, 
    Phone, 
    JoiningDate,
    IsActive,
    DesignationId,
    DepartmentId
FROM Employees
WHERE
    DepartmentId = 1
    AND DesignationId = 2
    AND IsActive = 0
    AND JoiningDate > '2024-01-01'
    AND (
        EmployeeName LIKE '%%'
        OR EmployeeCode LIKE '%'
        OR Email LIKE '%%'
        OR Phone LIKE '%%'
    )
ORDER BY EmployeeId DESC -- EmployeeName, JoiningDate
OFFSET 0 ROWS FETCH NEXT 10 ROWS ONLY;

SELECT DepartmentId, DepartmentName FROM Departments ORDER BY DepartmentId;
SELECT D FROM Designations where DepartmentId = 1;

SELECT
    dep.DepartmentId AS departmentId,
    dep.DepartmentName AS departmentName,
    JSON_QUERY((
        SELECT
            des.DesignationId AS designationId,
            des.DesignationName AS designationName
        FROM Designations des
        WHERE des.DepartmentId = dep.DepartmentId
        FOR JSON PATH
    )) AS designations
FROM Departments dep
FOR JSON PATH;

-- DASHBOARD / Departments
SELECT
    d.DepartmentId,
    d.DepartmentName,
    COALESCE(ec.TotalEmployees, 0) AS TotalEmployees,
    e.EmployeeCode,
    e.EmployeeName,
    d.IsActive
FROM Departments d
LEFT JOIN Employees e
    ON d.DepartmentHeadId = e.EmployeeId
LEFT JOIN (
    SELECT DepartmentId, COUNT(*) AS TotalEmployees
    FROM Employees
    GROUP BY DepartmentId
) ec
    ON d.DepartmentId = ec.DepartmentId
ORDER BY ec.TotalEmployees DESC;

SELECT DesignationId, DesignationName, IsActive from Designations WHERE DepartmentId = 1; -- [Lazy load] -- Implemented via JSON in Designations Section Rather than this query.

----- ATTENDANCE -----
/* In the attendance table, do i need the 'Absent' status? What about filtering attendance records without employee id? Or should i create a trigger to insert into a table [AbsentEmployees(EmployeeId, WorkDate)] after workTime*/

-- LIST 
SELECT
    e.EmployeeCode, e.EmployeeName, ea.CheckIn, ea.CheckOut, ea.WorkingMinutes, ea.[Status]
FROM EmployeeAttendance ea
JOIN Employees e
    ON ea.EmployeeId = e.EmployeeId
JOIN Departments d
    ON e.DepartmentId = d.DepartmentId
WHERE 
    ea.WorkDate = '2026-11-22' -- Pass current date first
    -- AND ea.CheckIn > '9:30' -- Late arriving
    -- AND [Status] = 'HalfDay' -- Status filter PRESENT, HALFDAY
    -- AND d.DepartmentId = 1
ORDER BY ea.CheckIn DESC;

--- ABSENT 
SELECT e.EmployeeCode, e.EmployeeName FROM Employees e 
LEFT JOIN EmployeeAttendance ea ON e.EmployeeId = ea.EmployeeId AND ea.WorkDate = '2026-11-22' 
JOIN Departments d on e.DepartmentId = d.DepartmentId   
WHERE 
    e.IsActive = 1
    AND  e.JoiningDate <= '2026-11-22'
    -- AND d.DepartmentId = 4
    AND ea.AttendanceId IS NULL AND NOT EXISTS (
    SELECT 1
    FROM LeaveRequests lr
    WHERE lr.EmployeeId = e.EmployeeId
      AND lr.[Status] = 'Approved'
      AND '2026-11-22' BETWEEN lr.FromDate AND lr.ToDate
);

--- LEAVE 
SELECT e.EmployeeCode, e.EmployeeName FROM LeaveRequests lr JOIN Employees e ON lr.EmployeeId = e.EmployeeId WHERE [Status] = 'Approved' AND '2026-11-25' BETWEEN FromDate AND ToDate;

----------------------------- COMBINED
DECLARE @WorkDate DATE = '2026-11-22';
DECLARE @Status VARCHAR(20) = NULL;
DECLARE @DepartmentId INT = NULL;

DECLARE @PageNumber INT = 1;
DECLARE @PageSize INT = 10;

;WITH AttendanceData AS
(
    SELECT
        e.EmployeeId,
        e.EmployeeCode,
        e.EmployeeName,
        e.DepartmentId,
        d.DepartmentName,
        ea.CheckIn,
        ea.CheckOut,
        ea.WorkingMinutes,

        CASE
            WHEN EXISTS (
                SELECT 1
                FROM LeaveRequests lr
                WHERE lr.EmployeeId = e.EmployeeId
                  AND lr.[Status] = 'Approved'
                  AND @WorkDate BETWEEN lr.FromDate AND lr.ToDate
            ) THEN 'LEAVE'
            WHEN ea.AttendanceId IS NULL THEN 'ABSENT'
            WHEN ea.[Status] = 'HalfDay' THEN 'HALFDAY'
            WHEN CAST(ea.CheckIn AS TIME) > '09:30:00' THEN 'LATE'
            ELSE 'PRESENT'
        END AS EmployeeStatus
    FROM Employees e
    INNER JOIN Departments d
        ON d.DepartmentId = e.DepartmentId
    LEFT JOIN EmployeeAttendance ea
        ON ea.EmployeeId = e.EmployeeId
        AND ea.WorkDate = @WorkDate
    WHERE
        e.IsActive = 1
        AND e.JoiningDate <= @WorkDate
)
SELECT
    EmployeeId,
    EmployeeCode,
    EmployeeName,
    DepartmentName,
    CheckIn,
    CheckOut,
    WorkingMinutes,
    EmployeeStatus
FROM AttendanceData
WHERE
    EmployeeStatus = COALESCE(@Status, EmployeeStatus)
    AND (@DepartmentId IS NULL OR DepartmentId = @DepartmentId)
    AND (
        @Status IS NOT NULL
        OR EmployeeStatus IN ('PRESENT', 'LATE', 'HALFDAY')
    )
ORDER BY CheckIn DESC, EmployeeId DESC
OFFSET (@PageNumber - 1) * @PageSize ROWS
FETCH NEXT @PageSize ROWS ONLY;

-- DEPARTMENT WISE [TODAY] 
SELECT
    d.departmentId,
    d.DepartmentName,
    COUNT(ea.EmployeeId) AS TotalEmployeesPresent,
    COUNT(CASE WHEN e.IsActive = 1 THEN e.EmployeeId END) AS TotalActiveEmployees
FROM Departments d
LEFT JOIN Employees e
    ON d.DepartmentId = e.DepartmentId
LEFT JOIN EmployeeAttendance ea
    ON e.EmployeeId = ea.EmployeeId
    AND ea.WorkDate = CAST(GETDATE() AS DATE)
    AND ea.[Status] IN ('Present', 'HalfDay')
GROUP BY
    d.DepartmentName, d.DepartmentId

----- INDIVIDUAL EMPLOYEE CONTROL -----
-- Basic fetch
SELECT e.EmployeeCode, e.EmployeeName, dep.DepartmentName, des.DesignationName, e.Email, e.Phone, e.JoiningDate, e.IsActive FROM Employees e
JOIN Designations des ON e.DesignationId = des.DesignationId
JOIN Departments dep ON dep.DepartmentId = des.DepartmentId
WHERE EmployeeId = 2; -- ✅

-- Roles fetching of an employee
SELECT RoleName FROM Users u JOIN UserRoles ur on u.UserId = ur.UserId JOIN Roles r on r.RoleId = ur.RoleId WHERE EmployeeId = 2; -- ✅

-- Employee Attendance
DECLARE @PageNumber INT = 1;
DECLARE @PageSize INT = 10;
DECLARE @EmployeeId INT = 2;

SELECT
    t.WorkDate,
    ea.CheckIn,
    ea.CheckOut,
    ea.WorkingMinutes,
    CASE
        WHEN lr.EmployeeId IS NOT NULL THEN 'Leave'
        WHEN ea.EmployeeId IS NOT NULL THEN ea.[Status]
        ELSE 'Absent'
    END AS [Status]
FROM
(
    SELECT
        DATEADD(
            DAY,
            -((@PageNumber - 1) * @PageSize + n),
            CAST(GETDATE() AS DATE)
        ) AS WorkDate
    FROM (VALUES
        (0),(1),(2),(3),(4),
        (5),(6),(7),(8),(9)
    ) AS Numbers(n)
) t
LEFT JOIN EmployeeAttendance ea
    ON t.WorkDate = ea.WorkDate
    AND ea.EmployeeId = @EmployeeId
LEFT JOIN LeaveRequests lr
    ON t.WorkDate BETWEEN lr.FromDate AND lr.ToDate
    AND lr.EmployeeId = @EmployeeId
    AND lr.[Status] = 'Approved'
ORDER BY t.WorkDate DESC; -- ✅

-- Leave Request list for a particular employee
-- ❌
SELECT
    lr.LeaveId , lt.LeaveTypeName, lr.FromDate, lr.ToDate, lr.Reason, lr.[Status], approver.EmployeeName as ApprovedBy, lr.Remarks
FROM LeaveRequests lr 
JOIN LeaveTypes lt ON lt.LeaveTypeId = lr.LeaveTypeId
LEFT JOIN Employees approver ON lr.ApprovedBy = approver.EmployeeId
WHERE lr.EmployeeId = 2
ORDER BY lr.LeaveId DESC; -- With filters, pagination ✅


---- For an employee, how much balance for each leave type
DECLARE @EmployeeId INT = 3;
DECLARE @Year SMALLINT = YEAR(GETDATE());

SELECT
    LT.LeaveTypeId,
    LT.LeaveTypeName,
    LT.AnnualAllowance,
    ISNULL(LB.OpeningBalance, LT.AnnualAllowance) AS OpeningBalance,
    ISNULL(LB.UsedDays, 0) AS UsedDays,
    ISNULL(LB.AvailableDays, LT.AnnualAllowance) AS AvailableDays
FROM LeaveTypes LT
LEFT JOIN LeaveBalances LB
    ON LB.LeaveTypeId = LT.LeaveTypeId
    AND LB.EmployeeId = @EmployeeId
    AND LB.[Year] = @Year
ORDER BY LT.LeaveTypeName; --✅

-- Cancel a pending leave.
DELETE FROM LeaveRequests WHERE LeaveId = 7 AND [Status] = 'Pending';

--#region OTP

CREATE TABLE EmailOtp
(
    Id BIGINT IDENTITY(1,1) PRIMARY KEY,
    Email NVARCHAR(256) NOT NULL,
    OtpHash VARCHAR(64) NOT NULL,
    ExpiryTime DATETIME2 NOT NULL,
    Attempts INT NOT NULL DEFAULT 0,
    IsVerified BIT NOT NULL DEFAULT 0,
    CreatedAt DATETIME2 NOT NULL
        DEFAULT SYSUTCDATETIME()
);

CREATE INDEX IX_EmailOtp_Email
ON EmailOtp(Email);

--#endregion

---- 2026-11-25
-- GET LEAVE REQUESTS
SELECT
    lr.LeaveId ,e.EmployeeCode, e.EmployeeName, d.DepartmentName, lt.LeaveTypeName, lr.FromDate, lr.ToDate, lr.Reason, lr.[Status], approver.EmployeeId,approver.EmployeeName, lr.Remarks
FROM LeaveRequests lr 
JOIN Employees e ON lr.EmployeeId = e.EmployeeId
JOIN LeaveTypes lt ON lt.LeaveTypeId = lr.LeaveTypeId
JOIN Departments d ON d.DepartmentId = e.DepartmentId
LEFT JOIN Employees approver ON lr.ApprovedBy = approver.EmployeeId 
-- WHERE
-- lr.[Status] = 'Rejected'; -- Approved | Rejected | Pending
-- d.DepartmentId = 1
-- Date range filter
-- Pagination ✅

select * from users;
go
CREATE OR ALTER PROCEDURE ApproveLeaveRequest
(
    @LeaveId INT,
    @ApprovedBy INT,
    @Remarks NVARCHAR(500) = NULL
)
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    DECLARE
        @EmployeeId INT,
        @LeaveTypeId TINYINT,
        @LeaveYear SMALLINT,
        @LeaveDays DECIMAL(5,2);

    BEGIN TRY
        BEGIN TRANSACTION;

        -- 1. Get pending leave request and calculate leave days
        SELECT
            @EmployeeId = EmployeeId,
            @LeaveTypeId = LeaveTypeId,
            @LeaveYear = YEAR(FromDate),
            @LeaveDays = DATEDIFF(DAY, FromDate, ToDate) + 1
        FROM LeaveRequests WITH (UPDLOCK, HOLDLOCK)
        WHERE LeaveId = @LeaveId
          AND Status = 'Pending'
          AND YEAR(FromDate) = YEAR(ToDate)
          AND FromDate IS NOT NULL
          AND ToDate IS NOT NULL;

        IF @EmployeeId IS NULL
        BEGIN
            THROW 50001,
                'Invalid, already processed, or multi-year leave request.',
                1;
        END;

        -- 2. Validate leave days
        IF @LeaveDays IS NULL OR @LeaveDays <= 0
        BEGIN
            THROW 50002, 'Invalid leave days.', 1;
        END;

        -- 3. Initialize balance if it doesn't exist
        IF NOT EXISTS
        (
            SELECT 1
            FROM LeaveBalances WITH (UPDLOCK, HOLDLOCK)
            WHERE EmployeeId = @EmployeeId
              AND LeaveTypeId = @LeaveTypeId
              AND [Year] = @LeaveYear
        )
        BEGIN
            INSERT INTO LeaveBalances
            (
                EmployeeId,
                LeaveTypeId,
                [Year],
                OpeningBalance,
                UsedDays,
                AvailableDays
            )
            SELECT
                @EmployeeId,
                @LeaveTypeId,
                @LeaveYear,
                AnnualAllowance,
                0,
                AnnualAllowance
            FROM LeaveTypes
            WHERE LeaveTypeId = @LeaveTypeId;

            IF @@ROWCOUNT = 0
            BEGIN
                THROW 50005, 'Leave type not found.', 1;
            END;
        END;

        -- 4. Deduct leave balance
        UPDATE LeaveBalances
        SET
            UsedDays = UsedDays + @LeaveDays,
            AvailableDays = AvailableDays - @LeaveDays
        WHERE EmployeeId = @EmployeeId
          AND LeaveTypeId = @LeaveTypeId
          AND [Year] = @LeaveYear
          AND AvailableDays >= @LeaveDays;

        IF @@ROWCOUNT = 0
        BEGIN
            THROW 50003,
                'Insufficient leave balance.',
                1;
        END;

        -- 5. Approve leave request
        UPDATE LeaveRequests
        SET
            Status = 'Approved',
            ApprovedBy = @ApprovedBy,
            ApprovedAt = GETDATE(),
            Remarks = @Remarks
        WHERE LeaveId = @LeaveId
          AND Status = 'Pending';

        IF @@ROWCOUNT = 0
        BEGIN
            THROW 50004,
                'Leave request could not be approved.',
                1;
        END;

        COMMIT TRANSACTION;

    END TRY
    BEGIN CATCH

        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;

        THROW;

    END CATCH
END;
GO

-- Example
-- EXEC ApproveLeaveRequest
--     @LeaveId = 7,
--     @ApprovedBy = 12,
--     -- @LeaveDays = 20,
--     @Remarks = 'Approved 3.'; ✅

-- Reject request
UPDATE LeaveRequests
SET
    Status = 'Rejected',
    ApprovedBy = @ApprovedBy,
    ApprovedAt = GETDATE(),
    Remarks = @Remarks
WHERE LeaveId = @LeaveId
  AND Status = 'Pending'; -- ✅

-- Total pending
SELECT COUNT(LeaveId) AS TotalPendingLeaveRequests FROM LeaveRequests Where [Status]='Pending'; --✅

--- Salary structures 
-- CREATE TABLE SalaryStructures (
--     SalaryStructureId INT PRIMARY KEY IDENTITY,
--     EmployeeId INT NOT NULL,
--     [Basic] DECIMAL(18,2)  NOT NULL,
--     HRA DECIMAL(18,2) NOT NULL DEFAULT 0,
--     Allowances DECIMAL(18,2)  NOT NULL DEFAULT 0,
--     -- Deductions DECIMAL(18,2) NOT NULL DEFAULT 0,
--     EffectiveFrom DATE NOT NULL,

--     CONSTRAINT FK_SalaryStructures_Employees
--         FOREIGN KEY (EmployeeId)
--         REFERENCES Employees(EmployeeId),
-- );

SELECT
    e.EmployeeId,
    e.EmployeeCode,
    e.EmployeeName,
    e.Email,
    e.Phone,
    e.JoiningDate,
    e.IsActive,
    e.DesignationId,
    e.DepartmentId,

    s.SalaryStructureId,
    s.Basic,
    s.HRA,
    s.Allowances,
    s.EffectiveFrom,

    (s.Basic + s.HRA + s.Allowances) AS GrossSalary

FROM Employees e

OUTER APPLY
(
    SELECT TOP 1
        SalaryStructureId,
        Basic,
        HRA,
        Allowances,
        EffectiveFrom
    FROM SalaryStructures
    WHERE EmployeeId = e.EmployeeId
    ORDER BY EffectiveFrom DESC, SalaryStructureId DESC
) s

select * from SalaryStructures;

SELECT s.SalaryStructureId, e.EmployeeId, e.EmployeeCode, e.EmployeeName, s.Basic, s.HRA, s.Allowances, s.EffectiveFrom FROM SalaryStructures s left JOIN Employees e ON e.EmployeeId = s.EmployeeId;

-- Adding an employee require to add the salary structures ✅
-- update an existing salary structures ✅
-- delete. [you can if there are multiple salary strucures] ✅
-- We can also insert new salary structures ✅
-- When an employee is deleted, the salary structures will also be removed. DELETE CASCADE NOT RECOMMENDED.
-- In read, join it. ✅

-- Salary history for a particular employee
select SalaryStructureId, Basic, HRA, Allowances, EffectiveFrom from SalaryStructures where EmployeeId = 15 ORDER BY EffectiveFrom DESC;

-- Total montly salary expense
-- Avergae employee salary
-- Highest salary, Lowest salary
-- Department wise salart expense

SELECT
    SUM(s.Basic + s.HRA + s.Allowances) AS TotalMonthlySalaryExpense
FROM Employees e
CROSS APPLY
(
    SELECT TOP 1 Basic, HRA, Allowances
    FROM SalaryStructures
    WHERE EmployeeId = e.EmployeeId
    ORDER BY EffectiveFrom DESC, SalaryStructureId DESC
) s
WHERE e.IsActive = 1;

WITH LatestSalary AS
(
    SELECT *,
        ROW_NUMBER() OVER (
            PARTITION BY EmployeeId
            ORDER BY EffectiveFrom DESC, SalaryStructureId DESC
        ) AS rn
    FROM SalaryStructures
    WHERE EffectiveFrom <= CAST(GETDATE() AS DATE)
)
SELECT
    SUM(Basic + HRA + Allowances) AS TotalMonthlySalary
FROM LatestSalary ls
INNER JOIN Employees e
    ON ls.EmployeeId = e.EmployeeId
WHERE ls.rn = 1
  AND e.IsActive = 1;


WITH LatestSalary AS
(
    SELECT *,
        ROW_NUMBER() OVER (
            PARTITION BY EmployeeId
            ORDER BY EffectiveFrom DESC, SalaryStructureId DESC
        ) AS rn
    FROM SalaryStructures
    WHERE EffectiveFrom <= CAST(GETDATE() AS DATE)
)
SELECT
    AVG(Basic + HRA + Allowances) AS AverageSalary
FROM LatestSalary ls
INNER JOIN Employees e
    ON ls.EmployeeId = e.EmployeeId
WHERE ls.rn = 1
  AND e.IsActive = 1;


WITH LatestSalary AS
(
    SELECT *,
        ROW_NUMBER() OVER (
            PARTITION BY EmployeeId
            ORDER BY EffectiveFrom DESC, SalaryStructureId DESC
        ) AS rn
    FROM SalaryStructures
    WHERE EffectiveFrom <= CAST(GETDATE() AS DATE)
)
SELECT
    MAX(Basic + HRA + Allowances) AS HighestSalary,
    MIN(Basic + HRA + Allowances) AS LowestSalary
FROM LatestSalary ls
INNER JOIN Employees e
    ON ls.EmployeeId = e.EmployeeId
WHERE ls.rn = 1
  AND e.IsActive = 1;

WITH LatestSalary AS
(
    SELECT *,
        ROW_NUMBER() OVER (
            PARTITION BY EmployeeId
            ORDER BY EffectiveFrom DESC, SalaryStructureId DESC
        ) AS rn
    FROM SalaryStructures
    WHERE EffectiveFrom <= CAST(GETDATE() AS DATE)
)
SELECT
    d.DepartmentName,
    COUNT(e.EmployeeId) AS EmployeeCount,
    SUM(ls.Basic + ls.HRA + ls.Allowances) AS TotalSalary
FROM LatestSalary ls
INNER JOIN Employees e
    ON ls.EmployeeId = e.EmployeeId
INNER JOIN Departments d
    ON e.DepartmentId = d.DepartmentId
WHERE ls.rn = 1
  AND e.IsActive = 1
GROUP BY d.DepartmentName
ORDER BY TotalSalary DESC;

WITH SalaryHistory AS
(
    SELECT
        e.EmployeeName,
        s.EmployeeId,
        s.EffectiveFrom,
        s.Basic + s.HRA + s.Allowances AS GrossSalary,

        LAG(s.Basic + s.HRA + s.Allowances)
        OVER (
            PARTITION BY s.EmployeeId
            ORDER BY s.EffectiveFrom, s.SalaryStructureId
        ) AS PreviousSalary

    FROM SalaryStructures s
    INNER JOIN Employees e
        ON s.EmployeeId = e.EmployeeId
)
SELECT
    EmployeeName,
    EffectiveFrom,
    PreviousSalary,
    GrossSalary,
    GrossSalary - PreviousSalary AS SalaryDifference,
    CAST(
        (GrossSalary - PreviousSalary) * 100.0 /
        NULLIF(PreviousSalary, 0)
        AS DECIMAL(10,2)
    ) AS IncrementPercentage
FROM SalaryHistory
WHERE PreviousSalary IS NOT NULL
ORDER BY EffectiveFrom DESC;

-- employees who don't have any salary record

SELECT
    YEAR(JoiningDate) AS JoiningYear,
    COUNT(*) AS EmployeeCount
FROM Employees
GROUP BY YEAR(JoiningDate)
ORDER BY JoiningYear;


----
GO
CREATE PROCEDURE CreateEmployee
    @EmployeeName VARCHAR(50),
    @Email VARCHAR(50),
    @Phone VARCHAR(15),
    @JoiningDate DATE,
    @IsActive BIT,
    @DesignationId INT,
    @Basic DECIMAL(18,2),
    @HRA DECIMAL(18,2),
    @Allowances DECIMAL(18,2),
    @EffectiveFrom DATE
AS
BEGIN
    SET NOCOUNT ON;

    BEGIN TRY
        BEGIN TRANSACTION;

        DECLARE @EmployeeId INT;

        INSERT INTO Employees
        (
            EmployeeName,
            Email,
            Phone,
            JoiningDate,
            IsActive,
            DesignationId,
            DepartmentId
        )
        VALUES
        (
            @EmployeeName,
            @Email,
            @Phone,
            @JoiningDate,
            @IsActive,
            @DesignationId,
            (
                SELECT DepartmentId
                FROM Designations
                WHERE DesignationId = @DesignationId
            )
        );

        SET @EmployeeId = SCOPE_IDENTITY();

        INSERT INTO SalaryStructures
        (
            EmployeeId,
            [Basic],
            HRA,
            Allowances,
            EffectiveFrom
        )
        VALUES
        (
            @EmployeeId,
            @Basic,
            @HRA,
            @Allowances,
            @EffectiveFrom
        );

        COMMIT TRANSACTION;

        SELECT @EmployeeId AS EmployeeId;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;

        THROW;
    END CATCH
END;

/* refactor */
SELECT
                    (SELECT COUNT(*) FROM Employees)
                        AS TotalEmployees,
                    (SELECT COUNT(*) FROM Employees WHERE IsActive = 1)
                        AS TotalActiveEmployees,
                    (SELECT COUNT(*) FROM EmployeeAttendance WHERE [Status] NOT IN ('Absent', 'Leave') AND WorkDate = CAST(GETDATE() AS DATE))
                        AS TotalEmployeesPresent,
                    (SELECT COUNT(*) FROM LeaveRequests WHERE [Status] = 'Approved' AND ToDate > GETDATE())
                        AS TotalLeaveToday,
                    (SELECT COUNT(*) FROM Employees WHERE MONTH(JoiningDate) = MONTH(GETDATE()) AND YEAR(JoiningDate) = YEAR(GETDATE()))
                        AS TotalNewEmployeesThisMonth;

                SELECT
                    d.DepartmentName,
                    COUNT(EmployeeId) AS TotalEmployees
                FROM Employees e
                RIGHT JOIN Departments d
                    ON e.DepartmentId = d.DepartmentId
                GROUP BY d.DepartmentName
                ORDER BY TotalEmployees DESC;

                SELECT
                    WorkDate,
                    COUNT(*) AS TotalEmployeesPresent
                FROM EmployeeAttendance
                WHERE WorkDate > '2026-11-23'
                    AND [Status] NOT IN ('Absent', 'Leave')
                GROUP BY WorkDate
                ORDER BY WorkDate;



WITH LatestSalary AS
        (
            SELECT
                ss.SalaryStructureId,
                ss.EmployeeId,
                ss.Basic,
                ss.HRA,
                ss.Allowances,
                ss.EffectiveFrom,
                ROW_NUMBER() OVER (
                    PARTITION BY ss.EmployeeId
                    ORDER BY ss.EffectiveFrom DESC, ss.SalaryStructureId DESC
                ) AS RowNum
            FROM SalaryStructures ss
        )
        SELECT
            ls.SalaryStructureId,
            e.EmployeeCode,
            e.EmployeeName,
            e.DesignationId,
            e.DepartmentId,
            ls.Basic,
            ls.HRA,
            ls.Allowances,
            ls.EffectiveFrom
        FROM LatestSalary ls
        INNER JOIN Employees e
            ON ls.EmployeeId = 15
        WHERE ls.RowNum = 1
        ORDER BY ls.EffectiveFrom DESC;