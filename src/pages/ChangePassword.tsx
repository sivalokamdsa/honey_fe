import { useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { changePassword } from "../api/auth";
import { ApiError } from "../api/registrations";
import SiteNav from "../components/SiteNav";
import Header from "../components/Header";
import "./Register.css";

export default function ChangePassword() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErrors({});
    setGeneralError(null);

    // Only the match check is done here; the server validates the rest.
    if (newPassword !== confirmPassword) {
      setErrors({ confirmPassword: "కొత్త పాస్‌వర్డ్‌లు సరిపోలడం లేదు · Passwords do not match" });
      return;
    }

    setSubmitting(true);
    try {
      await changePassword({ currentPassword, newPassword });
      setDone(true);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length > 0) {
        setErrors(err.fieldErrors);
      } else if (err instanceof ApiError) {
        setGeneralError(err.message);
      } else {
        setGeneralError("Something went wrong. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <SiteNav />

      <Header>
        <p className="tag">Change your password</p>
      </Header>

      <main>
        <div className="register-card">
          {done && (
            <div className="success" role="status">
              <h2>పాస్‌వర్డ్ మార్చబడింది · Password changed</h2>
            </div>
          )}

          <form onSubmit={onSubmit} noValidate>
            <Field label="Current password *" error={errors.currentPassword}>
              <input
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => {
                  setCurrentPassword(e.target.value);
                  setErrors((x) => ({ ...x, currentPassword: "" }));
                }}
              />
            </Field>

            <Field label="New password *" error={errors.newPassword}>
              <input
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  setErrors((x) => ({ ...x, newPassword: "" }));
                }}
              />
            </Field>

            <Field label="Confirm new password *" error={errors.confirmPassword}>
              <input
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  setErrors((x) => ({ ...x, confirmPassword: "" }));
                }}
              />
            </Field>

            {generalError && (
              <div className="form-error" role="alert">
                {generalError}
              </div>
            )}

            <button type="submit" className="btn-honey" disabled={submitting}>
              {submitting ? "Saving…" : "Change password"}
            </button>

            <p className="register-why">
              <Link to="/">Back to home</Link>
            </p>
          </form>
        </div>
      </main>

      <footer>
        <div className="hexline" />© Honey Product
      </footer>
    </>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className={`field${error ? " has-error" : ""}`}>
      <label>
        {label}
        {children}
      </label>
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}
