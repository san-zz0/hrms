
import { useCallback, useEffect, useState } from "react";
import api from "../API/axios";
import {
  Search,
  Plus,
  X,
  RotateCcw,
  LoaderCircle,
  ChevronLeft,
  ChevronRight,
  Wallet,
  CheckCircle2,
  Clock,
  Ban,
  Pencil,
  CreditCard,
} from "lucide-react";

const getErrorMessage = (error) => {
  const data = error.response?.data;

  if (typeof data === "string") return data;

  return (
    data?.message ||
    data?.title ||
    error.message ||
    "Something went wrong."
  );
};

const getArray = (data, keys = []) => {
  if (Array.isArray(data)) return data;

  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key];
  }

  return [];
};

const getToday = () => {
  const date = new Date();

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
};

const formatCurrency = (amount) =>
  Number(amount || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  });

const getStatusStyle = (status) => {
  switch (status?.toLowerCase()) {
    case "paid":
      return "bg-green-50 text-green-700 border-green-200";

    case "processed":
      return "bg-blue-50 text-blue-700 border-blue-200";

    case "cancelled":
      return "bg-red-50 text-red-600 border-red-200";

    case "pending":
      return "bg-amber-50 text-amber-700 border-amber-200";

    default:
      return "bg-slate-50 text-slate-600 border-slate-200";
  }
};

const getStatusIcon = (status) => {
  switch (status?.toLowerCase()) {
    case "paid":
      return <CheckCircle2 size={13} />;

    case "processed":
      return <Wallet size={13} />;

    case "cancelled":
      return <Ban size={13} />;

    default:
      return <Clock size={13} />;
  }
};

const getCurrentMonth = () => new Date().getMonth() + 1;
const getCurrentYear = () => new Date().getFullYear();

const months = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const Payroll = () => {
  const [payrolls, setPayrolls] = useState([]);
  const [departments, setDepartments] = useState([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Month and year
  const [month, setMonth] = useState(getCurrentMonth());
  const [year, setYear] = useState(getCurrentYear());

  // Payroll status summary
  const [summary, setSummary] = useState({
    pendingCount: 0,
    processedCount: 0,
    paidCount: 0,
    cancelledCount: 0,
  });

  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState("");

  // Filters
  const [departmentId, setDepartmentId] = useState("");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");

  // Pagination
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalRecords, setTotalRecords] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  // Generate payroll
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [generateMonth, setGenerateMonth] = useState(getCurrentMonth());
  const [generateYear, setGenerateYear] = useState(getCurrentYear());
  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState("");

  // Deduction modal
  const [showDeductionModal, setShowDeductionModal] = useState(false);
  const [selectedPayroll, setSelectedPayroll] = useState(null);
  const [deduction, setDeduction] = useState("");
  const [updatingDeduction, setUpdatingDeduction] = useState(false);
  const [deductionError, setDeductionError] = useState("");

  // Mark as paid modal
  const [showPaidModal, setShowPaidModal] = useState(false);
  const [paidDate, setPaidDate] = useState(getToday());
  const [markingPaid, setMarkingPaid] = useState(false);
  const [paidError, setPaidError] = useState("");

  const [processingId, setProcessingId] = useState(null);

  // -----------------------------------
  // API CALLS
  // -----------------------------------

  const fetchPayrolls = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/Payroll/GetPayrollByMonth", {
        params: {
          month,
          year,
          departmentId: departmentId || null,
          status: status || null,
          pageNumber,
          pageSize,
        },
      });

      const result = response.data;

      setPayrolls(
        getArray(result, ["items", "Items", "data", "Data"])
      );

      setTotalRecords(
        Number(result?.totalRecords ?? result?.TotalRecords ?? 0)
      );

      setTotalPages(
        Number(result?.totalPages ?? result?.TotalPages ?? 0)
      );
    } catch (err) {
      setError(getErrorMessage(err));
      setPayrolls([]);
      setTotalRecords(0);
      setTotalPages(0);
    } finally {
      setLoading(false);
    }
  }, [month, year, departmentId, status, pageNumber, pageSize]);

  const fetchPayrollSummary = useCallback(async () => {
    try {
      setSummaryLoading(true);
      setSummaryError("");

      const response = await api.get("/Payroll/status-summary", {
        params: {
          month,
          year,
        },
      });

      setSummary({
        pendingCount: response.data?.pendingCount ?? 0,
        processedCount: response.data?.processedCount ?? 0,
        paidCount: response.data?.paidCount ?? 0,
        cancelledCount: response.data?.cancelledCount ?? 0,
      });
    } catch (err) {
      setSummaryError(getErrorMessage(err));

      setSummary({
        pendingCount: 0,
        processedCount: 0,
        paidCount: 0,
        cancelledCount: 0,
      });
    } finally {
      setSummaryLoading(false);
    }
  }, [month, year]);

  const fetchDepartments = useCallback(async () => {
    try {
      const response = await api.get("/Departments/designation");

      setDepartments(getArray(response.data));
    } catch (err) {
      console.error("Failed to fetch departments:", err);
    }
  }, []);

  useEffect(() => {
    fetchPayrolls();
  }, [fetchPayrolls]);

  useEffect(() => {
    fetchPayrollSummary();
  }, [fetchPayrollSummary]);

  useEffect(() => {
    fetchDepartments();
  }, [fetchDepartments]);

  // -----------------------------------
  // DEPARTMENT
  // -----------------------------------

  const getDepartmentName = (id) => {
    const department = departments.find(
      (item) => Number(item.departmentId) === Number(id)
    );

    return department?.departmentName || "—";
  };

  // -----------------------------------
  // FILTER HANDLERS
  // -----------------------------------

  const handleMonthChange = (value) => {
    setMonth(Number(value));
    setPageNumber(1);
  };

  const handleYearChange = (value) => {
    setYear(Number(value));
    setPageNumber(1);
  };

  const handleDepartmentChange = (value) => {
    setDepartmentId(value);
    setPageNumber(1);
  };

  const handleStatusChange = (value) => {
    setStatus(value);
    setPageNumber(1);
  };

  const handlePageSizeChange = (value) => {
    setPageSize(Number(value));
    setPageNumber(1);
  };

  const resetFilters = () => {
    setMonth(getCurrentMonth());
    setYear(getCurrentYear());
    setDepartmentId("");
    setStatus("");
    setSearch("");
    setPageNumber(1);
  };

  // -----------------------------------
  // GENERATE PAYROLL
  // -----------------------------------

  const openGenerateModal = () => {
    setGenerateMonth(month);
    setGenerateYear(year);
    setGenerateError("");
    setShowGenerateModal(true);
  };

  const handleGeneratePayroll = async (e) => {
    e.preventDefault();

    try {
      setGenerating(true);
      setGenerateError("");

      const response = await api.post("/Payroll/generate", {
        month: Number(generateMonth),
        year: Number(generateYear),
      });

      const result = response.data;

      setShowGenerateModal(false);

      setMonth(Number(generateMonth));
      setYear(Number(generateYear));
      setDepartmentId("");
      setStatus("");
      setSearch("");
      setPageNumber(1);

      alert(
        `${result?.message || "Payroll generation completed."}\nGenerated records: ${result?.generatedCount ?? 0}`
      );
    } catch (err) {
      setGenerateError(getErrorMessage(err));
    } finally {
      setGenerating(false);
    }
  };

  // -----------------------------------
  // UPDATE DEDUCTION
  // -----------------------------------

  const openDeductionModal = (payroll) => {
    setSelectedPayroll(payroll);
    setDeduction(String(payroll.totalDeductions ?? 0));
    setDeductionError("");
    setShowDeductionModal(true);
  };

  const handleUpdateDeduction = async (e) => {
    e.preventDefault();

    if (
      deduction === "" ||
      !Number.isFinite(Number(deduction)) ||
      Number(deduction) < 0
    ) {
      setDeductionError("Please enter a valid deduction amount.");
      return;
    }

    if (Number(deduction) > Number(selectedPayroll.grossSalary)) {
      setDeductionError(
        "Deduction cannot exceed the gross salary."
      );
      return;
    }

    try {
      setUpdatingDeduction(true);
      setDeductionError("");

      await api.put("/Payroll/UpdateDeduction", null, {
        params: {
          payRollId: selectedPayroll.payRollId,
          totalDeductions: Number(deduction),
        },
      });

      setShowDeductionModal(false);
      setSelectedPayroll(null);

      await fetchPayrolls();
    } catch (err) {
      setDeductionError(getErrorMessage(err));
    } finally {
      setUpdatingDeduction(false);
    }
  };

  // -----------------------------------
  // MARK AS PAID
  // -----------------------------------

  const openPaidModal = (payroll) => {
    setSelectedPayroll(payroll);
    setPaidDate(getToday());
    setPaidError("");
    setShowPaidModal(true);
  };

  const handleMarkAsPaid = async (e) => {
    e.preventDefault();

    if (!paidDate) {
      setPaidError("Please select a payment date.");
      return;
    }

    try {
      setMarkingPaid(true);
      setPaidError("");

      await api.put("/Payroll/MarkAsPaid", {
        payRollId: selectedPayroll.payRollId,
        paidDate,
      });

      setShowPaidModal(false);
      setSelectedPayroll(null);

      await Promise.all([
        fetchPayrolls(),
        fetchPayrollSummary(),
      ]);
    } catch (err) {
      setPaidError(getErrorMessage(err));
    } finally {
      setMarkingPaid(false);
    }
  };

  // -----------------------------------
  // CANCEL PAYROLL
  // -----------------------------------

  const handleCancelPayroll = async (payroll) => {
    const confirmed = window.confirm(
      `Are you sure you want to cancel payroll #${payroll.payRollId} for ${payroll.employeeName}?`
    );

    if (!confirmed) return;

    try {
      setProcessingId(payroll.payRollId);

      await api.put(
        `/Payroll/CancelPayroll/${payroll.payRollId}`
      );

      await Promise.all([
        fetchPayrolls(),
        fetchPayrollSummary(),
      ]);
    } catch (err) {
      alert(getErrorMessage(err));
    } finally {
      setProcessingId(null);
    }
  };

  // -----------------------------------
  // SEARCH
  // -----------------------------------

  const filteredPayrolls = payrolls.filter((payroll) => {
    const value = search.toLowerCase().trim();

    return (
      payroll.employeeCode?.toLowerCase().includes(value) ||
      payroll.employeeName?.toLowerCase().includes(value) ||
      getDepartmentName(payroll.departmentId)
        .toLowerCase()
        .includes(value)
    );
  });

  // -----------------------------------
  // PAGINATION
  // -----------------------------------

  const startRecord =
    totalRecords === 0 ? 0 : (pageNumber - 1) * pageSize + 1;

  const endRecord = Math.min(pageNumber * pageSize, totalRecords);

  // -----------------------------------
  // JSX
  // -----------------------------------

  return (
    <section className="space-y-6 p-6 max-md:p-4">

      {/* Page Heading */}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-bold text-[#24324d]">
            Payroll
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Generate and manage employee payroll records
          </p>
        </div>

        <button
          type="button"
          onClick={openGenerateModal}
          className="flex items-center gap-2 rounded-lg bg-[#293751] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1e2a40]"
        >
          <Plus size={16} />
          Generate Payroll
        </button>
      </div>

      {/* Summary Cards */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        {/* Pending */}

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Pending Payrolls
            </p>

            <div className="rounded-lg bg-amber-50 p-2 text-amber-600">
              <Clock size={19} />
            </div>
          </div>

          <h3 className="mt-3 text-xl font-bold text-[#293751]">
            {summaryLoading ? "..." : summary.pendingCount}
          </h3>
        </div>

        {/* Processed */}

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Processed Payrolls
            </p>

            <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
              <Wallet size={19} />
            </div>
          </div>

          <h3 className="mt-3 text-xl font-bold text-[#293751]">
            {summaryLoading ? "..." : summary.processedCount}
          </h3>
        </div>

        {/* Paid */}

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Paid Payrolls
            </p>

            <div className="rounded-lg bg-green-50 p-2 text-green-600">
              <CheckCircle2 size={19} />
            </div>
          </div>

          <h3 className="mt-3 text-xl font-bold text-[#293751]">
            {summaryLoading ? "..." : summary.paidCount}
          </h3>
        </div>

        {/* Cancelled */}

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Cancelled Payrolls
            </p>

            <div className="rounded-lg bg-red-50 p-2 text-red-500">
              <Ban size={19} />
            </div>
          </div>

          <h3 className="mt-3 text-xl font-bold text-[#293751]">
            {summaryLoading ? "..." : summary.cancelledCount}
          </h3>
        </div>

      </div>

      {summaryError && (
        <p className="text-sm text-red-500">
          Failed to load payroll summary: {summaryError}
        </p>
      )}

      {/* Payroll Records */}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
          <div>
            <h3 className="text-lg font-bold text-[#293751]">
              Payroll Records
            </h3>

            <p className="mt-1 text-xs text-slate-400">
              View and manage monthly employee payroll
            </p>
          </div>
        </div>

        {/* Filters */}

        <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 p-5">

          <div className="relative w-full sm:max-w-xs">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search employee..."
              className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-sm text-slate-600 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <select
            value={month}
            onChange={(e) => handleMonthChange(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-600 outline-none focus:border-blue-400"
          >
            {months.map((name, index) => (
              <option key={name} value={index + 1}>
                {name}
              </option>
            ))}
          </select>

          <select
            value={year}
            onChange={(e) => handleYearChange(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-600 outline-none focus:border-blue-400"
          >
            {Array.from(
              { length: 6 },
              (_, index) => getCurrentYear() - 3 + index
            ).map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>

          <select
            value={departmentId}
            onChange={(e) => handleDepartmentChange(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-600 outline-none focus:border-blue-400"
          >
            <option value="">All Departments</option>

            {departments.map((department) => (
              <option
                key={department.departmentId}
                value={department.departmentId}
              >
                {department.departmentName}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => handleStatusChange(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-600 outline-none focus:border-blue-400"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="processed">Processed</option>
            <option value="paid">Paid</option>
            <option value="cancelled">Cancelled</option>
          </select>

          {(departmentId || status || search ||
            month !== getCurrentMonth() ||
            year !== getCurrentYear()) && (
            <button
              type="button"
              onClick={resetFilters}
              className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              <RotateCcw size={15} />
              Reset
            </button>
          )}
        </div>

        {/* Loading / Error / Empty */}

        {loading ? (
          <div className="p-12 text-center text-sm text-slate-400">
            <LoaderCircle
              size={20}
              className="mx-auto mb-2 animate-spin"
            />
            Loading payroll records...
          </div>
        ) : error ? (
          <div className="p-12 text-center">
            <p className="text-sm text-red-500">{error}</p>

            <button
              type="button"
              onClick={fetchPayrolls}
              className="mt-3 text-sm font-semibold text-blue-600 hover:underline"
            >
              Try again
            </button>
          </div>
        ) : filteredPayrolls.length === 0 ? (
          <div className="p-12 text-center">
            <Wallet
              size={28}
              className="mx-auto mb-3 text-slate-300"
            />

            <p className="text-sm font-medium text-slate-500">
              No payroll records found
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Try changing the month, year or filters.
            </p>
          </div>
        ) : (
          <>
            {/* Table */}

            <div className="overflow-x-auto">
              <table className="w-full min-w-[1150px]">
                <thead className="bg-slate-50">
                  <tr>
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
                      Gross Salary
                    </th>

                    <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                      Deductions
                    </th>

                    <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                      Net Salary
                    </th>

                    <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                      Status
                    </th>

                    <th className="px-5 py-4 text-center text-xs font-bold uppercase tracking-wide text-slate-500">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredPayrolls.map((payroll) => {
                    const isPending =
                      payroll.status?.toLowerCase() === "pending";

                    const isProcessed =
                      payroll.status?.toLowerCase() === "processed";

                    const isPaid =
                      payroll.status?.toLowerCase() === "paid";

                    const isCancelled =
                      payroll.status?.toLowerCase() === "cancelled";

                    const isProcessing =
                      processingId === payroll.payRollId;

                    return (
                      <tr
                        key={payroll.payRollId}
                        className="transition hover:bg-blue-50"
                      >
                        <td className="px-5 py-4 text-sm font-semibold text-[#526fee]">
                          {payroll.employeeCode}
                        </td>

                        <td className="px-5 py-4 text-sm font-semibold text-[#293751]">
                          {payroll.employeeName}
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-600">
                          {getDepartmentName(payroll.departmentId)}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-600">
                          {formatCurrency(payroll.grossSalary)}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-600">
                          {formatCurrency(payroll.totalDeductions)}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-sm font-semibold text-[#293751]">
                          {formatCurrency(payroll.netSalary)}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold capitalize ${getStatusStyle(payroll.status)}`}
                          >
                            {getStatusIcon(payroll.status)}
                            {payroll.status}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center justify-center gap-1">

                            {/* Edit Deduction */}

                            {(isPending || isProcessed) && (
                              <button
                                type="button"
                                onClick={() =>
                                  openDeductionModal(payroll)
                                }
                                title="Update deduction"
                                className="rounded-lg p-2 text-slate-500 transition hover:bg-blue-100 hover:text-blue-600"
                              >
                                <Pencil size={16} />
                              </button>
                            )}

                            {/* Mark as Paid */}

                            {isProcessed && (
                              <button
                                type="button"
                                onClick={() =>
                                  openPaidModal(payroll)
                                }
                                title="Mark as paid"
                                className="rounded-lg p-2 text-slate-500 transition hover:bg-green-100 hover:text-green-600"
                              >
                                <CheckCircle2 size={17} />
                              </button>
                            )}

                            {/* Cancel */}

                            {(isPending || isProcessed) && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleCancelPayroll(payroll)
                                }
                                disabled={isProcessing}
                                title="Cancel payroll"
                                className="rounded-lg p-2 text-slate-500 transition hover:bg-red-100 hover:text-red-600 disabled:opacity-40"
                              >
                                {isProcessing ? (
                                  <LoaderCircle
                                    size={16}
                                    className="animate-spin"
                                  />
                                ) : (
                                  <X size={17} />
                                )}
                              </button>
                            )}

                            {(isPaid || isCancelled) && (
                              <span className="px-2 text-xs text-slate-400">
                                No actions
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 p-5">
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-xs text-slate-500">
                  Showing{" "}
                  <span className="font-semibold text-[#293751]">
                    {startRecord}-{endRecord}
                  </span>{" "}
                  of{" "}
                  <span className="font-semibold text-[#293751]">
                    {totalRecords}
                  </span>{" "}
                  records
                </p>

                <select
                  value={pageSize}
                  onChange={(e) =>
                    handlePageSizeChange(e.target.value)
                  }
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-600 outline-none focus:border-blue-400"
                >
                  <option value={5}>5 per page</option>
                  <option value={10}>10 per page</option>
                  <option value={20}>20 per page</option>
                  <option value={50}>50 per page</option>
                  <option value={100}>100 per page</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPageNumber((prev) => prev - 1)}
                  disabled={pageNumber <= 1 || loading}
                  className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={16} />
                  Previous
                </button>

                <span className="px-2 text-sm font-semibold text-[#293751]">
                  {pageNumber} / {Math.max(totalPages, 1)}
                </span>

                <button
                  type="button"
                  onClick={() => setPageNumber((prev) => prev + 1)}
                  disabled={pageNumber >= totalPages || loading}
                  className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Generate Payroll Modal */}

      {showGenerateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">

            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <h3 className="text-lg font-bold text-[#293751]">
                Generate Payroll
              </h3>

              <button
                type="button"
                onClick={() => setShowGenerateModal(false)}
                disabled={generating}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100"
              >
                <X size={19} />
              </button>
            </div>

            <form
              onSubmit={handleGeneratePayroll}
              className="space-y-5 p-5"
            >
              <p className="text-sm text-slate-500">
                Select the month and year for which you want to
                generate employee payroll.
              </p>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-600">
                  Month
                </label>

                <select
                  value={generateMonth}
                  onChange={(e) =>
                    setGenerateMonth(Number(e.target.value))
                  }
                  required
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-600 outline-none focus:border-blue-400"
                >
                  {months.map((name, index) => (
                    <option key={name} value={index + 1}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-600">
                  Year
                </label>

                <input
                  type="number"
                  min="1"
                  max="32767"
                  value={generateYear}
                  onChange={(e) =>
                    setGenerateYear(Number(e.target.value))
                  }
                  required
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-600 outline-none focus:border-blue-400"
                />
              </div>

              {generateError && (
                <p className="text-sm text-red-500">
                  {generateError}
                </p>
              )}

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setShowGenerateModal(false)}
                  disabled={generating}
                  className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={generating}
                  className="flex items-center gap-2 rounded-lg bg-[#293751] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1e2a40] disabled:opacity-50"
                >
                  {generating && (
                    <LoaderCircle
                      size={16}
                      className="animate-spin"
                    />
                  )}

                  {generating ? "Generating..." : "Generate"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Update Deduction Modal */}

      {showDeductionModal && selectedPayroll && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">

            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <h3 className="text-lg font-bold text-[#293751]">
                Update Deduction
              </h3>

              <button
                type="button"
                onClick={() => setShowDeductionModal(false)}
                disabled={updatingDeduction}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100"
              >
                <X size={19} />
              </button>
            </div>

            <form
              onSubmit={handleUpdateDeduction}
              className="space-y-4 p-5"
            >
              <div className="rounded-lg bg-slate-50 p-4">
                <p className="text-sm font-semibold text-[#293751]">
                  {selectedPayroll.employeeName}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  {selectedPayroll.employeeCode}
                </p>

                <div className="mt-3 flex justify-between text-sm">
                  <span className="text-slate-500">
                    Gross Salary
                  </span>

                  <span className="font-semibold text-[#293751]">
                    {formatCurrency(selectedPayroll.grossSalary)}
                  </span>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-600">
                  Total Deductions
                </label>

                <input
                  type="number"
                  min="0"
                  max={selectedPayroll.grossSalary}
                  step="0.01"
                  value={deduction}
                  onChange={(e) => setDeduction(e.target.value)}
                  required
                  placeholder="Enter deduction amount"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-600 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div className="flex justify-between rounded-lg bg-slate-50 px-4 py-3">
                <span className="text-sm font-semibold text-slate-600">
                  Net Salary Preview
                </span>

                <span className="text-base font-bold text-[#293751]">
                  {formatCurrency(
                    Number(selectedPayroll.grossSalary || 0) -
                      Number(deduction || 0)
                  )}
                </span>
              </div>

              {deductionError && (
                <p className="text-sm text-red-500">
                  {deductionError}
                </p>
              )}

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setShowDeductionModal(false)}
                  disabled={updatingDeduction}
                  className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={updatingDeduction}
                  className="flex items-center gap-2 rounded-lg bg-[#293751] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1e2a40] disabled:opacity-50"
                >
                  {updatingDeduction && (
                    <LoaderCircle
                      size={16}
                      className="animate-spin"
                    />
                  )}

                  {updatingDeduction ? "Updating..." : "Update"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Mark As Paid Modal */}

      {showPaidModal && selectedPayroll && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">

            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <h3 className="text-lg font-bold text-[#293751]">
                Mark Payroll as Paid
              </h3>

              <button
                type="button"
                onClick={() => setShowPaidModal(false)}
                disabled={markingPaid}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100"
              >
                <X size={19} />
              </button>
            </div>

            <form
              onSubmit={handleMarkAsPaid}
              className="space-y-4 p-5"
            >
              <div className="rounded-lg bg-slate-50 p-4">
                <p className="text-sm font-semibold text-[#293751]">
                  {selectedPayroll.employeeName}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  {selectedPayroll.employeeCode}
                </p>

                <div className="mt-3 flex justify-between text-sm">
                  <span className="text-slate-500">
                    Net Salary
                  </span>

                  <span className="font-bold text-[#293751]">
                    {formatCurrency(selectedPayroll.netSalary)}
                  </span>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-600">
                  Paid Date
                </label>

                <input
                  type="date"
                  value={paidDate}
                  onChange={(e) => setPaidDate(e.target.value)}
                  required
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-600 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              {paidError && (
                <p className="text-sm text-red-500">
                  {paidError}
                </p>
              )}

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setShowPaidModal(false)}
                  disabled={markingPaid}
                  className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={markingPaid}
                  className="flex items-center gap-2 rounded-lg bg-[#293751] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1e2a40] disabled:opacity-50"
                >
                  {markingPaid && (
                    <LoaderCircle
                      size={16}
                      className="animate-spin"
                    />
                  )}

                  {markingPaid ? "Processing..." : "Confirm Payment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </section>
  );
};

export default Payroll;
