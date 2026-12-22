import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import App from "./App";
import { AuthProvider } from "./context/AuthContext";

const doctor = {
  _id: "doctor-1",
  name: "Test Doctor",
  specialty: "Cardiology",
  experienceYears: 5,
  description: "A test profile used for route rendering.",
  image: "",
};

function jsonResponse(data, ok = true, status = 200) {
  return Promise.resolve({
    ok,
    status,
    headers: { get: () => "application/json" },
    json: () => Promise.resolve(data),
    text: () => Promise.resolve(JSON.stringify(data)),
  });
}

function tokenFor(role) {
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  return `${encode({ alg: "HS256", typ: "JWT" })}.${encode({
    id: `${role}-1`,
    email: `${role}@example.com`,
    role,
    exp: Math.floor(Date.now() / 1000) + 3600,
  })}.test-signature`;
}

function renderRoute(route, role) {
  localStorage.clear();
  if (role) localStorage.setItem("token", tokenFor(role));
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>
  );
}

beforeEach(() => {
  window.scrollTo = jest.fn();
  global.fetch = jest.fn((input) => {
    const url = String(input);
    if (url.includes("/doctor/allDoctors")) return jsonResponse([doctor]);
    if (url.includes("/doctor/getDoctor/")) return jsonResponse(doctor);
    if (url.includes("/doctor/doctor/bySpecialty/")) return jsonResponse([]);
    if (url.includes("/doctor/count")) return jsonResponse({ count: 1 });
    if (url.includes("/department/allDepartment")) {
      return jsonResponse([{ _id: "department-1", name: "Cardiology", description: "Heart care" }]);
    }
    if (url.includes("/department/count")) return jsonResponse({ count: 1 });
    if (url.includes("/appointment/getAppointments")) return jsonResponse([]);
    if (url.includes("/user/register")) {
      return jsonResponse({
        token: tokenFor("user"),
        user: { id: "user-1", name: "New Patient", email: "user@example.com", role: "user" },
      }, true, 201);
    }
    return jsonResponse({ message: "Route not found" }, false, 404);
  });
});

afterEach(() => {
  localStorage.clear();
  jest.restoreAllMocks();
});

const openMobileNavigation = () => {
  fireEvent.click(screen.getByRole("button", { name: "Open navigation menu" }));
  return within(document.getElementById("mobile-navigation"));
};

test("guest navigation exposes login, registration, and the admin portal", () => {
  renderRoute("/about");

  expect(screen.getByRole("link", { name: "Log in" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Create account" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Admin Portal" })).toBeInTheDocument();

  const mobile = openMobileNavigation();
  expect(mobile.getByRole("link", { name: "Log in" })).toBeInTheDocument();
  expect(mobile.getByRole("link", { name: "Create account" })).toBeInTheDocument();
});

test("the footer admin portal link opens the existing login page", async () => {
  renderRoute("/about");

  fireEvent.click(screen.getByRole("link", { name: "Admin Portal" }));

  expect(
    await screen.findByRole("heading", { name: "Welcome back" })
  ).toBeInTheDocument();
});

test("patient navigation shows the patient dashboard and not the admin dashboard", () => {
  renderRoute("/about", "user");

  expect(
    screen.getByRole("link", { name: "Patient Dashboard" })
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("link", { name: "Admin Dashboard" })
  ).not.toBeInTheDocument();

  const mobile = openMobileNavigation();
  expect(
    mobile.getByRole("link", { name: "Patient Dashboard" })
  ).toBeInTheDocument();
  expect(
    mobile.queryByRole("link", { name: "Admin Dashboard" })
  ).not.toBeInTheDocument();
  expect(mobile.getByRole("button", { name: "Sign out" })).toBeInTheDocument();
});

test("admin navigation shows the admin dashboard and not the patient dashboard", () => {
  renderRoute("/about", "admin");

  expect(
    screen.getByRole("link", { name: "Admin Dashboard" })
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("link", { name: "Patient Dashboard" })
  ).not.toBeInTheDocument();

  const mobile = openMobileNavigation();
  expect(
    mobile.getByRole("link", { name: "Admin Dashboard" })
  ).toBeInTheDocument();
  expect(
    mobile.queryByRole("link", { name: "Patient Dashboard" })
  ).not.toBeInTheDocument();
  expect(mobile.getByRole("button", { name: "Sign out" })).toBeInTheDocument();
});

test("signing out restores the guest navigation", async () => {
  renderRoute("/about", "user");

  expect(
    screen.getByRole("link", { name: "Patient Dashboard" })
  ).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Sign out" }));

  await waitFor(() => expect(localStorage.getItem("token")).toBeNull());
  expect(await screen.findByRole("link", { name: "Log in" })).toBeInTheDocument();
  expect(
    screen.queryByRole("link", { name: "Patient Dashboard" })
  ).not.toBeInTheDocument();
});

test("renders the redesigned public homepage with API-backed sections", async () => {
  renderRoute("/");
  expect(await screen.findByRole("heading", { name: /Your Health Deserves the Best Care/i })).toBeInTheDocument();
  expect(await screen.findAllByText("Dr. Test Doctor")).not.toHaveLength(0);
  expect(screen.getByRole("heading", { name: "Find the right department" })).toBeInTheDocument();
});

test("renders doctor and department directory routes", async () => {
  renderRoute("/doctors");
  expect(await screen.findByRole("heading", { name: "Find the right specialist for you" })).toBeInTheDocument();
  expect(await screen.findByText("Dr. Test Doctor")).toBeInTheDocument();
});

test("redirects legacy mixed-case routes and renders not-found pages", async () => {
  renderRoute("/About");
  expect(await screen.findByRole("heading", { name: "A simpler connection between patients and doctors" })).toBeInTheDocument();
});

test("protects appointments and patient routes from guests", async () => {
  renderRoute("/add-appointment");
  expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: "Request your next appointment" })).not.toBeInTheDocument();
});

test("preserves booking intent when a guest registers", async () => {
  renderRoute("/add-appointment?doctor=doctor-1");
  expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeInTheDocument();

  fireEvent.click(screen.getAllByRole("link", { name: "Create an account" })[0]);
  expect(await screen.findByRole("heading", { name: "Create your account" })).toBeInTheDocument();

  fireEvent.change(screen.getByLabelText(/Full name/i), { target: { value: "New Patient" } });
  fireEvent.change(screen.getByLabelText(/Email address/i), { target: { value: "user@example.com" } });
  fireEvent.change(screen.getByLabelText(/^Password/i), { target: { value: "test-password" } });
  fireEvent.click(screen.getByRole("button", { name: "Create account" }));

  expect(await screen.findByRole("heading", { name: "Request your next appointment" })).toBeInTheDocument();
  await waitFor(() => expect(screen.getByLabelText(/^Doctor/i)).toHaveValue("doctor-1"));

  const registrationCall = global.fetch.mock.calls.find(([url]) => String(url).includes("/user/register"));
  expect(JSON.parse(registrationCall[1].body)).toEqual({
    name: "New Patient",
    email: "user@example.com",
    password: "test-password",
  });
  expect(JSON.parse(localStorage.getItem("medicio:profile"))).toEqual({ id: "user-1", name: "New Patient" });
});

test("allows a patient to view their own empty appointment dashboard", async () => {
  renderRoute("/dashboard/appointments", "user");
  expect(await screen.findByRole("heading", { name: "My appointments" })).toBeInTheDocument();
  expect(await screen.findByText("You have no appointments yet")).toBeInTheDocument();
});

test("does not expose the admin dashboard to patient accounts", async () => {
  renderRoute("/admin", "user");
  expect(await screen.findByRole("heading", { name: /Good to see you/i })).toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: "Platform directory" })).not.toBeInTheDocument();
});

test("renders real count endpoints in the protected admin overview", async () => {
  renderRoute("/admin", "admin");
  expect(await screen.findByRole("heading", { name: "Platform directory" })).toBeInTheDocument();
  expect(await screen.findByText("Total doctors")).toBeInTheDocument();
  expect(global.fetch).toHaveBeenCalledWith(expect.stringContaining("/doctor/count"), expect.anything());
});

test.each([
  ["/allDoctors", undefined, "Find the right specialist for you"],
  ["/doctor/doctor-1", undefined, "Dr. Test Doctor"],
  ["/departments", undefined, "Explore care by specialty"],
  ["/contact", undefined, "How can we help?"],
  ["/login", undefined, "Welcome back"],
  ["/register", undefined, "Create your account"],
  ["/add-appointment", "user", "Request your next appointment"],
  ["/my-appointments", "user", "My appointments"],
  ["/dashboard", "user", /Good to see you/i],
  ["/dashboard/profile", "user", "Profile settings"],
  ["/add-doctor", "admin", "Add a new doctor"],
  ["/admin/doctors", "admin", "Manage doctors"],
  ["/admin/doctors/new", "admin", "Add a new doctor"],
  ["/admin/departments", "admin", "Manage departments"],
  ["/admin/departments/new", "admin", "Add a department"],
  ["/admin/settings", "admin", "Admin account"],
  ["/page-that-does-not-exist", undefined, "This page is off the chart"],
])("renders the %s route", async (route, role, heading) => {
  renderRoute(route, role);
  expect(await screen.findByRole("heading", { name: heading })).toBeInTheDocument();
});
