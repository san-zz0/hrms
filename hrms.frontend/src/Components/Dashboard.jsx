import { useEffect, useState } from "react";
import api from "../API/axios";

// Statistics card
const StatCard = ({ title, value, note, color }) => {
  return (
    <div className="flex min-h-26.25 min-w-0 items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className={`h-8 w-8 shrink-0 rounded-lg ${color}`} />

      <div className="min-w-0 flex-1">
        <p className="mb-4 mt-1 text-[11px] font-bold tracking-wide text-slate-500">
          {title}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[26px] font-bold leading-none text-[#24324d]">
            {value}
          </h2>

          <span className="text-[11px] text-slate-400">{note}</span>
        </div>
      </div>
    </div>
  );
};

// Department distribution chart
const DepartmentChart = ({ departments = [], totalEmployees = 0 }) => {
  const colors = [
    "#526fee",
    "#27a982",
    "#f5a142",
    "#9874dc",
    "#e56b8a",
    "#36a9c9",
  ];

  let currentAngle = 0;

  const gradient = departments
    .map((item, index) => {
      const percentage = totalEmployees
        ? (item.totalEmployees / totalEmployees) * 100
        : 0;

      const start = currentAngle;

      currentAngle += percentage * 3.6;

      return `${colors[index % colors.length]} ${start}deg ${currentAngle}deg`;
    })
    .join(", ");

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="text-lg font-bold text-[#293751]">
        Department Distribution
      </h3>

      <div className="flex min-h-48.75 items-center justify-around gap-4 max-sm:flex-wrap">
        <div
          className="grid h-37.5 w-37.5 shrink-0 place-items-center rounded-full"
          style={{
            background: totalEmployees
              ? `conic-gradient(${gradient})`
              : "#e8edf4",
          }}
        >
          <div className="flex h-20.5 w-20.5 flex-col items-center justify-center rounded-full bg-white">
            <h2 className="text-xl font-bold text-[#293751]">
              {totalEmployees}
            </h2>

            <span className="text-[10px] text-slate-400">People</span>
          </div>
        </div>

        <div className="flex flex-col gap-5">
          {departments.map((department, index) => (
            <div
              key={department.departmentName}
              className="flex min-w-27.5 items-center gap-2 text-xs text-slate-500"
            >
              <span
                className="h-3 w-3 shrink-0 rounded-full"
                style={{
                  backgroundColor: colors[index % colors.length],
                }}
              />

              <span>{department.departmentName}</span>

              <span className="ml-auto font-medium">
                {department.totalEmployees}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// Attendance chart
const AttendanceChart = ({ attendance = [] }) => {
  const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  // Create all 7 days, including days with no attendance records.
  const chartData = weekdays.map((day, index) => {
    const date = new Date();
    const currentDay = date.getDay();

    const difference = currentDay === 0 ? -6 : 1 - currentDay;

    date.setDate(date.getDate() + difference + index);

    const dateString = `${date.getFullYear()}-${String(
      date.getMonth() + 1,
    ).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

    const record = attendance.find((item) => item.workDate === dateString);

    return {
      day,
      count: record?.totalEmployeesPresent ?? 0,
    };
  });

  const max = Math.max(...chartData.map((item) => item.count), 1);

  const points = chartData.map((item, index) => {
    const x = 20 + index * (352 / 6);
    const y = 116 - (item.count / max) * 96;

    return [x, y];
  });

  const line = points.map((point) => point.join(",")).join(" ");

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="text-lg font-bold text-[#293751]">Attendance Overview</h3>

      <p className="mt-1 text-xs text-slate-400">Daily attendance trend</p>

      <div className="mt-5">
        <svg
          viewBox="0 0 390 145"
          className="block h-37.5 w-full"
          preserveAspectRatio="none"
        >
          {[20, 52, 84, 116].map((y) => (
            <line key={y} x1="20" y1={y} x2="372" y2={y} stroke="#e8edf4" />
          ))}

          <polyline
            points={line}
            fill="none"
            stroke="#526fee"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {points.map(([x, y], index) => (
            <circle
              key={index}
              cx={x}
              cy={y}
              r="4"
              fill="#526fee"
              stroke="white"
              strokeWidth="1.5"
            />
          ))}
        </svg>

        <div className="flex justify-between px-3 text-[11px] font-medium text-slate-400">
          {chartData.map((item) => (
            <span key={item.day}>{item.day}</span>
          ))}
        </div>
      </div>
    </div>
  );
};

// Utility functions
const getMondayDate = () => {
  const date = new Date();
  const day = date.getDay();

  const difference = day === 0 ? -6 : 1 - day;

  date.setDate(date.getDate() + difference);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const dayOfMonth = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${dayOfMonth}`;
};

// Percentage calculation
const percentage = (value, total) => {
  if (!total) return 0;

  return ((value / total) * 100).toFixed(1);
};

// Dashboard component
const Dashboard = () => {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        setLoading(true);

        const fromDate = getMondayDate();

        const response = await api.get("/dashboard", {
          params: {
            fromDate,
          },
          withCredentials: true
        });

        setDashboard(response.data);
      } catch (error) {
        console.error("Dashboard error:", error);

        setError("Failed to load dashboard data.");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  if (loading) {
    return <div className="p-6">Loading dashboard...</div>;
  }

  if (error) {
    return <div className="p-6 text-red-500">{error}</div>;
  }

  if (!dashboard) return null;

  return (
    <section className="space-y-6 p-6 max-md:p-4">
      <div>
        <h1 className="text-[26px] font-bold text-[#24324d]">Dashboard</h1>

        <p className="mt-1 text-sm text-slate-500">
          Overview of your workforce
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="TOTAL EMPLOYEES"
          value={dashboard.totalEmployees}
          note={`+${dashboard.totalNewEmployeesThisMonth} this month`}
          color="bg-blue-100"
        />

        <StatCard
          title="ACTIVE EMPLOYEES"
          value={dashboard.totalActiveEmployees}
          note={`${percentage(
            dashboard.totalActiveEmployees,
            dashboard.totalEmployees,
          )}% of workforce`}
          color="bg-emerald-100"
        />

        <StatCard
          title="PRESENT TODAY"
          value={dashboard.totalEmployeesPresent}
          note={`${percentage(
            dashboard.totalEmployeesPresent,
            dashboard.totalActiveEmployees,
          )}% attendance`}
          color="bg-orange-100"
        />

        <StatCard
          title="ON LEAVE"
          value={dashboard.totalLeaveToday}
          note={`${percentage(
            dashboard.totalLeaveToday,
            dashboard.totalEmployees,
          )}% of workforce`}
          color="bg-purple-100"
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.25fr_0.95fr]">
        <AttendanceChart attendance={dashboard.weeklyAttendance} />

        <DepartmentChart
          departments={dashboard.departmentWiseEmployees}
          totalEmployees={dashboard.totalEmployees}
        />
      </div>
    </section>
  );
};

export default Dashboard;
