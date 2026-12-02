import { useEffect, useState } from "react";

import api from "../API/axios";

const emptyEmployee = {
  employeeName: "",

  email: "",

  phone: "",

  joiningDate: "",

  isActive: true,

  departmentId: "",

  designationId: "",

  basic: "",

  hra: "",

  allowances: "",

  effectiveFrom: "",
};

const initialFilters = {
  Search: "",

  DepartmentId: "",

  DesignationId: "",

  IsActive: "",

  JoiningDate: "",

  SortBy: "EmployeeId",

  SortDirection: "DESC",

  PageNumber: 1,

  PageSize: 10,
};

const Employee = () => {
  // Employee data

  const [employees, setEmployees] = useState([]);

  const [totalCount, setTotalCount] = useState(0);

  // Department and designation data

  const [departments, setDepartments] = useState([]);

  const [designations, setDesignations] = useState([]);

  // Loading and error states

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  // Selected employee for details modal

  const [selectedEmployee, setSelectedEmployee] = useState(null);

  // Delete loading state

  const [deleting, setDeleting] = useState(false);

  // Add / Update modal

  const [showAddModal, setShowAddModal] = useState(false);

  const [saving, setSaving] = useState(false);

  const [addError, setAddError] = useState("");

  // Identify Add or Update mode

  const [isEditMode, setIsEditMode] = useState(false);

  const [editingEmployeeId, setEditingEmployeeId] = useState(null);

  // Employee form

  const [newEmployee, setNewEmployee] = useState({
    ...emptyEmployee,
  });

  // Filters

  const [filters, setFilters] = useState({
    ...initialFilters,
  });

  // -----------------------------------

  // Fetch Departments and Designations

  // -----------------------------------

  useEffect(() => {
    const controller = new AbortController();

    const fetchDepartments = async () => {
      try {
        const response = await api.get("/Departments/Designation", {
          signal: controller.signal,
        });

        setDepartments(response.data);

        const allDesignations = response.data.flatMap(
          (department) => department.designations ?? [],
        );

        setDesignations(allDesignations);
      } catch (err) {
        if (err.name === "CanceledError" || err.code === "ERR_CANCELED") return;

        console.error("Department API error:", err);
      }
    };

    fetchDepartments();

    return () => controller.abort();
  }, []);

  // -----------------------------------

  // Fetch Employees

  // -----------------------------------

  useEffect(() => {
    const controller = new AbortController();

    const fetchEmployees = async () => {
      try {
        setLoading(true);

        setError("");

        const params = Object.fromEntries(
          Object.entries(filters).filter(
            ([key, value]) =>
              value !== "" && value !== null && value !== undefined,
          ),
        );

        const response = await api.get("/Employees", {
          params,

          signal: controller.signal,
        });

        setEmployees(response.data.employees);

        setTotalCount(response.data.totalCount);
      } catch (err) {
        if (err.name === "CanceledError" || err.code === "ERR_CANCELED") return;

        console.error("Employee API error:", err);

        setError("Failed to load employees. Please try again.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    const timer = setTimeout(fetchEmployees, 300);

    return () => {
      clearTimeout(timer);

      controller.abort();
    };
  }, [filters]);

  // -----------------------------------

  // Filter Handlers

  // -----------------------------------

  const handleFilterChange = (name, value) => {
    setFilters((prev) => ({
      ...prev,

      [name]: value,

      PageNumber: 1,
    }));
  };

  // Department filter

  const handleDepartmentChange = (value) => {
    setFilters((prev) => ({
      ...prev,

      DepartmentId: value,

      DesignationId: "",

      PageNumber: 1,
    }));

    if (!value) {
      const allDesignations = departments.flatMap(
        (department) => department.designations ?? [],
      );

      setDesignations(allDesignations);

      return;
    }

    const selectedDepartment = departments.find(
      (department) => department.departmentId === Number(value),
    );

    setDesignations(selectedDepartment?.designations ?? []);
  };

  // Sorting

  const handleSort = (column) => {
    setFilters((prev) => ({
      ...prev,

      SortBy: column,

      SortDirection:
        prev.SortBy === column && prev.SortDirection === "ASC" ? "DESC" : "ASC",

      PageNumber: 1,
    }));
  };

  // Pagination

  const totalPages = Math.ceil(totalCount / filters.PageSize);

  const handlePageChange = (page) => {
    if (page < 1 || page > totalPages) return;

    setFilters((prev) => ({
      ...prev,

      PageNumber: page,
    }));
  };

  // Reset filters

  const resetFilters = () => {
    setFilters({
      ...initialFilters,
    });

    const allDesignations = departments.flatMap(
      (department) => department.designations ?? [],
    );

    setDesignations(allDesignations);
  };

  // -----------------------------------

  // Format Date

  // -----------------------------------

  const formatDate = (date) => {
    if (!date) return "-";

    return new Date(date + "T00:00:00").toLocaleDateString("en-IN", {
      day: "2-digit",

      month: "short",

      year: "numeric",
    });
  };

  // Format gross salary in Indian Rupees

  const formatSalary = (salary) => {
    const amount = Number(salary);

    if (!Number.isFinite(amount)) return "-";

    return amount.toLocaleString("en-IN", {
      style: "currency",

      currency: "INR",

      maximumFractionDigits: 2,
    });
  };

  // -----------------------------------

  // Add / Update Form Handlers

  // -----------------------------------

  // Form input changes

  const handleAddChange = (e) => {
    const { name, value, type, checked } = e.target;

    setNewEmployee((prev) => ({
      ...prev,

      [name]: type === "checkbox" ? checked : value,
    }));
  };

  // Department change in form

  const handleAddDepartmentChange = (value) => {
    setNewEmployee((prev) => ({
      ...prev,

      departmentId: value,

      designationId: "",
    }));
  };

  // Reset form

  const resetAddForm = () => {
    setNewEmployee({
      ...emptyEmployee,
    });

    setIsEditMode(false);

    setEditingEmployeeId(null);

    setAddError("");
  };

  // Open Add modal

  const openAddModal = () => {
    resetAddForm();

    setShowAddModal(true);
  };

  // Close Add / Update modal

  const closeAddModal = () => {
    if (saving) return;

    setShowAddModal(false);

    resetAddForm();
  };

  // -----------------------------------

  // Create Employee

  // -----------------------------------

  const handleSubmitEmployee = async (e) => {
    e.preventDefault();

    if (!newEmployee.departmentId) {
      setAddError("Please select a department.");

      return;
    }

    if (!newEmployee.designationId) {
      setAddError("Please select a designation.");
      return;
    }

    if (!isEditMode) {
      const salaryValues = [
        newEmployee.basic,
        newEmployee.hra,
        newEmployee.allowances,
      ];
      if (
        salaryValues.some(
          (value) =>
            value === "" ||
            !Number.isFinite(Number(value)) ||
            Number(value) < 0,
        )
      ) {
        setAddError("Please enter valid non-negative salary amounts.");
        return;
      }
      if (!newEmployee.effectiveFrom) {
        setAddError("Please select the salary effective date.");
        return;
      }
    }

    try {
      setSaving(true);

      setAddError("");

      const employeePayload = {
        employeeName: newEmployee.employeeName.trim(),
        email: newEmployee.email.trim(),
        phone: newEmployee.phone.trim() || null,
        joiningDate: newEmployee.joiningDate,
        isActive: newEmployee.isActive,
        designationId: Number(newEmployee.designationId),
      };

      if (isEditMode) {
        // Salary fields are not sent unless the PUT DTO supports them.
        await api.put(`/Employees/${editingEmployeeId}`, employeePayload);
      } else {
        const payload = {
          ...employeePayload,
          basic: Number(newEmployee.basic),
          hra: Number(newEmployee.hra),
          allowances: Number(newEmployee.allowances),
          effectiveFrom: newEmployee.effectiveFrom,
        };
        await api.post("/Employees", payload);
      }

      // Close modal

      setShowAddModal(false);

      // Reset form

      resetAddForm();

      // Refresh employee list

      setFilters((prev) => ({
        ...prev,

        PageNumber: 1,

        SortBy: "EmployeeId",

        SortDirection: "DESC",
      }));
    } catch (err) {
      console.error("Save Employee API error:", err);

      setAddError(
        err.response?.data?.message ||
          err.response?.data?.Message ||
          `Failed to ${
            isEditMode ? "update" : "create"
          } employee. Please try again.`,
      );
    } finally {
      setSaving(false);
    }
  };

  // -----------------------------------

  // Close Employee Details Modal

  // -----------------------------------

  const closeModal = () => {
    if (deleting) return;

    setSelectedEmployee(null);
  };

  // -----------------------------------

  // Update Employee

  // -----------------------------------

  const handleUpdate = () => {
    if (!selectedEmployee) return;

    const employee = selectedEmployee;

    const designationId =
      employee.designationId ?? employee.designation?.designationId ?? "";

    // Find the department using designation

    const matchingDepartment = departments.find((department) =>
      department.designations?.some(
        (designation) => designation.designationId === Number(designationId),
      ),
    );

    const departmentId =
      employee.departmentId ?? matchingDepartment?.departmentId ?? "";

    setIsEditMode(true);

    setEditingEmployeeId(employee.employeeId);

    setNewEmployee({
      employeeName: employee.employeeName ?? "",

      email: employee.email ?? "",

      phone: employee.phone ?? "",

      departmentId: String(departmentId),

      designationId: String(designationId),

      joiningDate: employee.joiningDate
        ? employee.joiningDate.split("T")[0]
        : "",

      isActive: employee.isActive ?? true,

      basic: "",

      hra: "",

      allowances: "",

      effectiveFrom: "",
    });

    setAddError("");

    // Close details modal

    setSelectedEmployee(null);

    // Open the same form modal

    setShowAddModal(true);
  };

  // -----------------------------------

  // Delete Employee

  // -----------------------------------

  const handleDelete = async () => {
    if (!selectedEmployee || deleting) return;

    const confirmDelete = window.confirm(
      `Are you sure you want to delete employee ${selectedEmployee.employeeCode}?`,
    );

    if (!confirmDelete) return;

    const employeeId = selectedEmployee.employeeId;

    try {
      setDeleting(true);

      await api.delete(`/Employees/${employeeId}`);

      // Update employee list

      setEmployees((prev) =>
        prev.filter((employee) => employee.employeeId !== employeeId),
      );

      // Update total count

      setTotalCount((prev) => Math.max(0, prev - 1));

      // Close modal

      setSelectedEmployee(null);

      // Move to previous page if current page becomes empty

      if (employees.length === 1 && filters.PageNumber > 1) {
        setFilters((prev) => ({
          ...prev,

          PageNumber: prev.PageNumber - 1,
        }));
      }
    } catch (err) {
      console.error("Delete Employee API error:", err);

      alert(
        err.response?.data?.message ||
          err.response?.data?.Message ||
          "Failed to delete employee. Please try again.",
      );
    } finally {
      setDeleting(false);
    }
  };

  // -----------------------------------

  // Sortable Table Heading

  // -----------------------------------

  const SortHeader = ({ label, column }) => (
    <th
      onClick={() => handleSort(column)}
      className="cursor-pointer whitespace-nowrap px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-500 hover:text-blue-600"
    >
      {label}

      <span className="ml-2 text-blue-500">
        {filters.SortBy === column
          ? filters.SortDirection === "ASC"
            ? "↑"
            : "↓"
          : "↕"}
      </span>
    </th>
  );

  // ===================================

  // JSX

  // ===================================

  return (
    <section className="space-y-6 p-6 max-md:p-4">
      {/* Page Heading */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-bold text-[#24324d]">Employees</h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage and monitor your workforce
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="rounded-lg bg-[#526fee] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
        >
          + Add Employee
        </button>
      </div>

      {/* Filters */}

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4">
          <h3 className="text-base font-bold text-[#293751]">
            Employee Filters
          </h3>

          <p className="mt-1 text-xs text-slate-400">
            Search and filter employees
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {/* Search */}

          <div className="xl:col-span-2">
            <label className="mb-2 block text-xs font-semibold text-slate-500">
              Search Employees
            </label>

            <input
              type="text"
              placeholder="Name, code, email, phone..."
              value={filters.Search}
              onChange={(e) => handleFilterChange("Search", e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {/* Department */}

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-500">
              Department
            </label>

            <select
              value={filters.DepartmentId}
              onChange={(e) => handleDepartmentChange(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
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
          </div>

          {/* Designation */}

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-500">
              Designation
            </label>

            <select
              value={filters.DesignationId}
              onChange={(e) =>
                handleFilterChange("DesignationId", e.target.value)
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            >
              <option value="">All Designations</option>

              {designations.map((designation) => (
                <option
                  key={designation.designationId}
                  value={designation.designationId}
                >
                  {designation.designationName}
                </option>
              ))}
            </select>
          </div>

          {/* Status */}

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-500">
              Employee Status
            </label>

            <select
              value={filters.IsActive}
              onChange={(e) => handleFilterChange("IsActive", e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            >
              <option value="">All Status</option>

              <option value="true">Active</option>

              <option value="false">Inactive</option>
            </select>
          </div>

          {/* Joining Date */}

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-500">
              Joining Date
            </label>

            <input
              type="date"
              value={filters.JoiningDate}
              onChange={(e) =>
                handleFilterChange("JoiningDate", e.target.value)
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

      {/* Employee Table */}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
          <div>
            <h3 className="text-lg font-bold text-[#293751]">Employee List</h3>

            <p className="mt-1 text-xs text-slate-400">
              {totalCount} employees found
            </p>
          </div>
        </div>

        {/* Loading / Error / Empty */}

        {loading ? (
          <div className="p-12 text-center text-sm text-slate-400">
            Loading employees...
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
        ) : employees.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-slate-500">
              No employees found
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Try changing your search or filters.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1000px]">
                <thead className="bg-slate-50">
                  <tr>
                    <SortHeader label="Employee ID" column="EmployeeId" />

                    <SortHeader label="Employee Code" column="EmployeeCode" />

                    <SortHeader label="Employee Name" column="EmployeeName" />

                    <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                      Email / Phone
                    </th>

                    <SortHeader label="Joining Date" column="JoiningDate" />

                    <SortHeader label="Gross Salary" column="GrossSalary" />

                    <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                      Status
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {employees.map((employee) => (
                    <tr
                      key={employee.employeeId}
                      onClick={() => setSelectedEmployee(employee)}
                      className="cursor-pointer transition hover:bg-blue-50"
                    >
                      <td className="px-5 py-4 text-sm font-medium text-slate-600">
                        #{employee.employeeId}
                      </td>

                      <td className="px-5 py-4 text-sm font-semibold text-[#526fee]">
                        {employee.employeeCode}
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-sm font-semibold text-[#293751]">
                          {employee.employeeName}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-sm text-slate-600">
                          {employee.email}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          {employee.phone}
                        </p>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-500">
                        {formatDate(employee.joiningDate)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-sm font-semibold text-slate-700">
                        {formatSalary(employee.grossSalary)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                            employee.isActive
                              ? "bg-emerald-50 text-emerald-600"
                              : "bg-red-50 text-red-500"
                          }`}
                        >
                          {employee.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 p-5">
              <p className="text-xs text-slate-500">
                Showing {(filters.PageNumber - 1) * filters.PageSize + 1}
                {" - "}
                {Math.min(filters.PageNumber * filters.PageSize, totalCount)}
                {" of "}
                {totalCount} employees
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={filters.PageNumber === 1}
                  onClick={() => handlePageChange(filters.PageNumber - 1)}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>

                <span className="px-2 text-sm font-semibold text-[#293751]">
                  {filters.PageNumber} / {Math.max(totalPages, 1)}
                </span>

                <button
                  type="button"
                  disabled={
                    filters.PageNumber >= totalPages || totalPages === 0
                  }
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

      {/* =================================

ADD / UPDATE EMPLOYEE MODAL

================================= */}

      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          onClick={closeAddModal}
        >
          <div
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}

            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div>
                <h2 className="text-lg font-bold text-[#293751]">
                  {isEditMode ? "Update Employee" : "Add Employee"}
                </h2>

                <p className="mt-1 text-xs text-slate-400">
                  {isEditMode
                    ? "Update employee information below"
                    : "Enter employee information below"}
                </p>
              </div>

              <button
                type="button"
                onClick={closeAddModal}
                disabled={saving}
                className="text-2xl leading-none text-slate-400 hover:text-slate-800 disabled:opacity-40"
                aria-label="Close modal"
              >
                ×
              </button>
            </div>

            {/* Form */}

            <form onSubmit={handleSubmitEmployee}>
              <div className="grid grid-cols-1 gap-4 p-5">
                {/* Employee Name */}

                <div className="sm:col-span-2">
                  <label className="mb-2 block text-xs font-semibold text-slate-500">
                    Employee Name *
                  </label>

                  <input
                    type="text"
                    name="employeeName"
                    value={newEmployee.employeeName}
                    onChange={handleAddChange}
                    placeholder="Enter employee name"
                    required
                    maxLength={100}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                {/* Email */}

                <div>
                  <label className="mb-2 block text-xs font-semibold text-slate-500">
                    Email *
                  </label>

                  <input
                    type="email"
                    name="email"
                    value={newEmployee.email}
                    onChange={handleAddChange}
                    placeholder="Enter email"
                    required
                    maxLength={256}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                {/* Phone */}

                <div>
                  <label className="mb-2 block text-xs font-semibold text-slate-500">
                    Phone
                  </label>

                  <input
                    type="tel"
                    name="phone"
                    value={newEmployee.phone}
                    onChange={handleAddChange}
                    placeholder="Enter phone number"
                    maxLength={20}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                {/* Department */}

                <div>
                  <label className="mb-2 block text-xs font-semibold text-slate-500">
                    Department *
                  </label>

                  <select
                    value={newEmployee.departmentId}
                    onChange={(e) => handleAddDepartmentChange(e.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                  >
                    <option value="">Select Department</option>

                    {departments.map((department) => (
                      <option
                        key={department.departmentId}
                        value={department.departmentId}
                      >
                        {department.departmentName}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Designation */}

                <div>
                  <label className="mb-2 block text-xs font-semibold text-slate-500">
                    Designation *
                  </label>

                  <select
                    name="designationId"
                    value={newEmployee.designationId}
                    onChange={handleAddChange}
                    required
                    disabled={!newEmployee.departmentId}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-50"
                  >
                    <option value="">Select Designation</option>

                    {departments

                      .find(
                        (department) =>
                          department.departmentId ===
                          Number(newEmployee.departmentId),
                      )

                      ?.designations?.map((designation) => (
                        <option
                          key={designation.designationId}
                          value={designation.designationId}
                        >
                          {designation.designationName}
                        </option>
                      ))}
                  </select>
                </div>

                {/* Joining Date */}

                <div>
                  <label className="mb-2 block text-xs font-semibold text-slate-500">
                    Joining Date *
                  </label>

                  <input
                    type="date"
                    name="joiningDate"
                    value={newEmployee.joiningDate}
                    onChange={handleAddChange}
                    required
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                {!isEditMode && (
                  <>
                    <div className="sm:col-span-2 border-t border-slate-100 pt-4">
                      <h3 className="text-sm font-bold text-[#293751]">
                        Salary Details
                      </h3>
                      <p className="mt-1 text-xs text-slate-400">
                        Enter the employee's initial salary structure
                      </p>
                    </div>

                    <div>
                      <label className="mb-2 block text-xs font-semibold text-slate-500">
                        Basic Salary *
                      </label>
                      <input
                        type="number"
                        name="basic"
                        value={newEmployee.basic}
                        onChange={handleAddChange}
                        placeholder="Enter basic salary"
                        min="0"
                        step="0.01"
                        required
                        className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-xs font-semibold text-slate-500">
                        HRA *
                      </label>
                      <input
                        type="number"
                        name="hra"
                        value={newEmployee.hra}
                        onChange={handleAddChange}
                        placeholder="Enter HRA"
                        min="0"
                        step="0.01"
                        required
                        className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-xs font-semibold text-slate-500">
                        Allowances *
                      </label>
                      <input
                        type="number"
                        name="allowances"
                        value={newEmployee.allowances}
                        onChange={handleAddChange}
                        placeholder="Enter allowances"
                        min="0"
                        step="0.01"
                        required
                        className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-xs font-semibold text-slate-500">
                        Salary Effective From *
                      </label>
                      <input
                        type="date"
                        name="effectiveFrom"
                        value={newEmployee.effectiveFrom}
                        onChange={handleAddChange}
                        required
                        className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                      />
                    </div>
                  </>
                )}

                {/* Active Status */}

                <div className="sm:col-span-2">
                  <label className="flex cursor-pointer items-center gap-3">
                    <input
                      type="checkbox"
                      name="isActive"
                      checked={newEmployee.isActive}
                      onChange={handleAddChange}
                      className="h-4 w-4 rounded border-slate-300 text-blue-600"
                    />

                    <span className="text-sm font-medium text-slate-600">
                      Active Employee
                    </span>
                  </label>
                </div>
              </div>

              {/* Error Message */}

              {addError && (
                <div className="mx-5 mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
                  {addError}
                </div>
              )}

              {/* Modal Footer */}

              <div className="flex justify-end gap-3 border-t border-slate-100 p-5">
                <button
                  type="button"
                  onClick={closeAddModal}
                  disabled={saving}
                  className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#526fee] px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : isEditMode
                      ? "Update Employee"
                      : "Save Employee"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================

EMPLOYEE DETAILS MODAL

================================= */}

      {selectedEmployee && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          onClick={closeModal}
        >
          <div
            className="w-full max-w-xs rounded-xl border border-slate-200 bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={closeModal}
                disabled={deleting}
                className="text-xl leading-none text-slate-400 hover:text-slate-800 disabled:opacity-40"
                aria-label="Close modal"
              >
                ×
              </button>
            </div>

            {/* Employee Code */}

            <div className="mb-5 mt-2">
              <p className="text-[10px] font-semibold uppercase tracking-[1.5px] text-slate-400">
                Employee Code
              </p>

              <p className="mt-1.5 text-base font-semibold tracking-wide text-slate-800">
                {selectedEmployee.employeeCode}
              </p>
            </div>

            <div className="mb-4 border-t border-slate-100" />

            {/* Action Buttons */}

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={handleUpdate}
                disabled={deleting}
                className="w-full bg-[#526fee] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Update Employee
              </button>

              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="w-full border border-red-200 bg-white px-4 py-2.5 text-xs font-semibold text-red-500 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Delete Employee"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default Employee;
