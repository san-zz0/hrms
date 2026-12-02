import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import {
  UserRound,
  BriefcaseBusiness,
  CalendarDays,
  Wallet,
  IndianRupee,
  Clock3,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ArrowUpRight,
  LogOut,
  Building2,
  Mail,
  Phone,
  CreditCard,
  CalendarCheck,
  CalendarClock,
  FileText,
  Plus,
  Trash2,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Banknote,
  TrendingUp,
  CircleDollarSign,
  Timer,
  ShieldCheck,
} from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import api from "../API/axios";

// ==================================================
// INITIAL VALUES
// ==================================================

const initialLeaveFilters = {
  Status: "",
  LeaveTypeId: "",
  FromDate: "",
  ToDate: "",
  PageNumber: 1,
  PageSize: 10,
};

const initialLeaveForm = {
  fromDate: "",
  toDate: "",
  reason: "",
  leaveTypeId: "",
};

// ==================================================
// HELPERS
// ==================================================

const formatDate = (date) => {
  if (!date) return "—";

  const value = String(date).split("T")[0];
  const parts = value.split("-");

  if (parts.length === 3) {
    const parsed = new Date(
      Number(parts[0]),
      Number(parts[1]) - 1,
      Number(parts[2]),
    );

    return parsed.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  return "—";
};

const formatTime = (time) => {
  if (!time) return "—";

  const value = String(time).trim();

  const match = value.match(/^(\d{1,2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?$/);

  if (match) {
    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    const seconds = Number(match[3] || 0);

    if (hours > 23 || minutes > 59 || seconds > 59) {
      return "—";
    }

    return new Date(2000, 0, 1, hours, minutes, seconds).toLocaleTimeString(
      "en-IN",
      {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      },
    );
  }

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount || 0);

const formatPayrollMonth = (month, year) => {
  if (!month || !year) return "—";

  return new Date(year, month - 1).toLocaleDateString("en-IN", {
    month: "short",
    year: "numeric",
  });
};

const formatWorkingMinutes = (minutes) => {
  if (minutes == null) return "—";

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  return `${hours}h ${remainingMinutes}m`;
};

const getToday = () => {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;

  return new Date(now.getTime() - offset).toISOString().split("T")[0];
};

// ==================================================
// REUSABLE UI
// ==================================================

const StatusBadge = ({ status }) => {
  const normalized = status?.toUpperCase();

  const styles = {
    APPROVED: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    REJECTED: "bg-red-50 text-red-600 ring-red-100",
    PENDING: "bg-amber-50 text-amber-700 ring-amber-100",
    PRESENT: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    ABSENT: "bg-red-50 text-red-600 ring-red-100",
    LATE: "bg-amber-50 text-amber-700 ring-amber-100",
    HALF_DAY: "bg-orange-50 text-orange-700 ring-orange-100",
    HALFDAY: "bg-orange-50 text-orange-700 ring-orange-100",
    PAID: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    ACTIVE: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    INACTIVE: "bg-red-50 text-red-600 ring-red-100",
    LEAVE: "bg-violet-50 text-violet-700 ring-violet-100",
  };

  return (
    <span
      className={`inline-flex items-center rounded-md px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ring-1 ring-inset ${
        styles[normalized] || "bg-slate-100 text-slate-600 ring-slate-200"
      }`}
    >
      {status || "—"}
    </span>
  );
};

const SectionHeading = ({ title, description, icon: Icon, action }) => (
  <div className="flex items-center justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3">
      {Icon && (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
          <Icon size={17} />
        </div>
      )}

      <div className="min-w-0">
        <h2 className="truncate text-sm font-bold text-slate-800">{title}</h2>
        {description && (
          <p className="mt-0.5 text-[11px] text-slate-400">{description}</p>
        )}
      </div>
    </div>

    {action}
  </div>
);

const Panel = ({ children, className = "" }) => (
  <div
    className={`min-w-0 overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-[0_2px_10px_rgba(15,23,42,0.035)] ${className}`}
  >
    {children}
  </div>
);

const PanelHeader = ({ children, className = "" }) => (
  <div
    className={`flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5 ${className}`}
  >
    {children}
  </div>
);

const Message = ({ loading, error, empty }) => {
  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 p-8 text-xs text-slate-400">
        <RefreshCw size={14} className="animate-spin" />
        Loading data...
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center gap-2 p-8 text-xs text-red-500">
        <AlertCircle size={15} />
        {error}
      </div>
    );
  }

  if (empty) {
    return (
      <div className="p-8 text-center text-xs text-slate-400">{empty}</div>
    );
  }

  return null;
};

const SummaryCard = ({
  label,
  value,
  subtitle,
  icon: Icon,
  color = "indigo",
}) => {
  const colors = {
    indigo: "bg-indigo-50 text-indigo-600",
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    violet: "bg-violet-50 text-violet-600",
    blue: "bg-blue-50 text-blue-600",
  };

  return (
    <div className="group rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_8px_rgba(15,23,42,0.025)] transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            {label}
          </p>

          <h3 className="mt-2 truncate text-xl font-bold tracking-tight text-slate-800">
            {value}
          </h3>
        </div>

        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${colors[color]}`}
        >
          <Icon size={18} />
        </div>
      </div>

      <p className="mt-2 truncate text-[10px] text-slate-400">{subtitle}</p>
    </div>
  );
};

const TableHead = ({ children }) => (
  <th className="whitespace-nowrap px-4 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-slate-400">
    {children}
  </th>
);

const TableCell = ({ children, className = "" }) => (
  <td
    className={`whitespace-nowrap px-4 py-3 text-xs text-slate-600 ${className}`}
  >
    {children}
  </td>
);

const Pagination = ({ pageNumber, totalPages, onPageChange, loading }) => (
  <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-4 py-3">
    <p className="text-[10px] text-slate-400">
      Page <span className="font-bold text-slate-700">{pageNumber}</span> of{" "}
      {totalPages || 1}
    </p>

    <div className="flex gap-1.5">
      <button
        type="button"
        disabled={pageNumber <= 1 || loading}
        onClick={() => onPageChange(pageNumber - 1)}
        className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-50 disabled:opacity-30"
      >
        <ChevronLeft size={15} />
      </button>

      <button
        type="button"
        disabled={pageNumber >= totalPages || loading}
        onClick={() => onPageChange(pageNumber + 1)}
        className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-50 disabled:opacity-30"
      >
        <ChevronRight size={15} />
      </button>
    </div>
  </div>
);

// ==================================================
// EMPLOYEE DETAILS
// ==================================================

const EmployeeDetails = () => {
  const navigate = useNavigate();

  // ------------------------------------------------
  // State
  // ------------------------------------------------

  const [employee, setEmployee] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [salaryStructures, setSalaryStructures] = useState([]);
  const [payrolls, setPayrolls] = useState([]);
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [leaveBalances, setLeaveBalances] = useState([]);
  const [leaveTypes, setLeaveTypes] = useState([]);

  const [profileLoading, setProfileLoading] = useState(true);
  const [attendanceLoading, setAttendanceLoading] = useState(true);
  const [salaryLoading, setSalaryLoading] = useState(true);
  const [payrollLoading, setPayrollLoading] = useState(true);
  const [leaveLoading, setLeaveLoading] = useState(true);
  const [balanceLoading, setBalanceLoading] = useState(true);
  const [leaveTypesLoading, setLeaveTypesLoading] = useState(true);

  const [profileError, setProfileError] = useState("");
  const [attendanceError, setAttendanceError] = useState("");
  const [salaryError, setSalaryError] = useState("");
  const [payrollError, setPayrollError] = useState("");
  const [leaveError, setLeaveError] = useState("");
  const [balanceError, setBalanceError] = useState("");

  const [attendancePage, setAttendancePage] = useState(1);
  const attendancePageSize = 10;

  const [leavePagination, setLeavePagination] = useState({
    totalRecords: 0,
    pageNumber: 1,
    pageSize: 10,
    totalPages: 0,
  });

  const [leaveFilters, setLeaveFilters] = useState({
    ...initialLeaveFilters,
  });

  const [leaveForm, setLeaveForm] = useState({
    ...initialLeaveForm,
  });

  const [applyLeaveLoading, setApplyLeaveLoading] = useState(false);
  const [applyLeaveMessage, setApplyLeaveMessage] = useState({
    type: "",
    text: "",
  });

  const [attendanceActionLoading, setAttendanceActionLoading] = useState(false);

  const [attendanceActionMessage, setAttendanceActionMessage] = useState({
    type: "",
    text: "",
  });

  const [selectedLeave, setSelectedLeave] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const [attendanceRefresh, setAttendanceRefresh] = useState(0);
  const [leaveRefresh, setLeaveRefresh] = useState(0);
  const [balanceRefresh, setBalanceRefresh] = useState(0);

  // ------------------------------------------------
  // Fetch employee profile
  // ------------------------------------------------

  useEffect(() => {
    const controller = new AbortController();

    const fetchEmployee = async () => {
      try {
        setProfileLoading(true);
        setProfileError("");

        const response = await api.get("/Employees/details/employee", {
          signal: controller.signal,
        });

        setEmployee(response.data);
      } catch (err) {
        if (err.code === "ERR_CANCELED") return;

        console.error("Employee details error:", err);
        setProfileError(
          err.response?.data?.message || "Failed to load employee details.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setProfileLoading(false);
        }
      }
    };

    fetchEmployee();

    return () => controller.abort();
  }, []);

  // ------------------------------------------------
  // Fetch attendance
  // ------------------------------------------------

  useEffect(() => {
    const controller = new AbortController();

    const fetchAttendance = async () => {
      try {
        setAttendanceLoading(true);
        setAttendanceError("");

        const response = await api.get("/EmployeeAttendance/employee", {
          params: {
            pageNumber: attendancePage,
            pageSize: attendancePageSize,
          },
          signal: controller.signal,
        });

        setAttendance(response.data || []);
      } catch (err) {
        if (err.code === "ERR_CANCELED") return;

        console.error("Attendance error:", err);
        setAttendanceError("Failed to load attendance records.");
      } finally {
        if (!controller.signal.aborted) {
          setAttendanceLoading(false);
        }
      }
    };

    fetchAttendance();

    return () => controller.abort();
  }, [attendancePage, attendanceRefresh]);

  // ------------------------------------------------
  // Fetch salary structures
  // ------------------------------------------------

  useEffect(() => {
    const controller = new AbortController();

    const fetchSalary = async () => {
      try {
        setSalaryLoading(true);
        setSalaryError("");

        const response = await api.get("/Employees/salary-structure/employee", {
          signal: controller.signal,
        });

        setSalaryStructures(response.data || []);
      } catch (err) {
        if (err.code === "ERR_CANCELED") return;

        console.error("Salary structure error:", err);

        if (err.response?.status === 404) {
          setSalaryStructures([]);
        } else {
          setSalaryError("Failed to load salary structure.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setSalaryLoading(false);
        }
      }
    };

    fetchSalary();

    return () => controller.abort();
  }, []);

  // ------------------------------------------------
  // Fetch payroll
  // ------------------------------------------------

  useEffect(() => {
    const controller = new AbortController();

    const fetchPayrolls = async () => {
      try {
        setPayrollLoading(true);
        setPayrollError("");

        const response = await api.get("/Payroll/GetPayrollByEmployee", {
          signal: controller.signal,
        });

        setPayrolls(response.data || []);
      } catch (err) {
        if (err.code === "ERR_CANCELED") return;

        console.error("Payroll error:", err);

        if (err.response?.status === 404) {
          setPayrolls([]);
        } else {
          setPayrollError("Failed to load payroll records.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setPayrollLoading(false);
        }
      }
    };

    fetchPayrolls();

    return () => controller.abort();
  }, []);

  // ------------------------------------------------
  // Fetch leave requests
  // ------------------------------------------------

  useEffect(() => {
    const controller = new AbortController();

    const fetchLeaves = async () => {
      try {
        setLeaveLoading(true);
        setLeaveError("");

        const params = Object.fromEntries(
          Object.entries(leaveFilters).filter(
            ([, value]) =>
              value !== "" && value !== null && value !== undefined,
          ),
        );

        const response = await api.get("/Leave/employee", {
          params,
          signal: controller.signal,
        });

        const data = response.data;

        setLeaveRequests(data.items || []);

        setLeavePagination({
          totalRecords: data.totalRecords ?? 0,
          pageNumber: data.pageNumber ?? leaveFilters.PageNumber,
          pageSize: data.pageSize ?? leaveFilters.PageSize,
          totalPages: data.totalPages ?? 0,
        });
      } catch (err) {
        if (err.code === "ERR_CANCELED") return;

        console.error("Employee leaves error:", err);
        setLeaveError("Failed to load leave requests.");
      } finally {
        if (!controller.signal.aborted) {
          setLeaveLoading(false);
        }
      }
    };

    fetchLeaves();

    return () => controller.abort();
  }, [leaveFilters, leaveRefresh]);

  // ------------------------------------------------
  // Fetch leave types
  // ------------------------------------------------

  useEffect(() => {
    const controller = new AbortController();

    const fetchLeaveTypes = async () => {
      try {
        setLeaveTypesLoading(true);

        const response = await api.get("/Leave/leave-types", {
          signal: controller.signal,
        });

        setLeaveTypes(response.data || []);
      } catch (err) {
        if (err.code === "ERR_CANCELED") return;

        console.error("Leave types error:", err);

        setApplyLeaveMessage({
          type: "error",
          text: "Failed to load leave types. Please refresh the page.",
        });
      } finally {
        if (!controller.signal.aborted) {
          setLeaveTypesLoading(false);
        }
      }
    };

    fetchLeaveTypes();

    return () => controller.abort();
  }, []);

  // ------------------------------------------------
  // Fetch leave balances
  // ------------------------------------------------

  useEffect(() => {
    const controller = new AbortController();

    const fetchBalances = async () => {
      try {
        setBalanceLoading(true);
        setBalanceError("");

        const response = await api.get("/Leave/employee/balances", {
          signal: controller.signal,
        });

        setLeaveBalances(response.data || []);
      } catch (err) {
        if (err.code === "ERR_CANCELED") return;

        console.error("Leave balance error:", err);
        setBalanceError("Failed to load leave balances.");
      } finally {
        if (!controller.signal.aborted) {
          setBalanceLoading(false);
        }
      }
    };

    fetchBalances();

    return () => controller.abort();
  }, [balanceRefresh]);

  // ------------------------------------------------
  // Derived values
  // ------------------------------------------------

  const currentSalary = useMemo(() => {
    if (!salaryStructures.length) return null;

    return [...salaryStructures].sort(
      (a, b) => new Date(b.effectiveFrom) - new Date(a.effectiveFrom),
    )[0];
  }, [salaryStructures]);

  const grossSalary = currentSalary
    ? (currentSalary.basic || 0) +
      (currentSalary.hra || 0) +
      (currentSalary.allowances || 0)
    : 0;

  const payrollSummary = useMemo(
    () =>
      payrolls.reduce(
        (summary, payroll) => {
          const status = payroll.status?.toUpperCase();

          if (status === "PAID") {
            summary.totalPaid += payroll.netSalary || 0;
          }

          if (status === "PENDING") {
            summary.totalPending += payroll.netSalary || 0;
          }

          return summary;
        },
        { totalPaid: 0, totalPending: 0 },
      ),
    [payrolls],
  );

  const totalAvailableLeaves = leaveBalances.reduce(
    (total, leave) => total + (leave.availableDays || 0),
    0,
  );

  const totalUsedLeaves = leaveBalances.reduce(
    (total, leave) => total + (leave.usedDays || 0),
    0,
  );

  const pendingLeaveCount = leaveRequests.filter(
    (leave) => leave.status?.toUpperCase() === "PENDING",
  ).length;

  const hasNextAttendancePage = attendance.length === attendancePageSize;

  // ------------------------------------------------
  // Logout
  // ------------------------------------------------

  const handleLogout = async () => {
    try {
      const response = await api.post(
        "/user/logout",
        {},
        { withCredentials: true },
      );

      if (response.status === 200) {
        navigate("/login", { replace: true });
      }
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  // ------------------------------------------------
  // Leave filters
  // ------------------------------------------------

  const handleLeaveFilterChange = (name, value) => {
    setLeaveFilters((prev) => ({
      ...prev,
      [name]: value,
      PageNumber: 1,
    }));
  };

  const resetLeaveFilters = () => {
    setLeaveFilters({ ...initialLeaveFilters });
  };

  const handleLeavePageChange = (page) => {
    if (page < 1 || page > leavePagination.totalPages) return;

    setLeaveFilters((prev) => ({
      ...prev,
      PageNumber: page,
    }));
  };

  // ------------------------------------------------
  // Attendance actions
  // ------------------------------------------------

  const handleAttendanceAction = async (action) => {
    try {
      setAttendanceActionLoading(true);
      setAttendanceActionMessage({ type: "", text: "" });

      const response = await api.post(
        `/EmployeeAttendance/${action}`,
        {},
        { withCredentials: true },
      );

      setAttendanceActionMessage({
        type: "success",
        text:
          typeof response.data === "string"
            ? response.data
            : `${action === "check-in" ? "Check-in" : "Check-out"} successful.`,
      });

      setAttendanceRefresh((prev) => prev + 1);
    } catch (error) {
      console.error(`${action} error:`, error);

      const data = error.response?.data;

      setAttendanceActionMessage({
        type: "error",
        text:
          typeof data === "string"
            ? data
            : data?.message ||
              data?.title ||
              `Unable to ${action === "check-in" ? "check in" : "check out"}. Please try again.`,
      });
    } finally {
      setAttendanceActionLoading(false);
    }
  };

  // ------------------------------------------------
  // Apply leave
  // ------------------------------------------------

  const handleLeaveFormChange = (e) => {
    const { name, value } = e.target;

    setLeaveForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleApplyLeave = async (e) => {
    e.preventDefault();

    setApplyLeaveMessage({ type: "", text: "" });

    if (
      !leaveForm.fromDate ||
      !leaveForm.toDate ||
      !leaveForm.leaveTypeId ||
      !leaveForm.reason.trim()
    ) {
      setApplyLeaveMessage({
        type: "error",
        text: "Please complete all fields before submitting.",
      });
      return;
    }

    if (leaveForm.toDate < leaveForm.fromDate) {
      setApplyLeaveMessage({
        type: "error",
        text: "To Date cannot be earlier than From Date.",
      });
      return;
    }

    try {
      setApplyLeaveLoading(true);

      const payload = {
        fromDate: leaveForm.fromDate,
        toDate: leaveForm.toDate,
        reason: leaveForm.reason.trim(),
        leaveTypeId: Number(leaveForm.leaveTypeId),
      };

      const response = await api.post("/Leave/apply", payload, {
        withCredentials: true,
      });

      setApplyLeaveMessage({
        type: "success",
        text:
          response.data?.message ||
          response.data?.Message ||
          "Leave request submitted successfully.",
      });

      setLeaveForm({ ...initialLeaveForm });

      setLeaveFilters((prev) => ({
        ...prev,
        PageNumber: 1,
      }));

      setLeaveRefresh((prev) => prev + 1);
      setBalanceRefresh((prev) => prev + 1);
    } catch (err) {
      console.error("Apply leave error:", err);

      const data = err.response?.data;

      setApplyLeaveMessage({
        type: "error",
        text:
          typeof data === "string"
            ? data
            : data?.message ||
              data?.Message ||
              data?.title ||
              "Unable to submit leave request. Please try again.",
      });
    } finally {
      setApplyLeaveLoading(false);
    }
  };

  // ------------------------------------------------
  // Delete leave request
  // ------------------------------------------------

  const openDeleteModal = (leave) => {
    setSelectedLeave(leave);
    setDeleteError("");
  };

  const closeDeleteModal = () => {
    if (deleteLoading) return;

    setSelectedLeave(null);
    setDeleteError("");
  };

  const handleDeleteLeave = async () => {
    if (!selectedLeave) return;

    try {
      setDeleteLoading(true);
      setDeleteError("");

      await api.delete("/Leave/employee", {
        params: {
          leaveId: selectedLeave.leaveId,
        },
      });

      setSelectedLeave(null);
      setLeaveRefresh((prev) => prev + 1);
      setBalanceRefresh((prev) => prev + 1);
    } catch (err) {
      console.error("Delete leave error:", err);

      setDeleteError(
        err.response?.data?.message ||
          err.response?.data?.Message ||
          "Unable to delete this leave request.",
      );
    } finally {
      setDeleteLoading(false);
    }
  };

  // ------------------------------------------------
  // Generate Payroll History PDF
  // ------------------------------------------------

  const handleGeneratePayrollPDF = () => {
    if (!payrolls.length) return;

    const doc = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: "a4",
    });

    const pageWidth = doc.internal.pageSize.getWidth();

    // Report heading
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.setTextColor(49, 46, 129);
    doc.text("Payroll History Report", 14, 18);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(120, 120, 120);
    doc.text(
      `Generated on: ${new Date().toLocaleDateString("en-IN")}`,
      pageWidth - 14,
      18,
      { align: "right" },
    );

    doc.setDrawColor(226, 232, 240);
    doc.line(14, 23, pageWidth - 14, 23);

    // Employee information
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(40, 40, 40);
    doc.text("Employee Information", 14, 32);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(90, 90, 90);

    const employeeDetails = [
      [
        `Employee Name: ${employee?.employeeName || "—"}`,
        `Employee Code: ${employee?.employeeCode || "—"}`,
      ],
      [
        `Department: ${employee?.departmentName || "—"}`,
        `Designation: ${employee?.designationName || "—"}`,
      ],
      [`Email: ${employee?.email || "—"}`, `Phone: ${employee?.phone || "—"}`],
    ];

    let employeeY = 40;

    employeeDetails.forEach((row) => {
      doc.text(row[0], 14, employeeY);
      doc.text(row[1], 150, employeeY);
      employeeY += 7;
    });

    // Payroll summary
    const summaryY = employeeY + 5;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(40, 40, 40);
    doc.text("Payroll Summary", 14, summaryY);

    const summaryItems = [
      {
        label: "Total Paid",
        value: formatCurrency(payrollSummary.totalPaid),
      },
      {
        label: "Total Pending",
        value: formatCurrency(payrollSummary.totalPending),
      },
      {
        label: "Total Records",
        value: String(payrolls.length),
      },
    ];

    const summaryBoxY = summaryY + 5;
    const boxWidth = (pageWidth - 28 - 12) / 3;

    summaryItems.forEach((item, index) => {
      const x = 14 + index * (boxWidth + 6);

      doc.setFillColor(248, 250, 252);
      doc.roundedRect(x, summaryBoxY, boxWidth, 19, 2, 2, "F");

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(120, 120, 120);
      doc.text(item.label, x + 5, summaryBoxY + 7);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(49, 46, 129);
      doc.text(item.value, x + 5, summaryBoxY + 14);
    });

    // Payroll table
    const tableData = [...payrolls]
      .sort((a, b) => {
        const dateA = new Date(a.payRollYear, a.payRollMonth - 1);
        const dateB = new Date(b.payRollYear, b.payRollMonth - 1);

        return dateB - dateA;
      })
      .map((payroll) => [
        `#${payroll.payRollId}`,
        formatPayrollMonth(payroll.payRollMonth, payroll.payRollYear),
        formatCurrency(payroll.grossSalary),
        formatCurrency(payroll.totalDeductions),
        formatCurrency(payroll.netSalary),
        payroll.status || "—",
        formatDate(payroll.paidDate),
      ]);

    autoTable(doc, {
      startY: summaryBoxY + 27,
      head: [
        [
          "Payroll ID",
          "Month",
          "Gross Salary",
          "Deductions",
          "Net Salary",
          "Status",
          "Paid Date",
        ],
      ],
      body: tableData,
      theme: "grid",
      margin: {
        left: 14,
        right: 14,
        bottom: 18,
      },
      styles: {
        font: "helvetica",
        fontSize: 8,
        cellPadding: 3,
        textColor: [71, 85, 105],
        lineColor: [226, 232, 240],
        lineWidth: 0.2,
      },
      headStyles: {
        fillColor: [79, 70, 229],
        textColor: [255, 255, 255],
        fontStyle: "bold",
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      columnStyles: {
        0: { cellWidth: 23 },
        1: { cellWidth: 30 },
        2: { cellWidth: 35, halign: "right" },
        3: { cellWidth: 35, halign: "right" },
        4: { cellWidth: 35, halign: "right" },
        5: { cellWidth: 25 },
        6: { cellWidth: 30 },
      },
      didDrawPage: () => {
        const pageHeight = doc.internal.pageSize.getHeight();

        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(148, 163, 184);

        doc.text("Employee Payroll History", 14, pageHeight - 8);

        doc.text(
          `Page ${doc.internal.getNumberOfPages()}`,
          pageWidth - 14,
          pageHeight - 8,
          { align: "right" },
        );
      },
    });

    const employeeCode = employee?.employeeCode || "Employee";

    doc.save(`Payroll_History_${employeeCode}.pdf`);
  };

  // ==================================================
  // RENDER
  // ==================================================

  return (
    <div className="min-h-screen bg-[#f4f6fb]">
      <section className="mx-auto w-full max-w-[1440px] space-y-5 px-4 py-5 sm:px-6 lg:px-7">
        {/* ==========================================
            PAGE HEADER
        ========================================== */}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-500">
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
              Employee Portal
            </div>

            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-800">
              My Dashboard
            </h1>

            <p className="mt-1 text-xs text-slate-400">
              Your employment, attendance, payroll and leave overview
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-lg border border-red-100 bg-white px-3.5 py-2.5 text-xs font-semibold text-red-500 shadow-sm transition hover:bg-red-50"
          >
            <LogOut size={15} />
            Logout
          </button>
        </div>

        {/* ==========================================
            PROFILE BANNER
        ========================================== */}

        <Panel className="relative">
          <div className="absolute inset-y-0 left-0 w-1.5 bg-indigo-500" />

          <div className="bg-gradient-to-r from-white via-white to-indigo-50/70 p-5 pl-6 sm:p-6 sm:pl-7">
            {profileLoading ? (
              <Message loading />
            ) : profileError ? (
              <Message error={profileError} />
            ) : employee ? (
              <div className="flex flex-wrap items-center justify-between gap-5">
                <div className="flex min-w-0 items-center gap-4">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-600 text-2xl font-extrabold text-white shadow-lg shadow-indigo-200">
                    {employee.employeeName?.charAt(0)?.toUpperCase() || "E"}
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-extrabold text-slate-800">
                        {employee.employeeName}
                      </h2>

                      <StatusBadge
                        status={employee.isActive ? "Active" : "Inactive"}
                      />
                    </div>

                    <p className="mt-1 text-xs font-medium text-slate-500">
                      {employee.designationName || "Employee"}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-slate-400">
                      <span className="flex items-center gap-1.5 font-semibold text-indigo-600">
                        <ShieldCheck size={12} />
                        {employee.employeeCode}
                      </span>

                      <span className="flex items-center gap-1.5">
                        <Building2 size={12} />
                        {employee.departmentName || "No department"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid min-w-[220px] grid-cols-2 gap-3 sm:min-w-[310px]">
                  <div className="rounded-lg border border-indigo-100/80 bg-white/80 p-3">
                    <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                      <CalendarDays size={12} />
                      Joining Date
                    </div>
                    <p className="mt-1.5 text-xs font-bold text-slate-700">
                      {formatDate(employee.joiningDate)}
                    </p>
                  </div>

                  <div className="rounded-lg border border-indigo-100/80 bg-white/80 p-3">
                    <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                      <BriefcaseBusiness size={12} />
                      Account Role
                    </div>
                    <p className="mt-1.5 truncate text-xs font-bold text-slate-700">
                      {employee.roles?.join(", ") || "Employee"}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <Message empty="Employee profile not found." />
            )}

            {employee && (
              <div className="mt-5 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="rounded-lg bg-blue-50 p-2 text-blue-500">
                    <Mail size={14} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                      Email
                    </p>
                    <p className="truncate text-[11px] font-semibold text-slate-700">
                      {employee.email || "—"}
                    </p>
                  </div>
                </div>

                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
                    <Phone size={14} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                      Phone
                    </p>
                    <p className="truncate text-[11px] font-semibold text-slate-700">
                      {employee.phone || "—"}
                    </p>
                  </div>
                </div>

                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="rounded-lg bg-violet-50 p-2 text-violet-600">
                    <Building2 size={14} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                      Department
                    </p>
                    <p className="truncate text-[11px] font-semibold text-slate-700">
                      {employee.departmentName || "—"}
                    </p>
                  </div>
                </div>

                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="rounded-lg bg-amber-50 p-2 text-amber-600">
                    <UserRound size={14} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                      Designation
                    </p>
                    <p className="truncate text-[11px] font-semibold text-slate-700">
                      {employee.designationName || "—"}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </Panel>

        {/* ==========================================
            OVERVIEW CARDS
        ========================================== */}

        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
              At a glance
            </h2>
            <span className="text-[10px] text-slate-400">
              Your account overview
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard
              label="Monthly Gross Salary"
              value={
                salaryLoading
                  ? "..."
                  : currentSalary
                    ? formatCurrency(grossSalary)
                    : "—"
              }
              subtitle={
                currentSalary
                  ? `Effective ${formatDate(currentSalary.effectiveFrom)}`
                  : "No active salary structure"
              }
              icon={Wallet}
              color="indigo"
            />

            <SummaryCard
              label="Total Salary Paid"
              value={
                payrollLoading
                  ? "..."
                  : formatCurrency(payrollSummary.totalPaid)
              }
              subtitle={`${payrolls.filter((p) => p.status?.toUpperCase() === "PAID").length} paid payroll records`}
              icon={CircleDollarSign}
              color="emerald"
            />

            <SummaryCard
              label="Available Leave"
              value={balanceLoading ? "..." : `${totalAvailableLeaves} days`}
              subtitle={`${totalUsedLeaves} days utilized`}
              icon={CalendarCheck}
              color="violet"
            />

            <SummaryCard
              label="Pending Leave Requests"
              value={leaveLoading ? "..." : pendingLeaveCount}
              subtitle={`${leavePagination.totalRecords} total requests`}
              icon={CalendarClock}
              color="amber"
            />
          </div>
        </div>

        {/* ==========================================
            SALARY + PAYROLL
        ========================================== */}

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
          {/* SALARY STRUCTURE */}

          <Panel className="xl:col-span-2">
            <PanelHeader>
              <SectionHeading
                title="Salary Structure"
                description="Your current compensation"
                icon={Wallet}
              />
              <span className="rounded-md bg-indigo-50 px-2 py-1 text-[9px] font-bold uppercase text-indigo-600">
                Current
              </span>
            </PanelHeader>

            <div className="p-4">
              {salaryLoading || salaryError || !currentSalary ? (
                <Message
                  loading={salaryLoading}
                  error={salaryError}
                  empty={
                    !salaryLoading && !salaryError
                      ? "No salary structure found."
                      : ""
                  }
                />
              ) : (
                <>
                  <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 p-5 text-white">
                    <div className="absolute -right-7 -top-10 h-36 w-36 rounded-full border-[20px] border-white/10" />
                    <div className="absolute -bottom-16 right-16 h-32 w-32 rounded-full bg-white/5" />

                    <div className="relative">
                      <p className="text-[10px] font-semibold uppercase tracking-widest text-indigo-100">
                        Monthly Gross Salary
                      </p>

                      <h3 className="mt-2 text-3xl font-extrabold tracking-tight">
                        {formatCurrency(grossSalary)}
                      </h3>

                      <div className="mt-4 flex items-center gap-1.5 text-[10px] text-indigo-100">
                        <CalendarDays size={12} />
                        Effective from {formatDate(currentSalary.effectiveFrom)}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 space-y-3">
                    {[
                      {
                        label: "Basic Salary",
                        value: currentSalary.basic,
                        color: "bg-indigo-500",
                      },
                      {
                        label: "House Rent Allowance",
                        value: currentSalary.hra,
                        color: "bg-sky-500",
                      },
                      {
                        label: "Other Allowances",
                        value: currentSalary.allowances,
                        color: "bg-emerald-500",
                      },
                    ].map((item) => (
                      <div key={item.label}>
                        <div className="mb-1.5 flex items-center justify-between gap-2">
                          <span className="text-[11px] font-medium text-slate-500">
                            {item.label}
                          </span>
                          <span className="text-xs font-bold text-slate-700">
                            {formatCurrency(item.value)}
                          </span>
                        </div>

                        <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full ${item.color}`}
                            style={{
                              width: `${grossSalary > 0 ? Math.min(((item.value || 0) / grossSalary) * 100, 100) : 0}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-[10px] leading-relaxed text-amber-700">
                    <AlertCircle size={13} className="mt-0.5 shrink-0" />
                    Gross salary excludes deductions and other payroll
                    adjustments.
                  </div>
                </>
              )}
            </div>
          </Panel>

          {/* PAYROLL HISTORY */}

          <Panel className="xl:col-span-3">
            <PanelHeader>
              <SectionHeading
                title="Payroll History"
                description="Your salary payment records"
                icon={CreditCard}
              />

              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-500">
                  {payrolls.length} records
                </span>

                <button
                  type="button"
                  onClick={handleGeneratePayrollPDF}
                  disabled={payrollLoading || payrolls.length === 0}
                  className="flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-[10px] font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <FileText size={13} />
                  Generate PDF
                </button>
              </div>
            </PanelHeader>

            {payrollLoading || payrollError || payrolls.length === 0 ? (
              <Message
                loading={payrollLoading}
                error={payrollError}
                empty={
                  !payrollLoading && !payrollError
                    ? "No payroll records found."
                    : ""
                }
              />
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3">
                  <div className="rounded-lg bg-emerald-50 p-3">
                    <div className="flex items-center gap-1.5 text-[10px] font-semibold text-emerald-600">
                      <CheckCircle2 size={12} />
                      Total Paid
                    </div>
                    <p className="mt-2 text-lg font-extrabold text-emerald-700">
                      {formatCurrency(payrollSummary.totalPaid)}
                    </p>
                  </div>

                  <div className="rounded-lg bg-amber-50 p-3">
                    <div className="flex items-center gap-1.5 text-[10px] font-semibold text-amber-600">
                      <Clock3 size={12} />
                      Pending
                    </div>
                    <p className="mt-2 text-lg font-extrabold text-amber-700">
                      {formatCurrency(payrollSummary.totalPending)}
                    </p>
                  </div>

                  <div className="col-span-2 rounded-lg bg-indigo-50 p-3 sm:col-span-1">
                    <div className="flex items-center gap-1.5 text-[10px] font-semibold text-indigo-600">
                      <FileText size={12} />
                      Payroll Records
                    </div>
                    <p className="mt-2 text-lg font-extrabold text-indigo-700">
                      {payrolls.length}
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[650px]">
                    <thead className="bg-slate-50">
                      <tr>
                        <TableHead>Payroll</TableHead>
                        <TableHead>Month</TableHead>
                        <TableHead>Gross</TableHead>
                        <TableHead>Deductions</TableHead>
                        <TableHead>Net Salary</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Paid Date</TableHead>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {payrolls.map((payroll) => (
                        <tr
                          key={payroll.payRollId}
                          className="transition hover:bg-indigo-50/40"
                        >
                          <TableCell className="font-bold text-slate-700">
                            #{payroll.payRollId}
                          </TableCell>

                          <TableCell className="font-semibold text-slate-700">
                            {formatPayrollMonth(
                              payroll.payRollMonth,
                              payroll.payRollYear,
                            )}
                          </TableCell>

                          <TableCell>
                            {formatCurrency(payroll.grossSalary)}
                          </TableCell>

                          <TableCell className="text-red-500">
                            {formatCurrency(payroll.totalDeductions)}
                          </TableCell>

                          <TableCell className="font-bold text-slate-800">
                            {formatCurrency(payroll.netSalary)}
                          </TableCell>

                          <TableCell>
                            <StatusBadge status={payroll.status} />
                          </TableCell>

                          <TableCell>{formatDate(payroll.paidDate)}</TableCell>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </Panel>
        </div>

        {/* ==========================================
            ATTENDANCE + LEAVE BALANCES
        ========================================== */}

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
          {/* ATTENDANCE */}

          <Panel className="xl:col-span-3">
            <PanelHeader className="items-start">
              <SectionHeading
                title="Attendance"
                description="Daily attendance and working hours"
                icon={CalendarCheck}
              />

              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={attendanceActionLoading}
                  onClick={() => handleAttendanceAction("check-in")}
                  className="flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-2 text-[10px] font-bold text-white transition hover:bg-emerald-600 disabled:opacity-50"
                >
                  <CheckCircle2 size={13} />
                  {attendanceActionLoading ? "Wait..." : "Check In"}
                </button>

                <button
                  type="button"
                  disabled={attendanceActionLoading}
                  onClick={() => handleAttendanceAction("check-out")}
                  className="flex items-center gap-1.5 rounded-lg bg-orange-500 px-3 py-2 text-[10px] font-bold text-white transition hover:bg-orange-600 disabled:opacity-50"
                >
                  <LogOut size={13} />
                  {attendanceActionLoading ? "Wait..." : "Check Out"}
                </button>
              </div>
            </PanelHeader>

            {attendanceActionMessage.text && (
              <div
                role="status"
                className={`mx-4 mt-3 rounded-lg p-3 text-[11px] ${
                  attendanceActionMessage.type === "success"
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-red-50 text-red-600"
                }`}
              >
                {attendanceActionMessage.text}
              </div>
            )}

            {attendanceLoading || attendanceError || attendance.length === 0 ? (
              <Message
                loading={attendanceLoading}
                error={attendanceError}
                empty={
                  !attendanceLoading && !attendanceError
                    ? "No attendance records found."
                    : ""
                }
              />
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[520px]">
                    <thead className="bg-slate-50">
                      <tr>
                        <TableHead>Work Date</TableHead>
                        <TableHead>Check In</TableHead>
                        <TableHead>Check Out</TableHead>
                        <TableHead>Working Hours</TableHead>
                        <TableHead>Status</TableHead>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {attendance.map((record, index) => {
                        const status = record.status?.toUpperCase();
                        const isLeaveOrAbsent =
                          status === "LEAVE" || status === "ABSENT";

                        return (
                          <tr
                            key={`${record.workDate}-${index}`}
                            className="transition hover:bg-indigo-50/40"
                          >
                            <TableCell className="font-semibold text-slate-700">
                              {formatDate(record.workDate)}
                            </TableCell>

                            <TableCell>
                              {isLeaveOrAbsent
                                ? "—"
                                : formatTime(record.checkIn)}
                            </TableCell>

                            <TableCell>
                              {isLeaveOrAbsent
                                ? "—"
                                : formatTime(record.checkOut)}
                            </TableCell>

                            <TableCell className="font-medium">
                              {isLeaveOrAbsent
                                ? "—"
                                : formatWorkingMinutes(record.workingMinutes)}
                            </TableCell>

                            <TableCell>
                              <StatusBadge status={record.status} />
                            </TableCell>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3">
                  <span className="text-[10px] text-slate-400">
                    Attendance page {attendancePage}
                  </span>

                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      disabled={attendancePage <= 1 || attendanceLoading}
                      onClick={() => setAttendancePage((p) => p - 1)}
                      className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 disabled:opacity-30"
                    >
                      <ChevronLeft size={14} />
                    </button>

                    <button
                      type="button"
                      disabled={!hasNextAttendancePage || attendanceLoading}
                      onClick={() => setAttendancePage((p) => p + 1)}
                      className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 disabled:opacity-30"
                    >
                      <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
              </>
            )}
          </Panel>

          {/* LEAVE BALANCES */}

          <Panel className="xl:col-span-2">
            <PanelHeader>
              <SectionHeading
                title="Leave Balances"
                description="Your remaining leave allowance"
                icon={CalendarDays}
              />
            </PanelHeader>

            {balanceLoading || balanceError || leaveBalances.length === 0 ? (
              <Message
                loading={balanceLoading}
                error={balanceError}
                empty={
                  !balanceLoading && !balanceError
                    ? "No leave balances found."
                    : ""
                }
              />
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3 p-4">
                  <div className="rounded-lg bg-indigo-50 p-3">
                    <p className="text-[10px] font-semibold text-indigo-500">
                      Available Days
                    </p>
                    <p className="mt-1 text-2xl font-extrabold text-indigo-700">
                      {totalAvailableLeaves}
                    </p>
                  </div>

                  <div className="rounded-lg bg-amber-50 p-3">
                    <p className="text-[10px] font-semibold text-amber-600">
                      Used Days
                    </p>
                    <p className="mt-1 text-2xl font-extrabold text-amber-700">
                      {totalUsedLeaves}
                    </p>
                  </div>
                </div>

                <div className="space-y-4 px-4 pb-4">
                  {leaveBalances.map((leave) => {
                    const allowance = leave.annualAllowance || 0;
                    const available = leave.availableDays || 0;
                    const used = leave.usedDays || 0;

                    const percentage =
                      allowance > 0
                        ? Math.min((available / allowance) * 100, 100)
                        : 0;

                    return (
                      <div key={leave.leaveTypeId}>
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-slate-700">
                              {leave.leaveTypeName}
                            </p>
                            <p className="mt-0.5 text-[10px] text-slate-400">
                              {used} used of {allowance} days
                            </p>
                          </div>

                          <span className="shrink-0 rounded-md bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700">
                            {available} left
                          </span>
                        </div>

                        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-blue-500 transition-all"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="border-t border-slate-100 px-4 py-3 text-[10px] text-slate-400">
                  {leaveBalances.length} leave categories available
                </div>
              </>
            )}
          </Panel>
        </div>

        {/* ==========================================
            APPLY FOR LEAVE
        ========================================== */}

        <Panel>
          <PanelHeader>
            <SectionHeading
              title="Apply for Leave"
              description="Submit a new leave application"
              icon={Plus}
            />

            <span className="rounded-md bg-indigo-50 px-2.5 py-1 text-[9px] font-bold uppercase text-indigo-600">
              New Request
            </span>
          </PanelHeader>

          <form onSubmit={handleApplyLeave} className="space-y-4 p-4">
            {applyLeaveMessage.text && (
              <div
                role="status"
                className={`flex items-center gap-2 rounded-lg p-3 text-xs ${
                  applyLeaveMessage.type === "success"
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-red-50 text-red-600"
                }`}
              >
                {applyLeaveMessage.type === "success" ? (
                  <CheckCircle2 size={15} />
                ) : (
                  <AlertCircle size={15} />
                )}
                {applyLeaveMessage.text}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div>
                <label
                  htmlFor="leaveTypeId"
                  className="mb-1.5 block text-[10px] font-bold uppercase tracking-wide text-slate-500"
                >
                  Leave Type
                </label>

                <select
                  id="leaveTypeId"
                  name="leaveTypeId"
                  value={leaveForm.leaveTypeId}
                  onChange={handleLeaveFormChange}
                  disabled={leaveTypesLoading || applyLeaveLoading}
                  required
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-700 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-50 disabled:bg-slate-50"
                >
                  <option value="">
                    {leaveTypesLoading
                      ? "Loading leave types..."
                      : "Select leave type"}
                  </option>

                  {leaveTypes.map((type) => (
                    <option key={type.leaveTypeId} value={type.leaveTypeId}>
                      {type.leaveTypeName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="leaveFromDate"
                  className="mb-1.5 block text-[10px] font-bold uppercase tracking-wide text-slate-500"
                >
                  From Date
                </label>

                <input
                  id="leaveFromDate"
                  type="date"
                  name="fromDate"
                  value={leaveForm.fromDate}
                  min={getToday()}
                  max={leaveForm.toDate || undefined}
                  onChange={handleLeaveFormChange}
                  required
                  disabled={applyLeaveLoading}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-700 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-50 disabled:bg-slate-50"
                />
              </div>

              <div>
                <label
                  htmlFor="leaveToDate"
                  className="mb-1.5 block text-[10px] font-bold uppercase tracking-wide text-slate-500"
                >
                  To Date
                </label>

                <input
                  id="leaveToDate"
                  type="date"
                  name="toDate"
                  value={leaveForm.toDate}
                  min={leaveForm.fromDate || getToday()}
                  onChange={handleLeaveFormChange}
                  required
                  disabled={applyLeaveLoading}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-700 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-50 disabled:bg-slate-50"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={
                    applyLeaveLoading ||
                    leaveTypesLoading ||
                    leaveTypes.length === 0
                  }
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {applyLeaveLoading ? (
                    <RefreshCw size={14} className="animate-spin" />
                  ) : (
                    <Plus size={14} />
                  )}
                  {applyLeaveLoading ? "Submitting..." : "Submit Request"}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="leaveReason"
                className="mb-1.5 block text-[10px] font-bold uppercase tracking-wide text-slate-500"
              >
                Reason for Leave
              </label>

              <textarea
                id="leaveReason"
                name="reason"
                value={leaveForm.reason}
                onChange={handleLeaveFormChange}
                rows={2}
                maxLength={1000}
                placeholder="Enter the reason for your leave..."
                required
                disabled={applyLeaveLoading}
                className="w-full resize-y rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-700 outline-none transition placeholder:text-slate-300 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-50 disabled:bg-slate-50"
              />
            </div>
          </form>
        </Panel>

        {/* ==========================================
            LEAVE REQUEST HISTORY
        ========================================== */}

        <Panel>
          <PanelHeader>
            <SectionHeading
              title="My Leave Requests"
              description="Track and manage your leave applications"
              icon={FileText}
            />

            <span className="rounded-md bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">
              {leavePagination.totalRecords} records
            </span>
          </PanelHeader>

          {/* Filters */}

          <div className="grid grid-cols-1 gap-3 border-b border-slate-100 bg-slate-50/70 p-4 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label className="mb-1 block text-[9px] font-bold uppercase tracking-wider text-slate-400">
                Status
              </label>

              <select
                value={leaveFilters.Status}
                onChange={(e) =>
                  handleLeaveFilterChange("Status", e.target.value)
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[11px] text-slate-600 outline-none focus:border-indigo-400"
              >
                <option value="">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Approved">Approved</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[9px] font-bold uppercase tracking-wider text-slate-400">
                Leave Type
              </label>

              <select
                value={leaveFilters.LeaveTypeId}
                onChange={(e) =>
                  handleLeaveFilterChange("LeaveTypeId", e.target.value)
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[11px] text-slate-600 outline-none focus:border-indigo-400"
              >
                <option value="">All Leave Types</option>

                {leaveTypes.map((type) => (
                  <option key={type.leaveTypeId} value={type.leaveTypeId}>
                    {type.leaveTypeName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[9px] font-bold uppercase tracking-wider text-slate-400">
                From Date
              </label>

              <input
                type="date"
                value={leaveFilters.FromDate}
                max={leaveFilters.ToDate || undefined}
                onChange={(e) =>
                  handleLeaveFilterChange("FromDate", e.target.value)
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[11px] text-slate-600 outline-none focus:border-indigo-400"
              />
            </div>

            <div>
              <label className="mb-1 block text-[9px] font-bold uppercase tracking-wider text-slate-400">
                To Date
              </label>

              <input
                type="date"
                value={leaveFilters.ToDate}
                min={leaveFilters.FromDate || undefined}
                onChange={(e) =>
                  handleLeaveFilterChange("ToDate", e.target.value)
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[11px] text-slate-600 outline-none focus:border-indigo-400"
              />
            </div>

            <div>
              <label className="mb-1 block text-[9px] font-bold uppercase tracking-wider text-slate-400">
                Rows Per Page
              </label>

              <div className="flex gap-2">
                <select
                  value={leaveFilters.PageSize}
                  onChange={(e) =>
                    handleLeaveFilterChange("PageSize", Number(e.target.value))
                  }
                  className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[11px] text-slate-600 outline-none focus:border-indigo-400"
                >
                  <option value={10}>10 rows</option>
                  <option value={20}>20 rows</option>
                  <option value={50}>50 rows</option>
                </select>

                <button
                  type="button"
                  onClick={resetLeaveFilters}
                  title="Reset filters"
                  className="flex items-center justify-center rounded-lg border border-slate-200 bg-white px-3 text-slate-500 transition hover:bg-indigo-50 hover:text-indigo-600"
                >
                  <RefreshCw size={13} />
                </button>
              </div>
            </div>
          </div>

          {/* Leave table */}

          {leaveLoading || leaveError || leaveRequests.length === 0 ? (
            <Message
              loading={leaveLoading}
              error={leaveError}
              empty={
                !leaveLoading && !leaveError
                  ? "No leave requests found. Try changing your filters."
                  : ""
              }
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[950px]">
                  <thead className="bg-white">
                    <tr>
                      <TableHead>ID</TableHead>
                      <TableHead>Leave Type</TableHead>
                      <TableHead>From Date</TableHead>
                      <TableHead>To Date</TableHead>
                      <TableHead>Reason</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Approved By</TableHead>
                      <TableHead>Remarks</TableHead>
                      <TableHead>Action</TableHead>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {leaveRequests.map((leave) => (
                      <tr
                        key={leave.leaveId}
                        className="transition hover:bg-indigo-50/40"
                      >
                        <TableCell className="font-bold text-slate-700">
                          #{leave.leaveId}
                        </TableCell>

                        <TableCell className="font-semibold text-slate-700">
                          {leave.leaveTypeName}
                        </TableCell>

                        <TableCell>{formatDate(leave.fromDate)}</TableCell>

                        <TableCell>{formatDate(leave.toDate)}</TableCell>

                        <TableCell className="max-w-[160px]">
                          <p className="truncate" title={leave.reason}>
                            {leave.reason || "—"}
                          </p>
                        </TableCell>

                        <TableCell>
                          <StatusBadge status={leave.status} />
                        </TableCell>

                        <TableCell>{leave.approvedBy || "—"}</TableCell>

                        <TableCell className="max-w-[150px]">
                          <p className="truncate" title={leave.remarks}>
                            {leave.remarks || "—"}
                          </p>
                        </TableCell>

                        <TableCell>
                          {leave.status?.toUpperCase() === "PENDING" ? (
                            <button
                              type="button"
                              onClick={() => openDeleteModal(leave)}
                              className="flex items-center gap-1.5 rounded-md bg-red-50 px-2.5 py-1.5 text-[10px] font-bold text-red-500 transition hover:bg-red-100"
                            >
                              <Trash2 size={12} />
                              Delete
                            </button>
                          ) : (
                            <span className="text-[10px] text-slate-300">
                              Processed
                            </span>
                          )}
                        </TableCell>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <Pagination
                pageNumber={leavePagination.pageNumber}
                totalPages={leavePagination.totalPages}
                onPageChange={handleLeavePageChange}
                loading={leaveLoading}
              />
            </>
          )}
        </Panel>

        {/* ==========================================
            DELETE CONFIRMATION MODAL
        ========================================== */}

        {selectedLeave && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-[2px]"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) closeDeleteModal();
            }}
          >
            <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
              <div className="h-1 bg-red-500" />

              <div className="p-5">
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-500">
                  <Trash2 size={19} />
                </div>

                <h3 className="text-base font-extrabold text-slate-800">
                  Delete Leave Request?
                </h3>

                <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                  Are you sure you want to delete leave request #
                  {selectedLeave.leaveId}?
                </p>

                <div className="mt-4 rounded-lg border border-slate-100 bg-slate-50 p-3">
                  <p className="text-xs font-bold text-slate-700">
                    {selectedLeave.leaveTypeName}
                  </p>

                  <p className="mt-1 text-[10px] text-slate-500">
                    {formatDate(selectedLeave.fromDate)} –{" "}
                    {formatDate(selectedLeave.toDate)}
                  </p>

                  <p className="mt-2 text-[10px] text-slate-500">
                    {selectedLeave.reason || "No reason provided"}
                  </p>
                </div>

                <p className="mt-3 text-[10px] text-red-500">
                  This action cannot be undone.
                </p>

                {deleteError && (
                  <p className="mt-3 rounded-lg bg-red-50 p-2.5 text-xs text-red-600">
                    {deleteError}
                  </p>
                )}

                <div className="mt-5 flex justify-end gap-2">
                  <button
                    type="button"
                    disabled={deleteLoading}
                    onClick={closeDeleteModal}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    disabled={deleteLoading}
                    onClick={handleDeleteLeave}
                    className="flex items-center gap-2 rounded-lg bg-red-500 px-4 py-2 text-xs font-bold text-white transition hover:bg-red-600 disabled:opacity-50"
                  >
                    {deleteLoading && (
                      <RefreshCw size={12} className="animate-spin" />
                    )}
                    {deleteLoading ? "Deleting..." : "Confirm Delete"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

export default EmployeeDetails;
