
import { useCallback, useEffect, useState } from "react";
import api from "../API/axios";

// Initial filters
const initialFilters = {
  Status: "",
  DepartmentId: "",
  FromDate: "",
  ToDate: "",
  PageNumber: 1,
  PageSize: 10,
};

// Status styles
const statusStyles = {
  APPROVED: "bg-emerald-50 text-emerald-600",
  REJECTED: "bg-red-50 text-red-500",
  PENDING: "bg-amber-50 text-amber-600",
};

// Format date
const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

// Calculate leave duration (inclusive)
const calculateDays = (fromDate, toDate) => {
  if (!fromDate || !toDate) return "—";

  const start = new Date(fromDate);
  const end = new Date(toDate);

  const difference = Math.round(
    (Date.UTC(end.getFullYear(), end.getMonth(), end.getDate()) -
      Date.UTC(start.getFullYear(), start.getMonth(), start.getDate())) /
      (1000 * 60 * 60 * 24)
  );

  return difference >= 0 ? difference + 1 : "—";
};

// Status badge
const StatusBadge = ({ status }) => {
  const normalizedStatus = status?.toUpperCase();

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
        statusStyles[normalizedStatus] ||
        "bg-slate-100 text-slate-600"
      }`}
    >
      {status || "—"}
    </span>
  );
};

const LeaveRequest = () => {
  // Leave records
  const [leaveRequests, setLeaveRequests] = useState([]);

  // Departments
  const [departments, setDepartments] = useState([]);
  const [departmentLoading, setDepartmentLoading] = useState(false);
  const [departmentError, setDepartmentError] = useState("");

  // Pagination
  const [pagination, setPagination] = useState({
    totalRecords: 0,
    pageNumber: 1,
    pageSize: 10,
    totalPages: 0,
  });

  // Pending leave count
  const [totalPending, setTotalPending] = useState(0);

  // Loading and error states
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  // Filters
  const [filters, setFilters] = useState({
    ...initialFilters,
  });

  // Refresh trigger
  const [refreshKey, setRefreshKey] = useState(0);

  // Approve / Reject modal
  const [selectedLeave, setSelectedLeave] = useState(null);
  const [actionType, setActionType] = useState("");
  const [remarks, setRemarks] = useState("");
  const [actionError, setActionError] = useState("");

  // -----------------------------------
  // Fetch Departments
  // -----------------------------------

  useEffect(() => {
    const controller = new AbortController();

    const fetchDepartments = async () => {
      try {
        setDepartmentLoading(true);
        setDepartmentError("");

        const response = await api.get("/Departments", {
          signal: controller.signal,
        });

        setDepartments(
          Array.isArray(response.data) ? response.data : []
        );
      } catch (err) {
        if (
          err.name === "CanceledError" ||
          err.code === "ERR_CANCELED"
        ) {
          return;
        }

        console.error("Department API error:", err);
        setDepartmentError("Failed to load departments.");
      } finally {
        if (!controller.signal.aborted) {
          setDepartmentLoading(false);
        }
      }
    };

    fetchDepartments();

    return () => controller.abort();
  }, []);

  // -----------------------------------
  // Fetch Leave Requests
  // -----------------------------------

  useEffect(() => {
    const controller = new AbortController();

    const fetchLeaveRequests = async () => {
      try {
        setLoading(true);
        setError("");

        const params = Object.fromEntries(
          Object.entries(filters).filter(
            ([key, value]) =>
              value !== "" &&
              value !== null &&
              value !== undefined
          )
        );

        const response = await api.get("/Leave", {
          params,
          signal: controller.signal,
        });

        const data = response.data;

        setLeaveRequests(data.items || []);

        setPagination({
          totalRecords: data.totalRecords ?? 0,
          pageNumber: data.pageNumber ?? filters.PageNumber,
          pageSize: data.pageSize ?? filters.PageSize,
          totalPages: data.totalPages ?? 0,
        });
      } catch (err) {
        if (
          err.name === "CanceledError" ||
          err.code === "ERR_CANCELED"
        ) {
          return;
        }

        console.error("Leave API error:", err);
        setError("Failed to load leave requests. Please try again.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    const timer = setTimeout(fetchLeaveRequests, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [filters, refreshKey]);

  // -----------------------------------
  // Fetch Pending Leave Count
  // -----------------------------------

  const fetchPendingCount = useCallback(async (signal) => {
    try {
      const response = await api.get(
        "/Leave/total-pending-leave-requests",
        { signal }
      );

      setTotalPending(
        response.data.totalPendingLeaveRequests ?? 0
      );
    } catch (err) {
      if (
        err.name === "CanceledError" ||
        err.code === "ERR_CANCELED"
      ) {
        return;
      }

      console.error("Pending leave count error:", err);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    fetchPendingCount(controller.signal);

    return () => controller.abort();
  }, [fetchPendingCount, refreshKey]);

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
  // Reset Filters
  // -----------------------------------

  const resetFilters = () => {
    setFilters({ ...initialFilters });
  };

  // -----------------------------------
  // Pagination
  // -----------------------------------

  const handlePageChange = (page) => {
    if (page < 1 || page > pagination.totalPages) return;

    setFilters((prev) => ({
      ...prev,
      PageNumber: page,
    }));
  };

  // -----------------------------------
  // Open Approve / Reject Modal
  // -----------------------------------

  const openActionModal = (leave, action) => {
    setSelectedLeave(leave);
    setActionType(action);
    setRemarks("");
    setActionError("");
  };

  // -----------------------------------
  // Close Modal
  // -----------------------------------

  const closeActionModal = () => {
    if (actionLoading) return;

    setSelectedLeave(null);
    setActionType("");
    setRemarks("");
    setActionError("");
  };

  // -----------------------------------
  // Approve / Reject Leave Request
  // -----------------------------------

  const handleLeaveAction = async () => {
    if (!selectedLeave) return;

    try {
      setActionLoading(true);
      setActionError("");

      // Backend gets the approver EmployeeId
      // from the authenticated user's cookie.
      const payload = {
        leaveId: selectedLeave.leaveId,
        remarks: remarks.trim() || null,
      };

      const endpoint =
        actionType === "approve"
          ? "/Leave/approve"
          : "/Leave/reject";

      await api.put(endpoint, payload);

      setSelectedLeave(null);
      setActionType("");
      setRemarks("");

      // Refresh leave records and pending count
      setRefreshKey((prev) => prev + 1);
    } catch (err) {
      console.error("Leave action error:", err);

      setActionError(
        err.response?.data?.message ||
          err.response?.data?.Message ||
          "Failed to process leave request. Please try again."
      );
    } finally {
      setActionLoading(false);
    }
  };

  // -----------------------------------
  // JSX
  // -----------------------------------

  return (
    <section className="space-y-6 p-6 max-md:p-4">

      {/* Page Heading */}

      <div>
        <h1 className="text-[26px] font-bold text-[#24324d]">
          Leave Management
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Review, approve and manage employee leave requests
        </p>
      </div>

      {/* Pending Requests Card */}

      <div className="max-w-sm rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold text-slate-500">
            Pending Requests
          </p>

          <div className="rounded-lg bg-amber-50 p-2 text-amber-600">
            <svg
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <circle
                cx="12"
                cy="12"
                r="9"
                strokeWidth="1.8"
              />

              <path
                strokeLinecap="round"
                strokeWidth="1.8"
                d="M12 7v5l3 2"
              />
            </svg>
          </div>
        </div>

        <h2 className="mt-3 text-2xl font-bold text-amber-600">
          {totalPending}
        </h2>

        <p className="mt-1 text-xs text-slate-400">
          Awaiting approval
        </p>
      </div>

      {/* Leave Filters */}

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">

        <div className="mb-4">
          <h3 className="text-base font-bold text-[#293751]">
            Leave Request Filters
          </h3>

          <p className="mt-1 text-xs text-slate-400">
            Filter requests by status, department and leave dates
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">

          {/* Status */}

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-500">
              Leave Status
            </label>

            <select
              value={filters.Status}
              onChange={(e) =>
                handleFilterChange("Status", e.target.value)
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            >
              <option value="">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>

          {/* Department Dropdown */}

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-500">
              Department
            </label>

            <select
              value={filters.DepartmentId}
              onChange={(e) =>
                handleFilterChange("DepartmentId", e.target.value)
              }
              disabled={departmentLoading}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-50"
            >
              <option value="">
                {departmentLoading
                  ? "Loading departments..."
                  : "All Departments"}
              </option>

              {departments.map((department) => (
                <option
                  key={department.departmentId}
                  value={department.departmentId}
                >
                  {department.departmentName}
                </option>
              ))}
            </select>

            {departmentError && (
              <p className="mt-1 text-xs text-red-500">
                {departmentError}
              </p>
            )}
          </div>

          {/* From Date */}

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-500">
              From Date
            </label>

            <input
              type="date"
              value={filters.FromDate}
              max={filters.ToDate || undefined}
              onChange={(e) =>
                handleFilterChange("FromDate", e.target.value)
              }
              className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {/* To Date */}

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-500">
              To Date
            </label>

            <input
              type="date"
              value={filters.ToDate}
              min={filters.FromDate || undefined}
              onChange={(e) =>
                handleFilterChange("ToDate", e.target.value)
              }
              className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            />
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

      {/* Leave Requests Table */}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
          <div>
            <h3 className="text-lg font-bold text-[#293751]">
              Leave Requests
            </h3>

            <p className="mt-1 text-xs text-slate-400">
              Review employee leave applications
            </p>
          </div>

          <span className="rounded-lg bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-500">
            {pagination.totalRecords} records
          </span>
        </div>

        {/* Loading / Error / Empty */}

        {loading ? (
          <div className="p-12 text-center text-sm text-slate-400">
            Loading leave requests...
          </div>
        ) : error ? (
          <div className="p-12 text-center">
            <p className="text-sm text-red-500">{error}</p>

            <button
              type="button"
              onClick={() => setRefreshKey((prev) => prev + 1)}
              className="mt-3 text-sm font-semibold text-blue-600 hover:underline"
            >
              Try again
            </button>
          </div>
        ) : leaveRequests.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-slate-500">
              No leave requests found
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Try changing your filters.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1400px]">

                <thead className="bg-slate-50">
                  <tr>
                    {[
                      "Leave ID",
                      "Employee",
                      "Department",
                      "Leave Type",
                      "From Date",
                      "To Date",
                      "Days",
                      "Reason",
                      "Status",
                      "Approver",
                      "Remarks",
                      "Actions",
                    ].map((heading) => (
                      <th
                        key={heading}
                        className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-500"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">

                  {leaveRequests.map((record) => {
                    const isPending =
                      record.status?.toUpperCase() === "PENDING";

                    return (
                      <tr
                        key={record.leaveId}
                        className="transition hover:bg-blue-50"
                      >

                        {/* Leave ID */}

                        <td className="px-5 py-4 text-sm font-medium text-slate-600">
                          #{record.leaveId}
                        </td>

                        {/* Employee */}

                        <td className="px-5 py-4">
                          <p className="whitespace-nowrap text-sm font-semibold text-[#293751]">
                            {record.employeeName}
                          </p>

                          <p className="mt-1 text-xs text-[#526fee]">
                            {record.employeeCode}
                          </p>
                        </td>

                        {/* Department */}

                        <td className="px-5 py-4 text-sm text-slate-600">
                          {record.departmentName || "—"}
                        </td>

                        {/* Leave Type */}

                        <td className="px-5 py-4 text-sm font-medium text-slate-600">
                          {record.leaveTypeName}
                        </td>

                        {/* From Date */}

                        <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-600">
                          {formatDate(record.fromDate)}
                        </td>

                        {/* To Date */}

                        <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-600">
                          {formatDate(record.toDate)}
                        </td>

                        {/* Days */}

                        <td className="px-5 py-4 text-sm font-semibold text-[#293751]">
                          {calculateDays(
                            record.fromDate,
                            record.toDate
                          )}
                        </td>

                        {/* Reason */}

                        <td className="max-w-[180px] px-5 py-4 text-sm text-slate-600">
                          <p
                            className="truncate"
                            title={record.reason}
                          >
                            {record.reason || "—"}
                          </p>
                        </td>

                        {/* Status */}

                        <td className="px-5 py-4">
                          <StatusBadge status={record.status} />
                        </td>

                        {/* Approver */}

                        <td className="px-5 py-4 text-sm text-slate-600">
                          {record.approverName || "—"}
                        </td>

                        {/* Remarks */}

                        <td className="max-w-[180px] px-5 py-4 text-sm text-slate-600">
                          <p
                            className="truncate"
                            title={record.remarks}
                          >
                            {record.remarks || "—"}
                          </p>
                        </td>

                        {/* Actions */}

                        <td className="px-5 py-4">
                          {isPending ? (
                            <div className="flex items-center gap-2">

                              <button
                                type="button"
                                onClick={() =>
                                  openActionModal(record, "approve")
                                }
                                className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-600 transition hover:bg-emerald-100"
                              >
                                Approve
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  openActionModal(record, "reject")
                                }
                                className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-500 transition hover:bg-red-100"
                              >
                                Reject
                              </button>

                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">
                              Processed
                            </span>
                          )}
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
                Showing page {pagination.pageNumber} of{" "}
                {pagination.totalPages} ({pagination.totalRecords} records)
              </p>

              <div className="flex items-center gap-2">

                <button
                  type="button"
                  disabled={
                    pagination.pageNumber <= 1 || loading
                  }
                  onClick={() =>
                    handlePageChange(pagination.pageNumber - 1)
                  }
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>

                <span className="px-2 text-sm font-semibold text-[#293751]">
                  {pagination.pageNumber}
                </span>

                <button
                  type="button"
                  disabled={
                    pagination.pageNumber >= pagination.totalPages ||
                    loading
                  }
                  onClick={() =>
                    handlePageChange(pagination.pageNumber + 1)
                  }
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>

              </div>
            </div>
          </>
        )}
      </div>

      {/* Approve / Reject Modal */}

      {selectedLeave && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeActionModal();
          }}
        >
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">

            {/* Modal Heading */}

            <div className="mb-5">
              <h3 className="text-lg font-bold text-[#293751]">
                {actionType === "approve"
                  ? "Approve Leave Request"
                  : "Reject Leave Request"}
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Leave request #{selectedLeave.leaveId} ·{" "}
                {selectedLeave.employeeName}
              </p>
            </div>

            {/* Leave Details */}

            <div className="mb-5 rounded-lg bg-slate-50 p-4">
              <p className="text-xs font-semibold text-slate-500">
                Leave Details
              </p>

              <p className="mt-2 text-sm font-semibold text-[#293751]">
                {selectedLeave.leaveTypeName}
              </p>

              <p className="mt-1 text-xs text-slate-500">
                {formatDate(selectedLeave.fromDate)} -{" "}
                {formatDate(selectedLeave.toDate)}
              </p>

              <p className="mt-2 text-sm text-slate-600">
                {selectedLeave.reason || "No reason provided"}
              </p>
            </div>

            {/* Remarks */}

            <div>
              <label className="mb-2 block text-xs font-semibold text-slate-500">
                Remarks (Optional)
              </label>

              <textarea
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                rows={3}
                placeholder="Enter your remarks..."
                className="w-full resize-none rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            {/* Action Error */}

            {actionError && (
              <p className="mt-3 text-sm text-red-500">
                {actionError}
              </p>
            )}

            {/* Modal Buttons */}

            <div className="mt-6 flex justify-end gap-3">

              <button
                type="button"
                disabled={actionLoading}
                onClick={closeActionModal}
                className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={actionLoading}
                onClick={handleLeaveAction}
                className={`rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${
                  actionType === "approve"
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : "bg-red-500 hover:bg-red-600"
                }`}
              >
                {actionLoading
                  ? "Processing..."
                  : actionType === "approve"
                    ? "Confirm Approval"
                    : "Confirm Rejection"}
              </button>

            </div>

          </div>
        </div>
      )}

    </section>
  );
};

export default LeaveRequest;
