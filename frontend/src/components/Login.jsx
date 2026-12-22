import { useContext, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LogIn } from "lucide-react";
import { AuthContext } from "../context/AuthContext";
import { signIn } from "../services/authService";
import AuthLayout from "./AuthLayout";
import Button from "./ui/Button";
import FormField from "./ui/FormField";
import { InlineError } from "./ui/Feedback";

export default function Login() {
  const { login } = useContext(AuthContext);
  const [form, setForm] = useState({ email: "", password: "" });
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
      const data = await signIn(form);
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
      title="Welcome back"
      description="Sign in to request appointments and manage your care schedule."
      footer={<>New to Medicio? <Link to="/register" state={location.state} className="rounded font-bold text-medical-600 hover:text-teal-600">Create an account</Link></>}
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate={false}>
        {error && <InlineError message={error} />}
        <FormField id="login-email" label="Email address" type="email" name="email" value={form.email} onChange={handleChange} placeholder="you@example.com" autoComplete="email" required />
        <FormField id="login-password" label="Password" type="password" name="password" value={form.password} onChange={handleChange} placeholder="Enter your password" autoComplete="current-password" required />
        <Button type="submit" className="w-full" size="lg" loading={submitting}>
          {!submitting && <LogIn className="h-4 w-4" aria-hidden="true" />}
          {submitting ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </AuthLayout>
  );
}
