import { useEffect, useState } from "react";
import api from "../API/axios";

// Get local date in YYYY-MM-DD format
const getToday = () => {
  const date = new Date();

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

// Initial filters
const initialFilters = {
  WorkDate: getToday(),
  Status: "",
  DepartmentId: "",
  PageNumber: 1,
  PageSize: 10,
};

// Status styles
const statusStyles = {
  PRESENT: "bg-emerald-50 text-emerald-600",
  LATE: "bg-amber-50 text-amber-600",
  HALFDAY: "bg-orange-50 text-orange-600",
  LEAVE: "bg-blue-50 text-blue-600",
  ABSENT: "bg-red-50 text-red-500",
};

// Format time
const formatTime = (time) => {
  if (!time) return "—";

  const [hours, minutes] = time.split(":");

  const date = new Date();
  date.setHours(Number(hours), Number(minutes), 0);

  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

// Format working minutes
const formatWorkingHours = (minutes) => {
  if (minutes == null) return "—";

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  return `${hours}h ${remainingMinutes}m`;
};

const Attendance = () => {
  // Attendance data
  const [attendance, setAttendance] = useState([]);

  // Department summary
  const [departmentSummary, setDepartmentSummary] = useState([]);

  // Loading and error states
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [summaryError, setSummaryError] = useState("");

  // Filters
  const [filters, setFilters] = useState({
    ...initialFilters,
  });

  // -----------------------------------
  // Fetch Department Attendance Summary
  // -----------------------------------

  useEffect(() => {
    const controller = new AbortController();

    const fetchDepartmentSummary = async () => {
      try {
        const response = await api.get(
          "/EmployeeAttendance/department-attendance-summary",
          {
            signal: controller.signal,
          },
        );

        setDepartmentSummary(response.data);
      } catch (err) {
        if (err.name === "CanceledError" || err.code === "ERR_CANCELED") return;

        console.error("Department Summary API error:", err);
        setSummaryError("Failed to load department attendance summary.");
      }
    };

    fetchDepartmentSummary();

    return () => controller.abort();
  }, []);

  // -----------------------------------
  // Fetch Attendance
  // -----------------------------------

  useEffect(() => {
    const controller = new AbortController();

    const fetchAttendance = async () => {
      try {
        setLoading(true);
        setError("");

        const params = Object.fromEntries(
          Object.entries(filters).filter(
            ([key, value]) =>
              value !== "" && value !== null && value !== undefined,
          ),
        );

        const response = await api.get("/EmployeeAttendance", {
          params,
          signal: controller.signal,
        });

        setAttendance(response.data);
      } catch (err) {
        if (err.name === "CanceledError" || err.code === "ERR_CANCELED") return;

        console.error("Attendance API error:", err);
        setError("Failed to load attendance. Please try again.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    const timer = setTimeout(fetchAttendance, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [filters]);

  // -----------------------------------
  // Filter Handler
  // -----------------------------------

  const handleFilterChange = (name, value) => {
    setFilters((prev) => ({
      ...prev,
      [name]: value,
      PageNumber: 1,
    }));
  };

  // -----------------------------------
  // Pagination
  // -----------------------------------

  const handlePageChange = (page) => {
    if (page < 1) return;

    setFilters((prev) => ({
      ...prev,
      PageNumber: page,
    }));
  };

  // -----------------------------------
  // Reset Filters
  // -----------------------------------

  const resetFilters = () => {
    setFilters({
      ...initialFilters,
      WorkDate: getToday(),
    });
  };

  // -----------------------------------
  // Format Date
  // -----------------------------------

  const formatDate = (date) => {
    if (!date) return "";

    return new Date(date + "T00:00:00").toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // -----------------------------------
  // Status Badge
  // -----------------------------------

  const StatusBadge = ({ status }) => (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
        statusStyles[status?.toUpperCase()] || "bg-slate-100 text-slate-600"
      }`}
    >
      {status || "—"}
    </span>
  );

  // -----------------------------------
  // JSX
  // -----------------------------------

  return (
    <section className="space-y-6 p-6 max-md:p-4">
      {/* Page Heading */}

      <div>
        <h1 className="text-[26px] font-bold text-[#24324d]">Attendance</h1>

        <p className="mt-1 text-sm text-slate-500">
          Monitor and manage employee attendance
        </p>
      </div>

      {/* Department Breakdown */}

      <div>
        <div className="mb-4">
          <h3 className="text-base font-bold text-[#293751]">
            Department Wise Attendance
          </h3>

          <p className="mt-1 text-xs text-slate-400">
            Attendance overview across departments
          </p>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          {summaryError ? (
            <div className="p-6 text-sm text-red-500">{summaryError}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[500px]">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                      Department
                    </th>

                    <th className="px-5 py-4 text-center text-xs font-bold uppercase tracking-wide text-slate-500">
                      Active Employees
                    </th>

                    <th className="px-5 py-4 text-center text-xs font-bold uppercase tracking-wide text-slate-500">
                      Present
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {departmentSummary.map((department) => (
                    <tr
                      key={department.departmentId}
                      className="transition hover:bg-slate-50"
                    >
                      <td className="px-5 py-4 text-sm font-semibold text-[#293751]">
                        {department.departmentName}
                      </td>

                      <td className="px-5 py-4 text-center text-sm text-slate-600">
                        {department.totalActiveEmployees}
                      </td>

                      <td className="px-5 py-4 text-center text-sm font-semibold text-emerald-600">
                        {department.totalEmployeesPresent}
                      </td>
                    </tr>
                  ))}

                  {!departmentSummary.length && (
                    <tr>
                      <td
                        colSpan="3"
                        className="p-8 text-center text-sm text-slate-400"
                      >
                        No department data found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Attendance Filters */}

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4">
          <h3 className="text-base font-bold text-[#293751]">
            Attendance Filters
          </h3>

          <p className="mt-1 text-xs text-slate-400">
            Filter attendance by date, department and status
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* Work Date */}

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-500">
              Work Date
            </label>

            <input
              type="date"
              value={filters.WorkDate}
              onChange={(e) => handleFilterChange("WorkDate", e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {/* Department */}

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-500">
              Department
            </label>

            <select
              value={filters.DepartmentId}
              onChange={(e) =>
                handleFilterChange("DepartmentId", e.target.value)
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            >
              <option value="">All Departments</option>

              {departmentSummary.map((department) => (
                <option
                  key={department.departmentId}
                  value={department.departmentId}
                >
                  {department.departmentName}
                </option>
              ))}
            </select>
          </div>

          {/* Status */}

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-500">
              Attendance Status
            </label>

            <select
              value={filters.Status}
              onChange={(e) => handleFilterChange("Status", e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            >
              <option value="">Present / Late / Halfday</option>
              <option value="PRESENT">Present</option>
              <option value="LATE">Late</option>
              <option value="HALFDAY">Halfday</option>
              <option value="LEAVE">Leave</option>
              <option value="ABSENT">Absent</option>
            </select>
          </div>

          {/* Page Size */}

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-500">
              Rows Per Page
            </label>

            <select
              value={filters.PageSize}
              onChange={(e) =>
                handleFilterChange("PageSize", Number(e.target.value))
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-400"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>
        </div>

        {/* Reset Filters */}

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={resetFilters}
            className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            Reset Filters
          </button>
        </div>
      </div>

      {/* Attendance Table */}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
          <div>
            <h3 className="text-lg font-bold text-[#293751]">
              Attendance Records
            </h3>

            <p className="mt-1 text-xs text-slate-400">
              {formatDate(filters.WorkDate)}
            </p>
          </div>

          <span className="rounded-lg bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-500">
            {attendance.length} records
          </span>
        </div>

        {/* Loading / Error / Empty */}

        {loading ? (
          <div className="p-12 text-center text-sm text-slate-400">
            Loading attendance...
          </div>
        ) : error ? (
          <div className="p-12 text-center">
            <p className="text-sm text-red-500">{error}</p>

            <button
              type="button"
              onClick={() => setFilters((prev) => ({ ...prev }))}
              className="mt-3 text-sm font-semibold text-blue-600 hover:underline"
            >
              Try again
            </button>
          </div>
        ) : attendance.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-slate-500">
              No attendance records found
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Try changing your date or filters.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1000px]">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                      Employee ID
                    </th>

                    <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                      Employee Code
                    </th>

                    <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                      Employee Name
                    </th>

                    <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                      Department
                    </th>

                    <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                      Check In
                    </th>

                    <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                      Check Out
                    </th>

                    <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                      Working Hours
                    </th>

                    <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                      Status
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {attendance.map((record) => {
                    const status = record.employeeStatus?.toUpperCase();
                    const hasNoAttendance = ["LEAVE", "ABSENT"].includes(
                      status,
                    );

                    return (
                      <tr
                        key={record.employeeId}
                        className="transition hover:bg-blue-50"
                      >
                        <td className="px-5 py-4 text-sm font-medium text-slate-600">
                          #{record.employeeId}
                        </td>

                        <td className="px-5 py-4 text-sm font-semibold text-[#526fee]">
                          {record.employeeCode}
                        </td>

                        <td className="px-5 py-4 text-sm font-semibold text-[#293751]">
                          {record.employeeName}
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-600">
                          {record.departmentName}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-600">
                          {hasNoAttendance ? "—" : formatTime(record.checkIn)}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-600">
                          {hasNoAttendance ? "—" : formatTime(record.checkOut)}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-sm font-medium text-slate-600">
                          {hasNoAttendance
                            ? "—"
                            : formatWorkingHours(record.workingMinutes)}
                        </td>

                        <td className="px-5 py-4">
                          <StatusBadge status={record.employeeStatus} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 p-5">
              <p className="text-xs text-slate-500">
                Page {filters.PageNumber}
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={filters.PageNumber === 1 || loading}
                  onClick={() => handlePageChange(filters.PageNumber - 1)}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>

                <span className="px-2 text-sm font-semibold text-[#293751]">
                  {filters.PageNumber}
                </span>

                <button
                  type="button"
                  disabled={attendance.length < filters.PageSize || loading}
                  onClick={() => handlePageChange(filters.PageNumber + 1)}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
};

export default Attendance;
