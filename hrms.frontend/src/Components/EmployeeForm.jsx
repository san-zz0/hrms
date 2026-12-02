import { useEffect, useState } from "react";

const defaultEmployee = {
  employeeName: "",
  email: "",
  phone: "",
  joiningDate: "",
  isActive: true,
  designationId: "",
};

const EmployeeForm = ({ initialData, onSubmit, onCancel }) => {
  const [employee, setEmployee] = useState({
    ...defaultEmployee,
    ...initialData,
    phone: initialData?.phone || "",
    designationId: initialData?.designationId ?? "",
  });

  const [saving, setSaving] = useState(false);

  // Update form when initialData changes
  useEffect(() => {
    setEmployee({
      ...defaultEmployee,
      ...initialData,
      phone: initialData?.phone || "",
      designationId: initialData?.designationId ?? "",
    });
  }, [initialData]);

  const isEditMode = Boolean(initialData?.employeeId);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setEmployee((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const formData = {
      ...employee,
      employeeName: employee.employeeName.trim(),
      email: employee.email.trim(),
      phone: employee.phone.trim() || null,
      designationId: Number(employee.designationId),
    };

    try {
      setSaving(true);
      await onSubmit(formData);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="space-y-6 p-6 max-md:p-4">
      {/* Page Heading */}
      <div>
        <h1 className="text-[26px] font-bold text-[#24324d]">
          {isEditMode ? "Update Employee" : "Add Employee"}
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          {isEditMode
            ? "Update employee information"
            : "Enter the details to register a new employee"}
        </p>
      </div>

      {/* Form Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6 border-b border-slate-100 pb-4">
          <h3 className="text-base font-bold text-[#293751]">
            Employee Information
          </h3>

          <p className="mt-1 text-xs text-slate-400">
            Fields marked with * are required
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {/* Employee Name */}
            <div>
              <label className="mb-2 block text-xs font-semibold text-slate-500">
                Employee Name *
              </label>

              <input
                type="text"
                name="employeeName"
                placeholder="Enter employee name"
                value={employee.employeeName}
                onChange={handleChange}
                required
                maxLength={100}
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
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
                placeholder="Enter email address"
                value={employee.email}
                onChange={handleChange}
                required
                maxLength={150}
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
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
                placeholder="Enter phone number"
                value={employee.phone}
                onChange={handleChange}
                maxLength={20}
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            {/* Joining Date */}
            <div>
              <label className="mb-2 block text-xs font-semibold text-slate-500">
                Joining Date *
              </label>

              <input
                type="date"
                name="joiningDate"
                value={employee.joiningDate?.substring(0, 10) || ""}
                onChange={handleChange}
                required
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            {/* Designation ID */}
            <div>
              <label className="mb-2 block text-xs font-semibold text-slate-500">
                Designation ID *
              </label>

              <input
                type="number"
                name="designationId"
                placeholder="Enter designation ID"
                value={employee.designationId}
                onChange={handleChange}
                min="1"
                required
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            {/* Employee Status */}
            <div className="flex items-center gap-3 self-end rounded-lg border border-slate-200 px-4 py-3">
              <input
                type="checkbox"
                id="isActive"
                name="isActive"
                checked={employee.isActive}
                onChange={handleChange}
                className="h-4 w-4 cursor-pointer accent-[#526fee]"
              />

              <label
                htmlFor="isActive"
                className="cursor-pointer text-sm font-medium text-slate-600"
              >
                Active Employee
              </label>
            </div>
          </div>

          {/* Buttons */}
          <div className="mt-8 flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-5">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                disabled={saving}
                className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
            )}

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#526fee] px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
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
    </section>
  );
};

export default EmployeeForm;
