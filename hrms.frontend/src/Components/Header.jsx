import { useLocation, useNavigate } from "react-router";
import { navItems } from "./Sidebar";
import api from "../API/axios";

export const Header = () => {
  const location = useLocation();
  const navigate = useNavigate();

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

  return (
    <header className="flex h-19 items-center justify-between bg-white px-8 max-md:px-4">
      {/* Breadcrumb */}
      <div className="flex items-center gap-3 text-[13px] text-slate-500">
        <span>Dashboard</span>
        <span className="text-slate-300">/</span>
        <span>
          {navItems.find((item) => item.path === location.pathname)?.name || ""}
        </span>
      </div>

      {/* Profile */}
      <div className="flex items-center gap-3">
        <div className="grid h-9 w-9 place-items-center rounded-full bg-[#e8edf8] text-sm font-bold text-[#435e91]">
          A
        </div>

        <span className="text-[13px] font-semibold text-slate-700 max-sm:hidden">
          Admin
        </span>

        <button
          onClick={handleLogout}
          className="rounded-lg border border-red-200 bg-white px-4 py-2 text-[13px] font-semibold text-red-600 transition-all duration-200 hover:border-red-300 hover:bg-red-50 active:scale-95"
        >
          Logout
        </button>
      </div>
    </header>
  );
};
