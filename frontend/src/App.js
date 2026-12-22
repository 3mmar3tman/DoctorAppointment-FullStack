import { Navigate, Route, Routes } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import About from "./components/About";
import Login from "./components/Login";
import ProtectedRoute from "./components/ProtectedRoute";
import PublicLayout from "./components/PublicLayout";
import Register from "./components/Register";
import ScrollToTop from "./components/ScrollToTop";
import AddAppointment from "./pages/AddAppointment";
import AddDepartment from "./pages/AddDepartment";
import AddDoctor from "./pages/AddDoctor";
import AllDepartments from "./pages/AllDepartments";
import AllDoctors from "./pages/AllDoctors";
import Contact from "./pages/Contact";
import DoctorDetails from "./pages/DoctorDetails";
import Home from "./pages/Home";
import MyAppointments from "./pages/MyAppointments";
import NotFound from "./pages/NotFound";
import AdminAppointments from "./pages/dashboard/AdminAppointments";
import AdminDashboard from "./pages/dashboard/AdminDashboard";
import AdminDepartments from "./pages/dashboard/AdminDepartments";
import AdminDoctors from "./pages/dashboard/AdminDoctors";
import AdminOverview from "./pages/dashboard/AdminOverview";
import PatientDashboard from "./pages/dashboard/PatientDashboard";
import PatientOverview from "./pages/dashboard/PatientOverview";
import PatientProfile from "./pages/dashboard/PatientProfile";

function App() {
  return (
    <>
      <ScrollToTop />
      <ToastContainer position="top-right" autoClose={4000} newestOnTop closeOnClick pauseOnFocusLoss draggable pauseOnHover />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/doctors" element={<AllDoctors />} />
          <Route path="/allDoctors" element={<Navigate to="/doctors" replace />} />
          <Route path="/doctor/:id" element={<DoctorDetails />} />
          <Route path="/departments" element={<AllDepartments />} />
          <Route path="/about" element={<About />} />
          <Route path="/About" element={<Navigate to="/about" replace />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/add-appointment" element={<AddAppointment />} />
            <Route path="/my-appointments" element={<div className="page-shell py-10"><MyAppointments /></div>} />
          </Route>
          <Route element={<ProtectedRoute roles={["admin"]} />}>
            <Route path="/add-doctor" element={<Navigate to="/admin/doctors/new" replace />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>

        <Route element={<ProtectedRoute roles={["user"]} />}>
          <Route path="/dashboard" element={<PatientDashboard />}>
            <Route index element={<PatientOverview />} />
            <Route path="appointments" element={<MyAppointments />} />
            <Route path="profile" element={<PatientProfile />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute roles={["admin"]} />}>
          <Route path="/admin" element={<AdminDashboard />}>
            <Route index element={<AdminOverview />} />
            <Route path="appointments" element={<AdminAppointments />} />
            <Route path="doctors" element={<AdminDoctors />} />
            <Route path="doctors/new" element={<AddDoctor />} />
            <Route path="departments" element={<AdminDepartments />} />
            <Route path="departments/new" element={<AddDepartment />} />
            <Route path="settings" element={<PatientProfile admin />} />
          </Route>
        </Route>
      </Routes>
    </>
  );
}

export default App;
