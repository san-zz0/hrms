
import { useState } from "react";
import { useNavigate } from "react-router";
import api from "../API/axios";

const EmployeeRegister = () => {
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");

  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const navigate = useNavigate();

  // Step 1: Send OTP to employee email
  const handleSendOtp = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const response = await api.post("/User/send-code", {
        email,
      });

      setOtpSent(true);
      setSuccess(
        response.data.message || "Verification code sent successfully."
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to send verification code."
      );
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify OTP and register user
  const handleVerifyOtp = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const response = await api.post("/User/verify-code", {
        email,
        otp,
        username,
        password,
      });

      setSuccess(
        response.data.message || "Registration successful."
      );

      // Redirect to login after successful registration
      setTimeout(() => {
        navigate("/login");
      }, 1500);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Invalid or expired verification code."
      );
    } finally {
      setLoading(false);
    }
  };

  // Reset registration to change email
  const handleChangeEmail = () => {
    setOtpSent(false);
    setOtp("");
    setError("");
    setSuccess("");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 px-4 py-8">
      <div className="w-full max-w-sm bg-white border border-slate-200 rounded-lg p-8">

        {/* Branding */}
        <div className="mb-8">
          <h1 className="text-xl font-bold tracking-wide text-[#172541]">
            PEOPLEHUB
          </h1>

          <p className="text-[10px] tracking-wider text-slate-400 mt-1">
            HUMAN RESOURCE MANAGEMENT
          </p>
        </div>

        {/* Heading */}
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-[#172541]">
            Create Account
          </h2>

          <p className="text-sm text-slate-500 mt-1">
            Register using your employee email address.
          </p>
        </div>

        {/* Registration Form */}
        <form
          onSubmit={otpSent ? handleVerifyOtp : handleSendOtp}
          className="space-y-5"
        >

          {/* Email */}
          <div>
            <label className="block text-sm font-medium text-slate-600 mb-2">
              Email Address
            </label>

            <input
              type="email"
              placeholder="Enter your registered email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              disabled={otpSent}
              required
              className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-md outline-none focus:border-[#344e7e] transition disabled:opacity-60"
            />
          </div>

          {/* Username */}
          <div>
            <label className="block text-sm font-medium text-slate-600 mb-2">
              Username
            </label>

            <input
              type="text"
              placeholder="Choose a username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              required
              disabled={loading}
              className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-md outline-none focus:border-[#344e7e] transition"
            />
          </div>

          {/* Password */}
          <div>
            <label className="block text-sm font-medium text-slate-600 mb-2">
              Password
            </label>

            <input
              type="password"
              placeholder="Create a password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              required
              disabled={loading}
              className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-md outline-none focus:border-[#344e7e] transition"
            />
          </div>

          {/* OTP Input */}
          {otpSent && (
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-2">
                Verification Code
              </label>

              <input
                type="text"
                inputMode="numeric"
                placeholder="Enter 6-digit OTP"
                value={otp}
                onChange={(e) =>
                  setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                maxLength={6}
                required
                disabled={loading}
                className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-md outline-none focus:border-[#344e7e] transition tracking-widest"
              />

              <p className="text-xs text-slate-400 mt-2">
                Enter the verification code sent to your email.
                The code expires in 5 minutes.
              </p>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <p className="text-sm text-red-600">
              {error}
            </p>
          )}

          {/* Success Message */}
          {success && (
            <p className="text-sm text-green-600">
              {success}
            </p>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading || (otpSent && otp.length !== 6)}
            className="w-full py-2.5 bg-[#344e7e] text-white text-sm font-medium rounded-md hover:bg-[#263958] transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading
              ? otpSent
                ? "Verifying..."
                : "Sending code..."
              : otpSent
                ? "Verify & Register"
                : "Send Verification Code"}
          </button>

          {/* Change Email */}
          {otpSent && (
            <button
              type="button"
              onClick={handleChangeEmail}
              disabled={loading}
              className="w-full text-sm text-[#344e7e] hover:underline"
            >
              Change Email Address
            </button>
          )}
        </form>

        {/* Login Link */}
        <div className="mt-6 pt-5 border-t border-slate-100 text-center">
          <p className="text-sm text-slate-500">
            Already have an account?{" "}
            <button
              type="button"
              onClick={() => navigate("/login")}
              className="font-medium text-[#344e7e] hover:underline"
            >
              Sign in
            </button>
          </p>
        </div>

      </div>
    </div>
  );
};

export default EmployeeRegister;
