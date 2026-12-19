
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      if (isRegister) {
        await register(name, email, password);
      } else {
        await login(email, password);
      }

      navigate("/");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Something went wrong. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const toggleMode = () => {
    setIsRegister(!isRegister);
    setError("");
    setName("");
    setPassword("");
  };

  return (
    <div className="login-container">
      <form className="login-form" onSubmit={handleSubmit}>
        <h1>StockMate</h1>

        <p className="login-subtitle">
          {isRegister
            ? "Create your account"
            : "Sign in to manage your inventory"}
        </p>

        {error && <div className="login-error">{error}</div>}

        {isRegister && (
          <>
            <label htmlFor="name">Full Name</label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your name"
              minLength={2}
              maxLength={80}
              required
            />
          </>
        )}

        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email"
          required
        />

        <div className="password-label-row">
          <label htmlFor="password">Password</label>

          {!isRegister && (
            <button
              type="button"
              className="text-link forgot-link"
              onClick={() => navigate("/forgot-password")}
            >
              Forgot Password?
            </button>
          )}
        </div>

        <input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your password"
          minLength={isRegister ? 8 : undefined}
          required
        />

        <button type="submit" disabled={submitting}>
          {submitting
            ? "Please wait..."
            : isRegister
              ? "Create Account"
              : "Sign In"}
        </button>

        <div className="register-prompt">
          <span>
            {isRegister
              ? "Already have an account?"
              : "New to StockMate?"}
          </span>

          <button
            type="button"
            className="text-link create-account-link"
            onClick={toggleMode}
          >
            {isRegister ? "Sign In" : "Create Account"}
          </button>
        </div>
      </form>
    </div>
  );
}
