
import { useCallback, useEffect, useState } from "react";
import api from "../API/axios";
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  X,
  RotateCcw,
  LoaderCircle,
  ChevronLeft,
  ChevronRight,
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
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const formatCurrency = (amount) =>
  Number(amount || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  });

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const initialForm = {
  employeeId: "",
  basic: "",
  hra: "",
  allowances: "",
  effectiveFrom: getToday(),
};

const SalaryStructures = () => {
  const [salaryStructures, setSalaryStructures] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Search and filters
  const [search, setSearch] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [designationId, setDesignationId] = useState("");

  // Pagination
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalRecords, setTotalRecords] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  // Salary history
  const [employeeCode, setEmployeeCode] = useState("");
  const [searchedCode, setSearchedCode] = useState("");
  const [salaryHistory, setSalaryHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [historySearched, setHistorySearched] = useState(false);

  // Add / Edit modal
  const [showModal, setShowModal] = useState(false);
  const [editingSalary, setEditingSalary] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const [deletingId, setDeletingId] = useState(null);

  // -----------------------------------
  // API CALLS
  // -----------------------------------

  const fetchSalaryStructures = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/Employees/salary-structure", {
        params: {
          departmentId: departmentId || null,
          designationId: designationId || null,
          pageNumber,
          pageSize,
        },
      });

      const result = response.data;

      // Updated paginated API response
      setSalaryStructures(
        getArray(result, ["data", "Data", "salaryStructures", "items"])
      );

      setTotalRecords(
        Number(
          result?.totalRecords ??
          result?.TotalRecords ??
          0
        )
      );

      setTotalPages(
        Number(
          result?.totalPages ??
          result?.TotalPages ??
          0
        )
      );
    } catch (err) {
      setError(getErrorMessage(err));
      setSalaryStructures([]);
      setTotalRecords(0);
      setTotalPages(0);
    } finally {
      setLoading(false);
    }
  }, [departmentId, designationId, pageNumber, pageSize]);

  const fetchEmployees = useCallback(async () => {
    try {
      const response = await api.get("/Employees", {
        params: {
          PageNumber: 1,
          PageSize: 1000,
        },
      });

      setEmployees(
        getArray(response.data, [
          "employees",
          "Employees",
          "items",
          "Items",
          "data",
          "Data",
        ])
      );
    } catch (err) {
      console.error("Failed to fetch employees:", err);
    }
  }, []);

  const fetchDepartments = useCallback(async () => {
    try {
      const response = await api.get("/Departments/designation");

      setDepartments(getArray(response.data));
    } catch (err) {
      console.error("Failed to fetch departments:", err);
    }
  }, []);

  useEffect(() => {
    fetchSalaryStructures();
  }, [fetchSalaryStructures]);

  useEffect(() => {
    Promise.all([fetchEmployees(), fetchDepartments()]);
  }, [fetchEmployees, fetchDepartments]);

  // -----------------------------------
  // DEPARTMENT AND DESIGNATION
  // -----------------------------------

  const getDepartmentName = (id) => {
    const department = departments.find(
      (item) => Number(item.departmentId) === Number(id)
    );

    return department?.departmentName || "—";
  };

  const getDesignationName = (departmentId, designationId) => {
    const department = departments.find(
      (item) => Number(item.departmentId) === Number(departmentId)
    );

    const designation = department?.designations?.find(
      (item) => Number(item.designationId) === Number(designationId)
    );

    return designation?.designationName || "—";
  };

  const availableDesignations = departmentId
    ? departments.find(
        (item) => Number(item.departmentId) === Number(departmentId)
      )?.designations || []
    : departments.flatMap((item) =>
        (item.designations || []).map((designation) => ({
          ...designation,
          departmentId: item.departmentId,
        }))
      );

  // -----------------------------------
  // FILTER HANDLERS
  // -----------------------------------

  const handleDepartmentChange = (value) => {
    setDepartmentId(value);
    setDesignationId("");
    setPageNumber(1);
  };

  const handleDesignationChange = (value) => {
    setDesignationId(value);
    setPageNumber(1);
  };

  const handlePageSizeChange = (value) => {
    setPageSize(Number(value));
    setPageNumber(1);
  };

  // -----------------------------------
  // SALARY HISTORY
  // -----------------------------------

  const fetchSalaryHistory = async (code) => {
    const trimmedCode = code.trim();

    if (!trimmedCode) {
      setHistoryError("Please enter an employee code.");
      return;
    }

    try {
      setHistoryLoading(true);
      setHistoryError("");
      setSalaryHistory([]);
      setHistorySearched(true);

      const response = await api.get(
        `/Employees/salary-structure/${encodeURIComponent(trimmedCode)}`
      );

      setSalaryHistory(
        getArray(response.data, [
          "salaryHistory",
          "SalaryHistory",
          "salaryStructures",
          "SalaryStructures",
          "items",
          "Items",
          "data",
          "Data",
        ])
      );

      setSearchedCode(trimmedCode);
    } catch (err) {
      setHistoryError(getErrorMessage(err));
      setSearchedCode(trimmedCode);
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleHistorySearch = (e) => {
    e.preventDefault();
    fetchSalaryHistory(employeeCode);
  };

  const clearHistory = () => {
    setEmployeeCode("");
    setSearchedCode("");
    setSalaryHistory([]);
    setHistoryError("");
    setHistorySearched(false);
  };

  const refreshHistory = async () => {
    if (historySearched && searchedCode) {
      await fetchSalaryHistory(searchedCode);
    }
  };

  // -----------------------------------
  // ADD / EDIT SALARY STRUCTURE
  // -----------------------------------

  const handleAdd = () => {
    setEditingSalary(null);

    setForm({
      ...initialForm,
      effectiveFrom: getToday(),
    });

    setFormError("");
    setShowModal(true);
  };

  const handleEdit = (salary) => {
    const employee = employees.find(
      (item) => item.employeeCode === salary.employeeCode
    );

    if (!employee) {
      alert(
        "Employee details could not be found. Please refresh the page and try again."
      );
      return;
    }

    setEditingSalary(salary);

    setForm({
      employeeId: employee.employeeId,
      basic: salary.basic,
      hra: salary.hra,
      allowances: salary.allowances,
      effectiveFrom: salary.effectiveFrom
        ? new Date(salary.effectiveFrom).toISOString().split("T")[0]
        : "",
    });

    setFormError("");
    setShowModal(true);
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();

    if (!form.employeeId) {
      setFormError("Please select an employee.");
      return;
    }

    if (
      form.basic === "" ||
      form.hra === "" ||
      form.allowances === "" ||
      !form.effectiveFrom
    ) {
      setFormError("Please fill in all the fields.");
      return;
    }

    const payload = {
      employeeId: Number(form.employeeId),
      basic: Number(form.basic),
      hra: Number(form.hra),
      allowances: Number(form.allowances),
      effectiveFrom: form.effectiveFrom,
    };

    try {
      setSaving(true);
      setFormError("");

      if (editingSalary) {
        await api.put(
          `/Employees/salary-structure/${editingSalary.salaryStructureId}`,
          payload
        );
      } else {
        await api.post("/Employees/salary-structure", payload);
      }

      setShowModal(false);
      setEditingSalary(null);
      setForm(initialForm);

      await fetchSalaryStructures();
      await refreshHistory();
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const closeModal = () => {
    if (saving) return;

    setShowModal(false);
    setEditingSalary(null);
    setForm(initialForm);
    setFormError("");
  };

  // -----------------------------------
  // DELETE SALARY STRUCTURE
  // -----------------------------------

  const handleDelete = async (salary) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete salary structure #${salary.salaryStructureId}?`
    );

    if (!confirmed) return;

    try {
      setDeletingId(salary.salaryStructureId);

      await api.delete(
        `/Employees/salary-structure/${salary.salaryStructureId}`
      );

      // If the last record on this page is deleted,
      // move to the previous page when possible.
      if (salaryStructures.length === 1 && pageNumber > 1) {
        setPageNumber((prev) => prev - 1);
      } else {
        await fetchSalaryStructures();
      }

      await refreshHistory();
    } catch (err) {
      alert(getErrorMessage(err));
    } finally {
      setDeletingId(null);
    }
  };

  // -----------------------------------
  // SEARCH FILTER
  // -----------------------------------

  const filteredSalaryStructures = salaryStructures.filter((salary) => {
    const searchValue = search.toLowerCase().trim();

    return (
      salary.employeeCode?.toLowerCase().includes(searchValue) ||
      salary.employeeName?.toLowerCase().includes(searchValue) ||
      getDepartmentName(salary.departmentId)
        .toLowerCase()
        .includes(searchValue) ||
      getDesignationName(
        salary.departmentId,
        salary.designationId
      )
        .toLowerCase()
        .includes(searchValue)
    );
  });

  // -----------------------------------
  // PAGINATION
  // -----------------------------------

  const startRecord =
    totalRecords === 0 ? 0 : (pageNumber - 1) * pageSize + 1;

  const endRecord = Math.min(
    pageNumber * pageSize,
    totalRecords
  );

  // -----------------------------------
  // JSX
  // -----------------------------------

  return (
    <section className="space-y-6 p-6 max-md:p-4">
      {/* Page Heading */}

      <div>
        <h1 className="text-[26px] font-bold text-[#24324d]">
          Salary Structures
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Manage employee salary structures and salary history
        </p>
      </div>

      {/* Employee Salary History */}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-5">
          <h3 className="text-lg font-bold text-[#293751]">
            Employee Salary History
          </h3>

          <p className="mt-1 text-xs text-slate-400">
            View previous salary records using employee code
          </p>
        </div>

        <div className="space-y-4 p-5">
          <form
            onSubmit={handleHistorySearch}
            className="flex flex-wrap items-center gap-3"
          >
            <div className="relative w-full sm:max-w-sm">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="text"
                value={employeeCode}
                onChange={(e) => setEmployeeCode(e.target.value)}
                placeholder="Enter employee code"
                className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-sm text-slate-600 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <button
              type="submit"
              disabled={historyLoading}
              className="flex items-center gap-2 rounded-lg bg-[#293751] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1e2a40] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {historyLoading ? (
                <LoaderCircle size={16} className="animate-spin" />
              ) : (
                <Search size={16} />
              )}
              Search
            </button>

            {historySearched && (
              <button
                type="button"
                onClick={clearHistory}
                className="flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                <RotateCcw size={15} />
                Clear
              </button>
            )}
          </form>

          {historyError && (
            <p className="text-sm text-red-500">{historyError}</p>
          )}

          {historyLoading ? (
            <div className="p-8 text-center text-sm text-slate-400">
              Loading salary history...
            </div>
          ) : historySearched &&
            !historyError &&
            salaryHistory.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-slate-500">
                No salary records found
              </p>

              <p className="mt-1 text-xs text-slate-400">
                No salary history available for {searchedCode}.
              </p>
            </div>
          ) : salaryHistory.length > 0 ? (
            <>
              <p className="text-sm font-medium text-slate-600">
                Salary records for{" "}
                <span className="font-semibold text-[#293751]">
                  {searchedCode}
                </span>
              </p>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[750px]">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                        Record ID
                      </th>

                      <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                        Basic
                      </th>

                      <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                        HRA
                      </th>

                      <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                        Allowances
                      </th>

                      <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                        Gross Salary
                      </th>

                      <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                        Effective From
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {salaryHistory.map((record) => {
                      const grossSalary =
                        Number(record.basic || 0) +
                        Number(record.hra || 0) +
                        Number(record.allowances || 0);

                      return (
                        <tr
                          key={record.salaryStructureId}
                          className="transition hover:bg-blue-50"
                        >
                          <td className="px-5 py-4 text-sm font-medium text-slate-600">
                            #{record.salaryStructureId}
                          </td>

                          <td className="px-5 py-4 text-sm text-slate-600">
                            {formatCurrency(record.basic)}
                          </td>

                          <td className="px-5 py-4 text-sm text-slate-600">
                            {formatCurrency(record.hra)}
                          </td>

                          <td className="px-5 py-4 text-sm text-slate-600">
                            {formatCurrency(record.allowances)}
                          </td>

                          <td className="px-5 py-4 text-sm font-semibold text-[#293751]">
                            {formatCurrency(grossSalary)}
                          </td>

                          <td className="px-5 py-4 text-sm text-slate-600">
                            {formatDate(record.effectiveFrom)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          ) : null}
        </div>
      </div>

      {/* All Salary Structures */}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
          <div>
            <h3 className="text-lg font-bold text-[#293751]">
              Salary Structure Records
            </h3>

            <p className="mt-1 text-xs text-slate-400">
              Manage employee salary details
            </p>
          </div>

          <button
            type="button"
            onClick={handleAdd}
            className="flex items-center gap-2 rounded-lg bg-[#293751] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1e2a40]"
          >
            <Plus size={16} />
            Add Salary
          </button>
        </div>

        {/* Search and Filters */}

        <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 p-5">
          <div className="relative w-full sm:max-w-sm">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search employee, department..."
              className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-sm text-slate-600 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <select
            value={departmentId}
            onChange={(e) => handleDepartmentChange(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-600 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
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
            value={designationId}
            onChange={(e) => handleDesignationChange(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-600 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
          >
            <option value="">All Designations</option>

            {availableDesignations.map((designation) => (
              <option
                key={`${designation.departmentId ?? ""}-${designation.designationId}`}
                value={designation.designationId}
              >
                {designation.designationName}
                {!departmentId &&
                  ` (${getDepartmentName(designation.departmentId)})`}
              </option>
            ))}
          </select>

          {(departmentId || designationId || search) && (
            <button
              type="button"
              onClick={() => {
                setDepartmentId("");
                setDesignationId("");
                setSearch("");
                setPageNumber(1);
              }}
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
            Loading salary structures...
          </div>
        ) : error ? (
          <div className="p-12 text-center">
            <p className="text-sm text-red-500">{error}</p>

            <button
              type="button"
              onClick={fetchSalaryStructures}
              className="mt-3 text-sm font-semibold text-blue-600 hover:underline"
            >
              Try again
            </button>
          </div>
        ) : filteredSalaryStructures.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-slate-500">
              No salary structures found
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Try changing your search or filters.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1200px]">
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
                      Designation
                    </th>

                    <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                      Basic
                    </th>

                    <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                      HRA
                    </th>

                    <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                      Allowances
                    </th>

                    <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                      Gross Salary
                    </th>

                    <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                      Effective From
                    </th>

                    <th className="px-5 py-4 text-center text-xs font-bold uppercase tracking-wide text-slate-500">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredSalaryStructures.map((salary) => {
                    const grossSalary =
                      Number(salary.basic || 0) +
                      Number(salary.hra || 0) +
                      Number(salary.allowances || 0);

                    return (
                      <tr
                        key={salary.salaryStructureId}
                        className="transition hover:bg-blue-50"
                      >
                        <td className="px-5 py-4 text-sm font-semibold text-[#526fee]">
                          {salary.employeeCode}
                        </td>

                        <td className="px-5 py-4 text-sm font-semibold text-[#293751]">
                          {salary.employeeName}
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-600">
                          {getDepartmentName(salary.departmentId)}
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-600">
                          {getDesignationName(
                            salary.departmentId,
                            salary.designationId
                          )}
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-600">
                          {formatCurrency(salary.basic)}
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-600">
                          {formatCurrency(salary.hra)}
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-600">
                          {formatCurrency(salary.allowances)}
                        </td>

                        <td className="px-5 py-4 text-sm font-semibold text-[#293751]">
                          {formatCurrency(grossSalary)}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-600">
                          {formatDate(salary.effectiveFrom)}
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleEdit(salary)}
                              title="Edit"
                              className="rounded-lg p-2 text-slate-500 transition hover:bg-blue-100 hover:text-blue-600"
                            >
                              <Pencil size={16} />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDelete(salary)}
                              disabled={
                                deletingId === salary.salaryStructureId
                              }
                              title="Delete"
                              className="rounded-lg p-2 text-slate-500 transition hover:bg-red-100 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              {deletingId === salary.salaryStructureId ? (
                                <LoaderCircle
                                  size={16}
                                  className="animate-spin"
                                />
                              ) : (
                                <Trash2 size={16} />
                              )}
                            </button>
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
                  onChange={(e) => handlePageSizeChange(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-600 outline-none focus:border-blue-400"
                >
                  <option value={5}>5 per page</option>
                  <option value={10}>10 per page</option>
                  <option value={20}>20 per page</option>
                  <option value={50}>50 per page</option>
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

      {/* Add / Edit Modal */}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <h3 className="text-lg font-bold text-[#293751]">
                {editingSalary
                  ? "Edit Salary Structure"
                  : "Add Salary Structure"}
              </h3>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 p-5">
              {/* Employee */}

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-600">
                  Employee
                </label>

                <select
                  name="employeeId"
                  value={form.employeeId}
                  onChange={handleFormChange}
                  disabled={!!editingSalary}
                  required
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-600 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50"
                >
                  <option value="">Select Employee</option>

                  {employees.map((employee) => (
                    <option
                      key={employee.employeeId}
                      value={employee.employeeId}
                    >
                      {employee.employeeCode} - {employee.employeeName}
                    </option>
                  ))}
                </select>
              </div>

              {/* Basic */}

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-600">
                  Basic Salary
                </label>

                <input
                  type="number"
                  name="basic"
                  min="0"
                  step="0.01"
                  value={form.basic}
                  onChange={handleFormChange}
                  required
                  placeholder="Enter basic salary"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-600 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              {/* HRA */}

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-600">
                  HRA
                </label>

                <input
                  type="number"
                  name="hra"
                  min="0"
                  step="0.01"
                  value={form.hra}
                  onChange={handleFormChange}
                  required
                  placeholder="Enter HRA"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-600 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              {/* Allowances */}

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-600">
                  Allowances
                </label>

                <input
                  type="number"
                  name="allowances"
                  min="0"
                  step="0.01"
                  value={form.allowances}
                  onChange={handleFormChange}
                  required
                  placeholder="Enter allowances"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-600 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              {/* Effective From */}

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-600">
                  Effective From
                </label>

                <input
                  type="date"
                  name="effectiveFrom"
                  value={form.effectiveFrom}
                  onChange={handleFormChange}
                  required
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-600 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              {/* Gross Salary Preview */}

              <div className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3">
                <span className="text-sm font-semibold text-slate-600">
                  Gross Salary
                </span>

                <span className="text-base font-bold text-[#293751]">
                  {formatCurrency(
                    Number(form.basic || 0) +
                      Number(form.hra || 0) +
                      Number(form.allowances || 0)
                  )}
                </span>
              </div>

              {formError && (
                <p className="text-sm text-red-500">{formError}</p>
              )}

              {/* Modal Actions */}

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 rounded-lg bg-[#293751] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1e2a40] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving && (
                    <LoaderCircle
                      size={16}
                      className="animate-spin"
                    />
                  )}

                  {saving
                    ? "Saving..."
                    : editingSalary
                      ? "Update"
                      : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};

export default SalaryStructures;
