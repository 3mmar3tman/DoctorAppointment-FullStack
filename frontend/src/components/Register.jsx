import { useContext, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { UserPlus } from "lucide-react";
import { AuthContext } from "../context/AuthContext";
import { register } from "../services/authService";
import AuthLayout from "./AuthLayout";
import Button from "./ui/Button";
import FormField from "./ui/FormField";
import { InlineError } from "./ui/Feedback";

export default function Register() {
  const { login } = useContext(AuthContext);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleChange = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const data = await register(form);
      if (!data.token) throw new Error("The service did not return a session. Please try again.");
      login(data.token, data.user);
      const destination = location.state?.from
        ? `${location.state.from.pathname}${location.state.from.search || ""}`
        : "/";
      navigate(destination, { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      description="Join Medicio to request and manage your doctor appointments online."
      footer={<>Already have an account? <Link to="/login" state={location.state} className="rounded font-bold text-medical-600 hover:text-teal-600">Sign in</Link></>}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && <InlineError message={error} />}
        <FormField id="register-name" label="Full name" type="text" name="name" value={form.name} onChange={handleChange} placeholder="Your full name" autoComplete="name" required />
        <FormField id="register-email" label="Email address" type="email" name="email" value={form.email} onChange={handleChange} placeholder="you@example.com" autoComplete="email" required />
        <FormField id="register-password" label="Password" type="password" name="password" value={form.password} onChange={handleChange} placeholder="Create a password" autoComplete="new-password" required />
        <Button type="submit" className="w-full" size="lg" loading={submitting}>
          {!submitting && <UserPlus className="h-4 w-4" aria-hidden="true" />}
          {submitting ? "Creating account…" : "Create account"}
        </Button>
        <p className="text-center text-xs leading-5 text-muted">Your account is created with patient access. Keep your sign-in details private.</p>
      </form>
    </AuthLayout>
  );
}
