import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api";
import { QrCode } from "lucide-react";

export default function Auth({ mode }) {
  const isSignup = mode === "signup";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (isSignup) await register(name, email, password);
      else await login(email, password);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Request failed");
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className="auth-wrap">
      <section className="auth-card">
        <div className="brand-mark">
          <QrCode size={25} />
          <b>
            QR<span>IVO</span>
          </b>
        </div>
        <p className="eyebrow">YOUR QR WORKSPACE</p>
        <h1>{isSignup ? "Create your account" : "Welcome back"}</h1>
        <p className="muted">
          {isSignup
            ? "Save and manage your QR codes in one place."
            : "Log in to access your saved QR codes."}
        </p>
        <form onSubmit={submit} className="form-stack">
          {isSignup && (
            <label>
              Full name
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="Your name"
              />
            </label>
          )}
          <label>
            Email address
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="you@example.com"
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength="8"
              required
              placeholder="At least 8 characters"
            />
          </label>
          {!isSignup && (
            <div className="right-link">
              <Link to="/forgot-password">Forgot password?</Link>
            </div>
          )}
          {error && <p className="error">{error}</p>}
          <button className="primary full" disabled={busy}>
            {busy ? "Please wait…" : isSignup ? "Create account" : "Log in"}
          </button>
        </form>
        <p className="auth-switch">
          {isSignup ? "Already have an account?" : "New to QRIVO?"}{" "}
          <Link to={isSignup ? "/login" : "/signup"}>
            {isSignup ? "Log in" : "Create account"}
          </Link>
        </p>
      </section>
    </main>
  );
}

export function ForgotPassword() {
  const [step, setStep] = useState(1),
    [email, setEmail] = useState(""),
    [otp, setOtp] = useState(""),
    [resetToken, setResetToken] = useState(""),
    [password, setPassword] = useState(""),
    [message, setMessage] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const run = async (fn) => {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await fn();
    } catch (e) {
      setError(e.response?.data?.message || "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className="auth-wrap">
      <section className="auth-card">
        <div className="brand-mark">
          <QrCode size={25} />
          <b>
            QR<span>IVO</span>
          </b>
        </div>
        <p className="eyebrow">ACCOUNT RECOVERY</p>
        <h1>
          {step === 1
            ? "Forgot password?"
            : step === 2
              ? "Check your email"
              : "Create new password"}
        </h1>
        <p className="muted">
          {step === 1
            ? "Enter your registered email to receive a reset code."
            : step === 2
              ? "Enter the six-digit code. It expires in five minutes."
              : "Choose a new password for your account."}
        </p>
        {step === 1 && (
          <form
            className="form-stack"
            onSubmit={(e) => {
              e.preventDefault();
              run(async () => {
                const r = await api.post("/auth/forgot-password", { email });
                setMessage(r.data.message);
                setStep(2);
              });
            }}
          >
            <label>
              Email address
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </label>
            <button className="primary full" disabled={busy}>
              {busy ? "Sending…" : "Send OTP"}
            </button>
          </form>
        )}
        {step === 2 && (
          <form
            className="form-stack"
            onSubmit={(e) => {
              e.preventDefault();
              run(async () => {
                const r = await api.post("/auth/verify-reset-otp", {
                  email,
                  otp,
                });
                setResetToken(r.data.resetToken);
                setStep(3);
              });
            }}
          >
            <label>
              6-digit OTP
              <input
                inputMode="numeric"
                maxLength="6"
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                placeholder="000000"
              />
            </label>
            <button className="primary full" disabled={busy}>
              Verify OTP
            </button>
            <button
              type="button"
              className="text-button"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  const r = await api.post("/auth/forgot-password", { email });
                  setMessage(r.data.message);
                })
              }
            >
              Resend code
            </button>
          </form>
        )}
        {step === 3 && (
          <form
            className="form-stack"
            onSubmit={(e) => {
              e.preventDefault();
              run(async () => {
                await api.post("/auth/reset-password", {
                  resetToken,
                  password,
                });
                setMessage("Password updated successfully.");
                setStep(4);
              });
            }}
          >
            <label>
              New password
              <input
                type="password"
                minLength="8"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
              />
            </label>
            <button className="primary full" disabled={busy}>
              Update password
            </button>
          </form>
        )}
        {step === 4 && (
          <Link className="primary full button-link" to="/login">
            Back to login
          </Link>
        )}
        {message && <p className="success">{message}</p>}
        {error && <p className="error">{error}</p>}
        <p className="auth-switch">
          <Link to="/login">← Back to login</Link>
        </p>
      </section>
    </main>
  );
}
