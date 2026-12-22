import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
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
    if (url.includes("/appointment/admin/appointments/stats")) {
      return jsonResponse({ total: 4, pending: 1, confirmed: 1, completed: 1, cancelled: 1 });
    }
    if (url.includes("/appointment/admin/appointments")) {
      return jsonResponse({
        appointments: [
          {
            _id: "appointment-admin-1",
            user: { _id: "user-1", name: "Patient One", email: "patient@example.com" },
            doctor,
            date: "2099-01-15T00:00:00.000Z",
            reason: "Initial consultation",
            status: "pending",
          },
        ],
        pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
      });
    }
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
  expect(await screen.findByText("Appointment statistics")).toBeInTheDocument();
  expect(global.fetch).toHaveBeenCalledWith(expect.stringContaining("/doctor/count"), expect.anything());
  expect(global.fetch).toHaveBeenCalledWith(expect.stringContaining("/appointment/admin/appointments/stats"), expect.anything());
});

test("admin overview keeps directory counts visible when appointment statistics fail", async () => {
  global.fetch = jest.fn((input) => {
    const url = String(input);
    if (url.includes("/doctor/count")) return jsonResponse({ count: 3 });
    if (url.includes("/department/count")) return jsonResponse({ count: 2 });
    if (url.includes("/appointment/admin/appointments/stats")) {
      return jsonResponse({ message: "Statistics unavailable" }, false, 500);
    }
    return jsonResponse({ message: "Route not found" }, false, 404);
  });

  renderRoute("/admin", "admin");

  expect(await screen.findByText("Total doctors")).toBeInTheDocument();
  expect(screen.getByText("3")).toBeInTheDocument();
  expect(screen.getByText("Total departments")).toBeInTheDocument();
  expect(screen.getByText("2")).toBeInTheDocument();
  expect(screen.getByText("Appointment statistics")).toBeInTheDocument();
  expect(await screen.findByText("Statistics unavailable")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Manage appointments" })).toBeInTheDocument();
});

test("does not expose admin appointments to patient accounts", async () => {
  renderRoute("/admin/appointments", "user");
  expect(await screen.findByRole("heading", { name: /Good to see you/i })).toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: "Manage appointments" })).not.toBeInTheDocument();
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
  ["/admin/appointments", "admin", "Manage appointments"],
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

test("admin appointments page renders stats, filters, search, and pagination", async () => {
  const patientOne = { _id: "user-1", name: "Patient One", email: "patient@example.com" };
  const patientTwo = { _id: "user-2", name: "Patient Two", email: "patient2@example.com" };
  const pendingAppointment = {
    _id: "appointment-admin-1",
    user: patientOne,
    doctor,
    date: "2099-01-15T00:00:00.000Z",
    reason: "Initial consultation",
    status: "pending",
  };
  const completedAppointment = {
    _id: "appointment-admin-2",
    user: patientTwo,
    doctor,
    date: "2020-01-15T00:00:00.000Z",
    reason: "Completed visit",
    status: "completed",
  };

  global.fetch = jest.fn((input) => {
    const url = String(input);
    if (url.includes("/appointment/admin/appointments/stats")) {
      return jsonResponse({ total: 12, pending: 5, confirmed: 3, completed: 2, cancelled: 2 });
    }
    if (url.includes("/appointment/admin/appointments")) {
      const isPageTwo = url.includes("page=2");
      return jsonResponse({
        appointments: [isPageTwo ? completedAppointment : pendingAppointment],
        pagination: { page: isPageTwo ? 2 : 1, limit: 10, total: 12, totalPages: 2 },
      });
    }
    return jsonResponse({ message: "Route not found" }, false, 404);
  });

  renderRoute("/admin/appointments", "admin");

  expect(await screen.findByRole("heading", { name: "Manage appointments" })).toBeInTheDocument();
  expect(await screen.findAllByText("Patient One")).not.toHaveLength(0);
  await screen.findByText("Total appointments");
  const statsSection = screen
    .getByRole("heading", { name: "Appointment statistics" })
    .closest("section");
  expect(within(statsSection).getByText("12")).toBeInTheDocument();
  expect(within(statsSection).getByText("5")).toBeInTheDocument();
  expect(within(statsSection).getByText("3")).toBeInTheDocument();
  expect(within(statsSection).getAllByText("2")).toHaveLength(2);

  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  expect(await screen.findAllByText("Patient Two")).not.toHaveLength(0);
  expect(await screen.findByText("Page 2 of 2")).toBeInTheDocument();
  expect(global.fetch).toHaveBeenCalledWith(
    expect.stringContaining("page=2"),
    expect.anything()
  );

  fireEvent.click(screen.getByRole("button", { name: "Previous page" }));
  expect(await screen.findAllByText("Patient One")).not.toHaveLength(0);

  fireEvent.click(screen.getByRole("button", { name: "Pending" }));
  await waitFor(() =>
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining("status=pending"),
      expect.anything()
    )
  );

  fireEvent.change(screen.getByLabelText("Search appointments"), {
    target: { value: "  Patient One  " },
  });
  fireEvent.click(screen.getByRole("button", { name: "Apply filters" }));
  await waitFor(() =>
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining("search=Patient+One"),
      expect.anything()
    )
  );

  fireEvent.change(screen.getByLabelText("Appointment date"), {
    target: { value: "2099-01-15" },
  });
  await waitFor(() =>
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining("date=2099-01-15"),
      expect.anything()
    )
  );

  fireEvent.click(screen.getByRole("button", { name: "Clear" }));
  expect(screen.getByLabelText("Search appointments")).toHaveValue("");
  expect(screen.getByLabelText("Appointment date")).toHaveValue("");
  expect(screen.getByRole("button", { name: "All" })).toHaveAttribute(
    "aria-pressed",
    "true"
  );
});

test("admin appointment details enforce confirmed lifecycle actions and refresh data", async () => {
  let appointment = {
    _id: "appointment-admin-1",
    user: { _id: "user-1", name: "Patient One", email: "patient@example.com" },
    doctor,
    date: "2099-01-15T00:00:00.000Z",
    reason: "Initial consultation",
    status: "pending",
  };
  let statusCalls = 0;
  let listCalls = 0;
  let statsCalls = 0;

  global.fetch = jest.fn((input, options = {}) => {
    const url = String(input);
    if (url.includes("/appointment/admin/appointments/stats")) {
      statsCalls += 1;
      return jsonResponse({
        total: 1,
        pending: appointment.status === "pending" ? 1 : 0,
        confirmed: appointment.status === "confirmed" ? 1 : 0,
        completed: appointment.status === "completed" ? 1 : 0,
        cancelled: 0,
      });
    }
    if (url.includes("/appointment/admin/appointments/appointment-admin-1/status")) {
      statusCalls += 1;
      const nextStatus = JSON.parse(options.body).status;
      appointment = { ...appointment, status: nextStatus };
      return jsonResponse({
        message: "Appointment status updated successfully",
        appointment,
      });
    }
    if (url.includes("/appointment/admin/appointments")) {
      listCalls += 1;
      return jsonResponse({
        appointments: [appointment],
        pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
      });
    }
    return jsonResponse({ message: "Route not found" }, false, 404);
  });

  renderRoute("/admin/appointments", "admin");

  expect(await screen.findAllByText("Patient One")).not.toHaveLength(0);
  await screen.findByText("Total appointments");
  const initialListCalls = listCalls;
  const initialStatsCalls = statsCalls;

  fireEvent.click(
    screen.getAllByRole("button", { name: "View details for Patient One" })[0]
  );
  let dialog = await screen.findByRole("dialog", { name: "Appointment details" });
  expect(within(dialog).getByText("Initial consultation")).toBeInTheDocument();
  expect(
    within(dialog).getByRole("button", { name: "Confirm appointment" })
  ).toBeInTheDocument();
  expect(
    within(dialog).getByRole("button", { name: "Cancel appointment" })
  ).toBeInTheDocument();
  expect(
    within(dialog).queryByRole("button", { name: "Mark as completed" })
  ).not.toBeInTheDocument();

  fireEvent.click(
    within(dialog).getByRole("button", { name: "Confirm appointment" })
  );
  expect(
    within(dialog).getByRole("alertdialog", { name: "Confirm status change" })
  ).toBeInTheDocument();
  expect(
    within(dialog).queryByRole("button", { name: "Confirm appointment" })
  ).not.toBeInTheDocument();
  fireEvent.click(
    within(dialog).getByRole("button", { name: "Yes, confirm appointment" })
  );

  await waitFor(() => expect(statusCalls).toBe(1));
  expect(global.fetch).toHaveBeenCalledWith(
    expect.stringContaining(
      "/appointment/admin/appointments/appointment-admin-1/status"
    ),
    expect.objectContaining({
      method: "PATCH",
      body: JSON.stringify({ status: "confirmed" }),
    })
  );
  await waitFor(() => expect(listCalls).toBe(initialListCalls + 1));
  await waitFor(() => expect(statsCalls).toBe(initialStatsCalls + 1));

  dialog = screen.getByRole("dialog", { name: "Appointment details" });
  await waitFor(() =>
    expect(
      within(dialog).getByRole("button", { name: "Mark as completed" })
    ).toBeInTheDocument()
  );
  expect(
    within(dialog).getByRole("button", { name: "Cancel appointment" })
  ).toBeInTheDocument();
  expect(
    within(dialog).queryByRole("button", { name: "Confirm appointment" })
  ).not.toBeInTheDocument();

  fireEvent.click(
    within(dialog).getByRole("button", { name: "Mark as completed" })
  );
  fireEvent.click(
    within(dialog).getByRole("button", { name: "Yes, mark as completed" })
  );

  await waitFor(() => expect(statusCalls).toBe(2));
  expect(global.fetch).toHaveBeenCalledWith(
    expect.stringContaining(
      "/appointment/admin/appointments/appointment-admin-1/status"
    ),
    expect.objectContaining({
      method: "PATCH",
      body: JSON.stringify({ status: "completed" }),
    })
  );
  await waitFor(() =>
    expect(
      within(dialog).getByText(
        "This appointment is completed and cannot be changed further."
      )
    ).toBeInTheDocument()
  );
  expect(
    within(dialog).queryByRole("button", { name: "Cancel appointment" })
  ).not.toBeInTheDocument();
  expect(
    within(dialog).queryByRole("button", { name: "Mark as completed" })
  ).not.toBeInTheDocument();
});

test("admin status conflict refreshes appointments and closes stale details", async () => {
  let appointment = {
    _id: "appointment-admin-1",
    user: { _id: "user-1", name: "Patient One", email: "patient@example.com" },
    doctor,
    date: "2099-01-15T00:00:00.000Z",
    reason: "Initial consultation",
    status: "pending",
  };
  let statusCalls = 0;
  let listCalls = 0;
  let statsCalls = 0;

  global.fetch = jest.fn((input) => {
    const url = String(input);
    if (url.includes("/appointment/admin/appointments/stats")) {
      statsCalls += 1;
      return jsonResponse({
        total: 1,
        pending: appointment.status === "pending" ? 1 : 0,
        confirmed: appointment.status === "confirmed" ? 1 : 0,
        completed: 0,
        cancelled: 0,
      });
    }
    if (url.includes("/appointment/admin/appointments/appointment-admin-1/status")) {
      statusCalls += 1;
      appointment = { ...appointment, status: "confirmed" };
      return jsonResponse(
        { message: "Appointment status changed. Please refresh and try again." },
        false,
        409
      );
    }
    if (url.includes("/appointment/admin/appointments")) {
      listCalls += 1;
      return jsonResponse({
        appointments: [appointment],
        pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
      });
    }
    return jsonResponse({ message: "Route not found" }, false, 404);
  });

  renderRoute("/admin/appointments", "admin");

  expect(await screen.findAllByText("Patient One")).not.toHaveLength(0);
  await screen.findByText("Total appointments");
  const initialListCalls = listCalls;
  const initialStatsCalls = statsCalls;

  fireEvent.click(
    screen.getAllByRole("button", { name: "View details for Patient One" })[0]
  );
  const dialog = await screen.findByRole("dialog", {
    name: "Appointment details",
  });
  fireEvent.click(
    within(dialog).getByRole("button", { name: "Confirm appointment" })
  );
  fireEvent.click(
    within(dialog).getByRole("button", { name: "Yes, confirm appointment" })
  );

  expect(
    await screen.findByText(
      "Appointment status changed. Please refresh and try again."
    )
  ).toBeInTheDocument();
  await waitFor(() => expect(statusCalls).toBe(1));
  await waitFor(() => expect(listCalls).toBe(initialListCalls + 1));
  await waitFor(() => expect(statsCalls).toBe(initialStatsCalls + 1));
  await waitFor(() =>
    expect(
      screen.queryByRole("dialog", { name: "Appointment details" })
    ).not.toBeInTheDocument()
  );
  await waitFor(() =>
    expect(screen.getAllByText("Confirmed")).not.toHaveLength(0)
  );
  expect(listCalls).toBe(initialListCalls + 1);
  expect(statsCalls).toBe(initialStatsCalls + 1);
});

test("patient appointments show lifecycle statuses and cancel only active appointments", async () => {
  const careDoctor = { ...doctor, _id: "doctor-care", name: "Care Doctor" };
  const stored = [
    {
      _id: "appt-pending",
      doctor: careDoctor,
      date: "2099-01-15T00:00:00.000Z",
      reason: "Pending checkup",
      status: "pending",
    },
    {
      _id: "appt-confirmed",
      doctor: careDoctor,
      date: "2099-01-16T00:00:00.000Z",
      reason: "Confirmed follow-up",
      status: "confirmed",
    },
    {
      _id: "appt-legacy",
      doctor: careDoctor,
      date: "2099-01-17T00:00:00.000Z",
      reason: "Legacy request",
    },
    {
      _id: "appt-completed",
      doctor: careDoctor,
      date: "2020-01-15T00:00:00.000Z",
      reason: "Completed visit",
      status: "completed",
    },
    {
      _id: "appt-cancelled",
      doctor: careDoctor,
      date: "2020-01-16T00:00:00.000Z",
      reason: "Cancelled visit",
      status: "cancelled",
    },
  ];
  let appointments = stored.map((appointment) => ({ ...appointment }));
  let cancelRequests = 0;
  let getRequests = 0;
  let resolveCancel;

  global.fetch = jest.fn((input) => {
    const url = String(input);
    if (url.includes("/appointment/cancelAppointment/")) {
      cancelRequests += 1;
      const id = url.split("/").pop();
      return new Promise((resolve) => {
        resolveCancel = () => {
          appointments = appointments.map((appointment) =>
            appointment._id === id
              ? { ...appointment, status: "cancelled" }
              : appointment
          );
          resolve(
            jsonResponse({
              message: "Appointment cancelled successfully",
              appointment: appointments.find(
                (appointment) => appointment._id === id
              ),
            })
          );
        };
      });
    }
    if (url.includes("/appointment/getAppointments")) {
      getRequests += 1;
      return jsonResponse(appointments);
    }
    return jsonResponse({ message: "Route not found" }, false, 404);
  });

  renderRoute("/my-appointments", "user");

  expect(await screen.findByRole("heading", { name: "My appointments" })).toBeInTheDocument();
  expect(await screen.findByText(/Pending checkup/)).toBeInTheDocument();
  expect(screen.getAllByText("Pending")).toHaveLength(2);
  expect(screen.getAllByText("Confirmed")).toHaveLength(1);
  expect(screen.getAllByText("Completed")).toHaveLength(1);
  expect(screen.getAllByText("Cancelled")).toHaveLength(1);

  const cancelButtonName = "Cancel appointment with Care Doctor";
  expect(screen.getAllByRole("button", { name: cancelButtonName })).toHaveLength(3);

  fireEvent.click(screen.getByRole("button", { name: /^past/ }));
  expect(screen.queryAllByRole("button", { name: cancelButtonName })).toHaveLength(0);
  fireEvent.click(screen.getByRole("button", { name: /^all/ }));

  const initialGetRequests = getRequests;
  fireEvent.click(screen.getAllByRole("button", { name: cancelButtonName })[0]);
  const dialog = await screen.findByRole("dialog", {
    name: "Cancel this appointment?",
  });
  expect(within(dialog).getByText("Dr. Care Doctor")).toBeInTheDocument();

  fireEvent.click(
    within(dialog).getByRole("button", { name: "Yes, cancel appointment" })
  );
  await waitFor(() =>
    expect(
      within(dialog).getByRole("button", { name: "Cancelling…" })
    ).toBeDisabled()
  );
  fireEvent.click(
    within(dialog).getByRole("button", { name: "Cancelling…" })
  );
  expect(cancelRequests).toBe(1);

  await act(async () => {
    resolveCancel();
  });

  await waitFor(() => expect(getRequests).toBe(initialGetRequests + 1));
  await waitFor(() =>
    expect(
      screen.queryByRole("dialog", { name: "Cancel this appointment?" })
    ).not.toBeInTheDocument()
  );
  await waitFor(() => expect(screen.getAllByText("Cancelled")).toHaveLength(2));
  expect(screen.getAllByRole("button", { name: cancelButtonName })).toHaveLength(2);
  expect(global.fetch).toHaveBeenCalledWith(
    expect.stringContaining("/appointment/cancelAppointment/appt-pending"),
    expect.objectContaining({ method: "DELETE" })
  );
});

test("patient cancellation conflict refreshes appointments and closes stale confirmation", async () => {
  let storedStatus = "confirmed";
  let getRequests = 0;
  let cancelRequests = 0;

  global.fetch = jest.fn((input) => {
    const url = String(input);
    if (url.includes("/appointment/cancelAppointment/")) {
      cancelRequests += 1;
      storedStatus = "completed";
      return jsonResponse(
        { message: "Only pending or confirmed appointments can be cancelled." },
        false,
        409
      );
    }
    if (url.includes("/appointment/getAppointments")) {
      getRequests += 1;
      return jsonResponse([
        {
          _id: "appt-conflict",
          doctor,
          date: "2099-01-15T00:00:00.000Z",
          reason: "Follow-up visit",
          status: storedStatus,
        },
      ]);
    }
    return jsonResponse({ message: "Route not found" }, false, 404);
  });

  renderRoute("/my-appointments", "user");

  expect(await screen.findByText(/Follow-up visit/)).toBeInTheDocument();
  fireEvent.click(
    screen.getByRole("button", {
      name: "Cancel appointment with Test Doctor",
    })
  );
  const dialog = await screen.findByRole("dialog", {
    name: "Cancel this appointment?",
  });
  fireEvent.click(
    within(dialog).getByRole("button", { name: "Yes, cancel appointment" })
  );

  expect(
    await screen.findByText(
      "Only pending or confirmed appointments can be cancelled."
    )
  ).toBeInTheDocument();
  await waitFor(() =>
    expect(
      screen.queryByRole("dialog", { name: "Cancel this appointment?" })
    ).not.toBeInTheDocument()
  );
  await waitFor(() => expect(getRequests).toBe(2));
  await waitFor(() =>
    expect(screen.getAllByText("Completed")).not.toHaveLength(0)
  );
  expect(
    screen.queryByRole("button", {
      name: "Cancel appointment with Test Doctor",
    })
  ).not.toBeInTheDocument();
  expect(cancelRequests).toBe(1);
});

test("patient cancellation keeps confirmation open for non-conflict errors", async () => {
  global.fetch = jest.fn((input) => {
    const url = String(input);
    if (url.includes("/appointment/cancelAppointment/")) {
      return jsonResponse(
        { message: "The request could not be completed." },
        false,
        500
      );
    }
    if (url.includes("/appointment/getAppointments")) {
      return jsonResponse([
        {
          _id: "appt-error",
          doctor,
          date: "2099-01-15T00:00:00.000Z",
          reason: "Follow-up visit",
          status: "confirmed",
        },
      ]);
    }
    return jsonResponse({ message: "Route not found" }, false, 404);
  });

  renderRoute("/my-appointments", "user");

  expect(await screen.findByText(/Follow-up visit/)).toBeInTheDocument();
  fireEvent.click(
    screen.getByRole("button", {
      name: "Cancel appointment with Test Doctor",
    })
  );
  const dialog = await screen.findByRole("dialog", {
    name: "Cancel this appointment?",
  });
  fireEvent.click(
    within(dialog).getByRole("button", { name: "Yes, cancel appointment" })
  );

  expect(
    await within(dialog).findByText("The request could not be completed.")
  ).toBeInTheDocument();
  expect(within(dialog).getByRole("alert")).toHaveTextContent(
    "The request could not be completed."
  );
  expect(
    screen.getByRole("dialog", { name: "Cancel this appointment?" })
  ).toBeInTheDocument();
});

test("an expired session during cancellation returns the patient to login", async () => {
  global.fetch = jest.fn((input) => {
    const url = String(input);
    if (url.includes("/appointment/cancelAppointment/")) {
      return jsonResponse({ message: "Invalid or expired token." }, false, 401);
    }
    if (url.includes("/appointment/getAppointments")) {
      return jsonResponse([
        {
          _id: "appt-expired",
          doctor,
          date: "2099-01-15T00:00:00.000Z",
          reason: "Session check",
          status: "pending",
        },
      ]);
    }
    return jsonResponse({ message: "Route not found" }, false, 404);
  });

  renderRoute("/my-appointments", "user");

  expect(await screen.findByText(/Session check/)).toBeInTheDocument();
  fireEvent.click(
    screen.getByRole("button", {
      name: "Cancel appointment with Test Doctor",
    })
  );
  const dialog = await screen.findByRole("dialog", {
    name: "Cancel this appointment?",
  });
  fireEvent.click(
    within(dialog).getByRole("button", { name: "Yes, cancel appointment" })
  );

  expect(
    await screen.findByRole("heading", { name: "Welcome back" })
  ).toBeInTheDocument();
  expect(localStorage.getItem("token")).toBeNull();
});
