import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Save, X, RefreshCw } from "lucide-react";
import api from "../API/axios";

const Designation = () => {
  const [departments, setDepartments] = useState([]);
  const [selectedDepartmentId, setSelectedDepartmentId] = useState("");

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState("");
  const [modalError, setModalError] = useState("");

  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedDesignation, setSelectedDesignation] = useState(null);

  // Designation form
  const initialDesignation = {
    designationName: "",
    departmentId: "",
    isActive: true,
  };

  const [newDesignation, setNewDesignation] = useState(initialDesignation);

  // =====================================
  // FETCH DEPARTMENTS AND DESIGNATIONS
  // =====================================

  const fetchDesignations = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/Departments/designation");

      const data = response.data || [];

      setDepartments(data);

      // Keep previously selected department if it still exists
      setSelectedDepartmentId((prev) => {
        const exists = data.some(
          (department) => String(department.departmentId) === String(prev),
        );

        if (exists) return prev;

        return data.length > 0 ? String(data[0].departmentId) : "";
      });
    } catch (err) {
      console.error(err);
      setError("Failed to load designations.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDesignations();
  }, []);

  // =====================================
  // SELECTED DEPARTMENT
  // =====================================

  const selectedDepartment = departments.find(
    (department) =>
      String(department.departmentId) === String(selectedDepartmentId),
  );

  const designations = selectedDepartment?.designations || [];

  // =====================================
  // SEARCH DESIGNATIONS
  // =====================================

  const filteredDesignations = designations.filter((designation) =>
    String(designation.designationName || "")
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  // =====================================
  // OPEN ADD MODAL
  // =====================================

  const openAddModal = () => {
    setIsEditMode(false);
    setSelectedDesignation(null);
    setModalError("");

    setNewDesignation({
      ...initialDesignation,
      departmentId: selectedDepartmentId,
    });

    setShowModal(true);
  };

  // =====================================
  // OPEN EDIT MODAL
  // =====================================

  const openEditModal = (designation) => {
    setIsEditMode(true);
    setSelectedDesignation(designation);
    setModalError("");

    setNewDesignation({
      designationName: designation.designationName || "",
      departmentId: selectedDepartmentId,
      isActive: Boolean(designation.isActive ?? true),
    });

    setShowModal(true);
  };

  // =====================================
  // CLOSE MODAL
  // =====================================

  const closeModal = () => {
    if (saving) return;

    setShowModal(false);
    setSelectedDesignation(null);
    setNewDesignation(initialDesignation);
    setModalError("");
  };

  // =====================================
  // FORM CHANGE
  // =====================================

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setNewDesignation((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  // =====================================
  // ADD / UPDATE DESIGNATION
  // =====================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setModalError("");

      const payload = {
        designationName: newDesignation.designationName.trim(),
        departmentId: Number(newDesignation.departmentId),
        isActive: newDesignation.isActive,
      };

      if (isEditMode) {
        await api.put(
          `/Designations/${selectedDesignation.designationId}`,
          payload,
        );
      } else {
        await api.post("/Designations", payload);
      }

      setShowModal(false);
      setSelectedDesignation(null);
      setNewDesignation(initialDesignation);

      await fetchDesignations();
    } catch (err) {
      console.error(err);

      setModalError(
        err.response?.data?.message ||
          err.response?.data?.Message ||
          err.response?.data?.title ||
          `Failed to ${isEditMode ? "update" : "add"} designation.`,
      );
    } finally {
      setSaving(false);
    }
  };

  // =====================================
  // DELETE DESIGNATION
  // =====================================

  const handleDelete = async (designation) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${designation.designationName}"?`,
    );

    if (!confirmed) return;

    try {
      setDeleting(true);
      setError("");

      await api.delete(`/Designations/${designation.designationId}`);

      await fetchDesignations();
    } catch (err) {
      console.error(err);

      setError(
        err.response?.data?.message ||
          err.response?.data?.Message ||
          "Failed to delete designation.",
      );
    } finally {
      setDeleting(false);
    }
  };

  // =====================================
  // BUTTON STYLES
  // =====================================

  const iconButtonStyle =
    "rounded-lg p-2 transition disabled:cursor-not-allowed disabled:opacity-40";

  const inputStyle =
    "w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100";

  return (
    <section className="space-y-6 p-6 max-md:p-4">
      {/* PAGE HEADING */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-bold text-[#24324d]">Designations</h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage designations across your departments
          </p>
        </div>

        {/* Add Designation */}

        <button
          type="button"
          onClick={openAddModal}
          disabled={loading || departments.length === 0}
          title="Add Designation"
          aria-label="Add Designation"
          className={`${iconButtonStyle} inline-flex items-center gap-2 bg-[#526fee] px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-[#405bd0] disabled:cursor-not-allowed disabled:opacity-50`}
        >
          <Plus size={17} />
          Add Designation
        </button>
      </div>

      {/* DESIGNATION TABLE */}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {/* Table Header */}

        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-5">
          <div>
            <h3 className="text-lg font-bold text-[#293751]">
              Designation List
            </h3>

            <p className="mt-1 text-xs text-slate-400">
              {filteredDesignations.length} designations found
            </p>
          </div>

          <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
            {/* Department Dropdown */}

            <div className="w-full sm:w-52">
              <select
                value={selectedDepartmentId}
                onChange={(e) => {
                  setSelectedDepartmentId(e.target.value);
                  setSearch("");
                  setError("");
                }}
                disabled={loading || departments.length === 0}
                className={inputStyle}
              >
                {departments.length === 0 ? (
                  <option value="">No departments available</option>
                ) : (
                  departments.map((department) => (
                    <option
                      key={department.departmentId}
                      value={department.departmentId}
                    >
                      {department.departmentName}
                    </option>
                  ))
                )}
              </select>
            </div>

            {/* Search */}

            <div className="w-full sm:w-64">
              <input
                type="text"
                placeholder="Search designation..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={inputStyle}
              />
            </div>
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
            Loading designations...
          </div>
        ) : error && departments.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm text-red-500">{error}</p>

            <button
              type="button"
              onClick={fetchDesignations}
              className="mt-3 text-sm font-semibold text-blue-600 hover:underline"
            >
              Try again
            </button>
          </div>
        ) : departments.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-slate-500">
              No departments available
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Add a department before creating designations.
            </p>
          </div>
        ) : filteredDesignations.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-slate-500">
              No designations found
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Try changing your search or selecting another department.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[500px]">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                    #
                  </th>

                  <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                    Designation Name
                  </th>

                  <th className="px-5 py-4 text-center text-xs font-bold uppercase tracking-wide text-slate-500">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredDesignations.map((designation, index) => (
                  <tr
                    key={designation.designationId}
                    className="transition hover:bg-blue-50"
                  >
                    {/* Serial Number */}

                    <td className="px-5 py-4 text-sm font-medium text-slate-500">
                      {index + 1}
                    </td>

                    {/* Designation Name */}

                    <td className="px-5 py-4">
                      <p className="text-sm font-semibold text-[#293751]">
                        {designation.designationName}
                      </p>
                    </td>

                    {/* Actions */}

                    <td className="px-5 py-4">
                      <div className="flex items-center justify-center gap-2">
                        {/* Edit */}

                        <button
                          type="button"
                          onClick={() => openEditModal(designation)}
                          title="Edit Designation"
                          aria-label={`Edit ${designation.designationName}`}
                          disabled={deleting}
                          className={`${iconButtonStyle} bg-blue-50 text-[#526fee] hover:bg-blue-100`}
                        >
                          <Pencil size={16} />
                        </button>

                        {/* Delete */}

                        <button
                          type="button"
                          onClick={() => handleDelete(designation)}
                          title="Delete Designation"
                          aria-label={`Delete ${designation.designationName}`}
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

      {/* ADD / UPDATE DESIGNATION MODAL */}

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
                  {isEditMode ? "Update Designation" : "Add Designation"}
                </h2>

                <p className="mt-1 text-xs text-slate-400">
                  {isEditMode
                    ? "Update designation information below"
                    : "Enter designation information below"}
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
                {/* Designation Name */}

                <div>
                  <label className="mb-2 block text-xs font-semibold text-slate-500">
                    Designation Name *
                  </label>

                  <input
                    type="text"
                    name="designationName"
                    value={newDesignation.designationName}
                    onChange={handleChange}
                    placeholder="Enter designation name"
                    required
                    maxLength={50}
                    className={inputStyle}
                  />
                </div>

                {/* Department */}

                <div>
                  <label className="mb-2 block text-xs font-semibold text-slate-500">
                    Department *
                  </label>

                  <select
                    name="departmentId"
                    value={newDesignation.departmentId}
                    onChange={handleChange}
                    required
                    className={inputStyle}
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

                {/* Active Status - Edit only */}

                {isEditMode && (
                  <div>
                    <label className="flex cursor-pointer items-center gap-3">
                      <input
                        type="checkbox"
                        name="isActive"
                        checked={newDesignation.isActive}
                        onChange={handleChange}
                        className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />

                      <span className="text-sm font-medium text-slate-600">
                        Active Designation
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
                  title={isEditMode ? "Update Designation" : "Save Designation"}
                  aria-label={
                    isEditMode ? "Update Designation" : "Save Designation"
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
  );
};

export default Designation;
