import { Routes, Route, Navigate } from "react-router";
import Login from "./Components/Login";
import Dashboard from "./Components/Dashboard";
import Employees from "./Components/Employees";
import Layout from "./Components/Layout";
import Departments from "./Components/Departments";
import Attendance from "./Components/Attendance";
import LeaveRequest from "./Components/LeaveRequests";
import EmployeeRegister from "./Components/EmployeeRegister";
import EmployeeDetails from "./Components/EmployeeDetails";
import SalaryStructures from "./Components/SalaryStructures";
import Payroll from "./Components/Payroll";

const App = () => {
  return (
    <>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<EmployeeRegister />} />
        <Route path="/employee" element={<EmployeeDetails />} />

        <Route element={<Layout />}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/employees" element={<Employees />} />
          <Route path="/departments" element={<Departments />} />
          <Route path="/attendance" element={<Attendance />} />
          <Route path="/leave-requests" element={<LeaveRequest />} />
          <Route path="/salary-structures" element={<SalaryStructures />} />
          <Route path="/payroll" element={<Payroll />} />
        </Route>
      </Routes>
    </>
  );
};

export default App;
