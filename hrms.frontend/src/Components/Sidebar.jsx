
import { NavLink } from "react-router";

export const navItems = [
  { name: "Overview", path: "/dashboard" },
  { name: "Employees", path: "/employees" },
  { name: "Departments", path: "/departments" },
  { name: "Attendance", path: "/attendance" },
  { name: "Leave Requests", path: "/leave-requests" },
  { name: "Salary Structures", path: "/salary-structures" },
  { name: "Payroll", path: "/payroll" },
  { name: "Reports", path: "/reports" },
  { name: "Settings", path: "/settings" },
];

const icons = ["▦", "♙", "▤", "◷", "▣", "₹", "₹", "▥", "⚙"];

// Sidebar component
export const Sidebar = () => {
  return (
    <aside className="w-64 shrink-0 min-h-screen bg-[#172541] text-white max-md:w-20">
      {/* Logo */}
      <div className="h-[76px] px-6 py-5 border-b border-slate-700/40 max-md:px-2">
        <h2 className="text-xl font-bold tracking-wide max-md:text-center max-md:text-sm">
          PEOPLEHUB
        </h2>

        <p className="mt-1 text-[9px] tracking-wider text-slate-300 max-md:hidden">
          HUMAN RESOURCE MANAGEMENT
        </p>
      </div>

      {/* Navigation */}
      <nav className="space-y-2 px-3 pt-6 max-md:px-2">
        {navItems.map((item, index) => (
          <NavLink
            key={item.name}
            to={item.path}
            end={item.path === "/dashboard"}
            className={({ isActive }) =>
              `flex items-center rounded-lg px-4 py-3 text-[13px] font-medium transition-all max-md:justify-center max-md:px-2 ${
                isActive
                  ? "bg-[#344e7e] text-white"
                  : "text-slate-300 hover:bg-[#263958] hover:text-white"
              }`
            }
          >
            <span className="max-md:hidden">{item.name}</span>

            <span className="hidden max-md:block text-base">
              {icons[index]}
            </span>
          </NavLink>
        ))}
      </nav>
    </aside>
  );
};
