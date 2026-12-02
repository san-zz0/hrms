import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Save, X, RefreshCw } from "lucide-react";
import api from "../API/axios";
import Designation from "./Designation";

const Department = () => {
  const [departments, setDepartments] = useState([]);

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState("");
  const [modalError, setModalError] = useState("");

  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedDepartment, setSelectedDepartment] = useState(null);

  // Department form
  const initialDepartment = {
    departmentName: "",
    employeeCode: "",
    isActive: true,
  };

  const [newDepartment, setNewDepartment] = useState(initialDepartment);

  // =====================================
  // FETCH DEPARTMENTS
  // =====================================

  const fetchDepartments = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/Departments/details");
      setDepartments(response.data);
    } catch (err) {
      console.error(err);
      setError("Failed to load departments.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDepartments();
  }, []);

  // =====================================
  // SEARCH DEPARTMENTS
  // =====================================

  const filteredDepartments = departments.filter((department) =>
    [
      department.departmentName,
      department.employeeName,
      department.employeeCode,
    ]
      .filter(Boolean)
      .some((value) =>
        String(value).toLowerCase().includes(search.toLowerCase()),
      ),
  );

  // =====================================
  // OPEN ADD MODAL
  // =====================================

  const openAddModal = () => {
    setIsEditMode(false);
    setSelectedDepartment(null);
    setNewDepartment(initialDepartment);
    setModalError("");
    setShowModal(true);
  };

  // =====================================
  // OPEN EDIT MODAL
  // =====================================

  const openEditModal = (department) => {
    setIsEditMode(true);
    setSelectedDepartment(department);
    setModalError("");

    setNewDepartment({
      departmentName: department.departmentName || "",
      employeeCode: department.employeeCode || "",
      isActive: Boolean(department.isActive),
    });

    setShowModal(true);
  };

  // =====================================
  // CLOSE MODAL
  // =====================================

  const closeModal = () => {
    if (saving) return;

    setShowModal(false);
    setSelectedDepartment(null);
    setNewDepartment(initialDepartment);
    setModalError("");
  };

  // =====================================
  // FORM CHANGE
  // =====================================

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setNewDepartment((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  // =====================================
  // ADD / UPDATE DEPARTMENT
  // =====================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setModalError("");

      // Matches DepartmentDto
      const payload = {
        departmentName: newDepartment.departmentName.trim(),
        employeeCode: newDepartment.employeeCode.trim(),
        isActive: newDepartment.isActive,
      };

      if (isEditMode) {
        await api.put(
          `/Departments/${selectedDepartment.departmentId}`,
          payload,
        );
      } else {
        await api.post("/Departments", payload);
      }

      setShowModal(false);
      setSelectedDepartment(null);
      setNewDepartment(initialDepartment);

      await fetchDepartments();
    } catch (err) {
      console.error(err);

      setModalError(
        err.response?.data?.message ||
          err.response?.data?.title ||
          `Failed to ${isEditMode ? "update" : "add"} department.`,
      );
    } finally {
      setSaving(false);
    }
  };

  // =====================================
  // DELETE DEPARTMENT
  // =====================================

  const handleDelete = async (department) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${department.departmentName}"?`,
    );

    if (!confirmed) return;

    try {
      setDeleting(true);
      setError("");

      await api.delete(`/Departments/${department.departmentId}`);

      await fetchDepartments();
    } catch (err) {
      console.error(err);

      setError(err.response?.data?.message || "Failed to delete department.");
    } finally {
      setDeleting(false);
    }
  };

  // =====================================
  // BUTTON STYLES
  // =====================================

  const iconButtonStyle =
    "rounded-lg p-2 transition disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <>
      <section className="space-y-6 p-6 max-md:p-4">
        {/* PAGE HEADING */}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-[26px] font-bold text-[#24324d]">
              Departments
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Manage your organization departments
            </p>
          </div>

          {/* Add Department */}

          <button
            type="button"
            onClick={openAddModal}
            disabled={loading || departments.length === 0}
            title="Add Department"
            aria-label="Add Department"
            className={`${iconButtonStyle} inline-flex items-center gap-2 bg-[#526fee] px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-[#405bd0] disabled:cursor-not-allowed disabled:opacity-50`}
          >
            <Plus size={17} />
            Add Department
          </button>
        </div>

        {/* DEPARTMENT TABLE */}

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          {/* Table Header */}

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
            <div>
              <h3 className="text-lg font-bold text-[#293751]">
                Department List
              </h3>

              <p className="mt-1 text-xs text-slate-400">
                {filteredDepartments.length} departments found
              </p>
            </div>

            {/* Search */}

            <div className="w-full sm:w-72">
              <input
                type="text"
                placeholder="Search department or head..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          {/* Error */}

          {error && (
            <div className="m-5 rounded-lg bg-red-50 p-3 text-sm text-red-600">
              {error}
            </div>
          )}

          {/* Loading / Error / Empty / Table */}

          {loading && departments.length === 0 ? (
            <div className="p-12 text-center text-sm text-slate-400">
              Loading departments...
            </div>
          ) : error && departments.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-sm text-red-500">{error}</p>

              <button
                type="button"
                onClick={fetchDepartments}
                className="mt-3 text-sm font-semibold text-blue-600 hover:underline"
              >
                Try again
              </button>
            </div>
          ) : filteredDepartments.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-sm font-medium text-slate-500">
                No departments found
              </p>

              <p className="mt-1 text-xs text-slate-400">
                Try changing your search.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px]">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                      #
                    </th>

                    <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                      Department Name
                    </th>

                    <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                      Department Head
                    </th>

                    <th className="px-5 py-4 text-center text-xs font-bold uppercase tracking-wide text-slate-500">
                      Total Employees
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
                  {filteredDepartments.map((department, index) => (
                    <tr
                      key={department.departmentId}
                      className="transition hover:bg-blue-50"
                    >
                      {/* Serial Number */}

                      <td className="px-5 py-4 text-sm font-medium text-slate-500">
                        {index + 1}
                      </td>

                      {/* Department Name */}

                      <td className="px-5 py-4">
                        <p className="text-sm font-semibold text-[#293751]">
                          {department.departmentName}
                        </p>
                      </td>

                      {/* Department Head */}

                      <td className="px-5 py-4">
                        {department.employeeName ? (
                          <>
                            <p className="text-sm font-semibold text-[#293751]">
                              {department.employeeName}
                            </p>

                            <p className="mt-1 text-xs text-slate-400">
                              {department.employeeCode}
                            </p>
                          </>
                        ) : (
                          <span className="text-sm text-slate-400">
                            Unassigned
                          </span>
                        )}
                      </td>

                      {/* Total Employees */}

                      <td className="px-5 py-4 text-center">
                        <span className="inline-flex min-w-9 items-center justify-center rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#526fee]">
                          {department.totalEmployees}
                        </span>
                      </td>

                      {/* Status */}

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                            department.isActive
                              ? "bg-emerald-50 text-emerald-600"
                              : "bg-red-50 text-red-500"
                          }`}
                        >
                          {department.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>

                      {/* Actions */}

                      <td className="px-5 py-4">
                        <div className="flex items-center justify-center gap-2">
                          {/* Edit */}

                          <button
                            type="button"
                            onClick={() => openEditModal(department)}
                            title="Edit Department"
                            aria-label={`Edit ${department.departmentName}`}
                            disabled={deleting}
                            className={`${iconButtonStyle} bg-blue-50 text-[#526fee] hover:bg-blue-100`}
                          >
                            <Pencil size={16} />
                          </button>

                          {/* Delete */}

                          <button
                            type="button"
                            onClick={() => handleDelete(department)}
                            title="Delete Department"
                            aria-label={`Delete ${department.departmentName}`}
                            disabled={deleting}
                            className={`${iconButtonStyle} bg-red-50 text-red-500 hover:bg-red-100`}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* ADD / UPDATE DEPARTMENT MODAL */}

        {showModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
            onClick={closeModal}
          >
            <div
              className="w-full max-w-lg overflow-hidden rounded-xl bg-white shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}

              <div className="flex items-center justify-between border-b border-slate-100 p-5">
                <div>
                  <h2 className="text-lg font-bold text-[#293751]">
                    {isEditMode ? "Update Department" : "Add Department"}
                  </h2>

                  <p className="mt-1 text-xs text-slate-400">
                    {isEditMode
                      ? "Update department information below"
                      : "Enter department information below"}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  title="Close"
                  aria-label="Close modal"
                  className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Form */}

              <form onSubmit={handleSubmit}>
                <div className="grid grid-cols-1 gap-4 p-5">
                  {/* Department Name */}

                  <div>
                    <label className="mb-2 block text-xs font-semibold text-slate-500">
                      Department Name *
                    </label>

                    <input
                      type="text"
                      name="departmentName"
                      value={newDepartment.departmentName}
                      onChange={handleChange}
                      placeholder="Enter department name"
                      required
                      maxLength={50}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  {/* Department Head - Employee Code */}

                  <div>
                    <label className="mb-2 block text-xs font-semibold text-slate-500">
                      Department Head (Employee Code)
                    </label>

                    <input
                      type="text"
                      name="employeeCode"
                      value={newDepartment.employeeCode}
                      onChange={handleChange}
                      placeholder="Enter employee code"
                      maxLength={20}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                    />

                    <p className="mt-1.5 text-xs text-slate-400">
                      Leave empty or enter an invalid employee code to keep the
                      department head unassigned.
                    </p>
                  </div>

                  {/* Active Status - Edit only */}

                  {isEditMode && (
                    <div>
                      <label className="flex cursor-pointer items-center gap-3">
                        <input
                          type="checkbox"
                          name="isActive"
                          checked={newDepartment.isActive}
                          onChange={handleChange}
                          className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />

                        <span className="text-sm font-medium text-slate-600">
                          Active Department
                        </span>
                      </label>
                    </div>
                  )}
                </div>

                {/* Modal Error */}

                {modalError && (
                  <div className="mx-5 mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
                    {modalError}
                  </div>
                )}

                {/* Modal Footer */}

                <div className="flex justify-end gap-3 border-t border-slate-100 p-5">
                  {/* Cancel */}

                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={saving}
                    title="Cancel"
                    aria-label="Cancel"
                    className="rounded-lg border border-slate-200 p-2.5 text-slate-500 transition hover:bg-slate-50 disabled:opacity-50"
                  >
                    <X size={18} />
                  </button>

                  {/* Save / Update */}

                  <button
                    type="submit"
                    disabled={saving}
                    title={isEditMode ? "Update Department" : "Save Department"}
                    aria-label={
                      isEditMode ? "Update Department" : "Save Department"
                    }
                    className="rounded-lg bg-[#526fee] p-2.5 text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving ? (
                      <RefreshCw size={18} className="animate-spin" />
                    ) : (
                      <Save size={18} />
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </section>
      <Designation />
    </>
  );
};

export default Department;
