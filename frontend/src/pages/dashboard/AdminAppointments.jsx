import { useCallback, useEffect, useState } from "react";
import { CalendarDays, Eye, Search } from "lucide-react";
import { toast } from "react-toastify";
import AppointmentStats from "../../components/dashboard/AppointmentStats";
import AppointmentStatus from "../../components/dashboard/AppointmentStatus";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import { EmptyState, ErrorState, InlineError, LoadingState } from "../../components/ui/Feedback";
import Modal from "../../components/ui/Modal";
import {
  getAdminAppointments,
  getAppointmentStats,
  updateAppointmentStatus,
} from "../../services/appointmentService";
import {
  getAppointmentStatusLabel,
  getAppointmentTransitionConfirmationLabel,
  getAppointmentTransitionLabel,
  getAllowedAppointmentTransitions,
  normalizeAppointmentStatus,
} from "../../utils/appointmentStatus";
import { formatAppointmentDate } from "../../utils/dates";

const PAGE_SIZE = 10;
const FILTERS = [
  ["all", "All"],
  ["pending", "Pending"],
  ["confirmed", "Confirmed"],
  ["completed", "Completed"],
  ["cancelled", "Cancelled"],
];
const EMPTY_STATS = { total: 0, pending: 0, confirmed: 0, completed: 0, cancelled: 0 };

export default function AdminAppointments() {
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [page, setPage] = useState(1);
  const [appointments, setAppointments] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: PAGE_SIZE, total: 0, totalPages: 0 });
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [listRequestVersion, setListRequestVersion] = useState(0);

  const [stats, setStats] = useState(EMPTY_STATS);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState("");
  const [statsRequestVersion, setStatsRequestVersion] = useState(0);

  const [selected, setSelected] = useState(null);
  const [pendingAction, setPendingAction] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const loadAppointments = async () => {
      setListLoading(true);
      setListError("");
      try {
        const data = await getAdminAppointments({
          page,
          limit: PAGE_SIZE,
          status: statusFilter === "all" ? undefined : statusFilter,
          date: dateFilter || undefined,
          search: search || undefined,
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        setAppointments(Array.isArray(data?.appointments) ? data.appointments : []);
        const meta = data?.pagination || {};
        setPagination({
          page: meta.page || page,
          limit: meta.limit || PAGE_SIZE,
          total: meta.total || 0,
          totalPages: meta.totalPages || 0,
        });
      } catch (requestError) {
        if (requestError.name !== "AbortError") setListError(requestError.message);
      } finally {
        if (!controller.signal.aborted) setListLoading(false);
      }
    };
    loadAppointments();
    return () => controller.abort();
  }, [statusFilter, dateFilter, search, page, listRequestVersion]);

  useEffect(() => {
    const controller = new AbortController();
    const loadStats = async () => {
      setStatsLoading(true);
      setStatsError("");
      try {
        const data = await getAppointmentStats(controller.signal);
        if (controller.signal.aborted) return;
        setStats({
          total: data?.total || 0,
          pending: data?.pending || 0,
          confirmed: data?.confirmed || 0,
          completed: data?.completed || 0,
          cancelled: data?.cancelled || 0,
        });
      } catch (requestError) {
        if (requestError.name !== "AbortError") setStatsError(requestError.message);
      } finally {
        if (!controller.signal.aborted) setStatsLoading(false);
      }
    };
    loadStats();
    return () => controller.abort();
  }, [statsRequestVersion]);

  const closeDetails = useCallback(() => {
    if (updating) return;
    setSelected(null);
    setPendingAction(null);
    setActionError("");
  }, [updating]);

  const openDetails = (appointment) => {
    setSelected(appointment);
    setPendingAction(null);
    setActionError("");
  };

  const changeFilter = (nextFilter) => {
    setStatusFilter(nextFilter);
    setPage(1);
  };

  const submitFilters = (event) => {
    event.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
  };

  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setDateFilter("");
    setStatusFilter("all");
    setPage(1);
  };

  const handleStatusUpdate = async () => {
    if (!selected || !pendingAction || updating) return;
    setUpdating(true);
    setActionError("");
    try {
      const data = await updateAppointmentStatus(selected._id, pendingAction);
      const updated = data?.appointment;
      const nextStatus = updated?.status || pendingAction;
      setSelected((current) =>
        current
          ? {
              ...current,
              ...(updated || {}),
              doctor: updated?.doctor || current.doctor,
              user: updated?.user || current.user,
              status: nextStatus,
            }
          : current
      );
      setPendingAction(null);
      setListRequestVersion((version) => version + 1);
      setStatsRequestVersion((version) => version + 1);
      toast.success("Appointment status updated successfully.");
    } catch (requestError) {
      if (requestError.status === 409) {
        setSelected(null);
        setPendingAction(null);
        setListRequestVersion((version) => version + 1);
        setStatsRequestVersion((version) => version + 1);
      }
      setActionError(requestError.message);
      toast.error(requestError.message);
    } finally {
      setUpdating(false);
    }
  };

  const selectedStatus = normalizeAppointmentStatus(selected?.status);
  const allowedTransitions = getAllowedAppointmentTransitions(selectedStatus);
  const hasActiveFilter =
    statusFilter !== "all" || Boolean(search) || Boolean(dateFilter);
  const showingStart =
    appointments.length === 0
      ? 0
      : (pagination.page - 1) * pagination.limit + 1;
  const showingEnd =
    appointments.length === 0
      ? 0
      : Math.min(
          pagination.total,
          (pagination.page - 1) * pagination.limit + appointments.length
        );

  return (
    <div>
      <div>
        <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-teal-600">Appointment operations</p>
        <h1 className="mt-2 text-3xl font-extrabold text-navy-800">Manage appointments</h1>
        <p className="mt-2 text-sm text-muted">Review patient requests, inspect appointment details, and update statuses through the supported lifecycle.</p>
      </div>

      <AppointmentStats
        stats={stats}
        loading={statsLoading}
        error={statsError}
        onRetry={() => setStatsRequestVersion((version) => version + 1)}
      />

      <form
        onSubmit={submitFilters}
        className="mt-7 flex flex-col gap-3 rounded-2xl border border-navy-100 bg-white p-4 sm:flex-row sm:items-end"
        aria-label="Filter appointments"
      >
        <div className="min-w-0 flex-1">
          <label htmlFor="admin-appointment-search" className="form-label">
            Search appointments
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              id="admin-appointment-search"
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              className="form-input pl-10"
              placeholder="Patient, doctor, or reason"
              maxLength={100}
            />
          </div>
        </div>
        <div className="sm:w-52">
          <label htmlFor="admin-appointment-date" className="form-label">
            Appointment date
          </label>
          <input
            id="admin-appointment-date"
            type="date"
            value={dateFilter}
            onChange={(event) => {
              setDateFilter(event.target.value);
              setPage(1);
            }}
            className="form-input"
          />
        </div>
        <div className="flex gap-2">
          <Button type="submit" variant="outline">Apply filters</Button>
          {(hasActiveFilter || searchInput) && (
            <Button variant="ghost" onClick={clearFilters}>Clear</Button>
          )}
        </div>
      </form>

      <div className="mt-5 flex gap-2 overflow-x-auto pb-1 scrollbar-none" aria-label="Filter appointments by status">
        {FILTERS.map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => changeFilter(value)}
            aria-pressed={statusFilter === value}
            className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-bold transition ${statusFilter === value ? "bg-navy-800 text-white" : "border border-navy-100 bg-white text-muted hover:text-navy-800"}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {listLoading ? (
          <LoadingState label="Loading appointments…" />
        ) : listError ? (
          <ErrorState
            message={listError}
            onRetry={() => setListRequestVersion((version) => version + 1)}
          />
        ) : appointments.length === 0 ? (
          hasActiveFilter ? (
            <EmptyState
              icon={CalendarDays}
              title="No matching appointments"
              description="No appointments match the current filters."
              action={
                <Button variant="outline" onClick={clearFilters}>
                  Show all appointments
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={CalendarDays}
              title="No appointments yet"
              description="Patient appointment requests will appear here once they are booked."
            />
          )
        ) : (
          <>
            <Card className="hidden overflow-hidden md:block">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[860px] border-collapse">
                  <caption className="sr-only">Appointment records</caption>
                  <thead className="border-b border-navy-100 bg-navy-50/60">
                    <tr>
                      <th scope="col" className="table-heading">Patient</th>
                      <th scope="col" className="table-heading">Doctor</th>
                      <th scope="col" className="table-heading">Date</th>
                      <th scope="col" className="table-heading">Status</th>
                      <th scope="col" className="table-heading"><span className="sr-only">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {appointments.map((appointment) => {
                      const patientName = appointment.user?.name || "Patient unavailable";
                      return (
                        <tr key={appointment._id} className="transition hover:bg-canvas/70">
                          <td className="table-cell">
                            <p className="font-bold text-navy-800">{patientName}</p>
                            {appointment.user?.email && <p className="mt-0.5 text-xs text-muted">{appointment.user.email}</p>}
                          </td>
                          <td className="table-cell">
                            <p className="font-semibold text-navy-800">{appointment.doctor ? `Dr. ${appointment.doctor.name}` : "Doctor unavailable"}</p>
                            <p className="mt-0.5 text-xs text-muted">{appointment.doctor?.specialty || "Specialty unavailable"}</p>
                          </td>
                          <td className="table-cell">{formatAppointmentDate(appointment.date)}</td>
                          <td className="table-cell">
                            <AppointmentStatus status={normalizeAppointmentStatus(appointment.status)} />
                          </td>
                          <td className="table-cell text-right">
                            <Button variant="outline" size="sm" onClick={() => openDetails(appointment)} aria-label={`View details for ${patientName}`}>
                              <Eye className="h-4 w-4" />View details
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>

            <div className="space-y-4 md:hidden">
              {appointments.map((appointment) => {
                const patientName = appointment.user?.name || "Patient unavailable";
                return (
                  <Card key={appointment._id} className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-extrabold text-navy-800">{patientName}</p>
                        {appointment.user?.email && <p className="mt-1 text-xs text-muted">{appointment.user.email}</p>}
                      </div>
                      <AppointmentStatus status={normalizeAppointmentStatus(appointment.status)} />
                    </div>
                    <div className="mt-4 space-y-1 text-sm text-muted">
                      <p className="font-semibold text-navy-800">{appointment.doctor ? `Dr. ${appointment.doctor.name}` : "Doctor unavailable"}</p>
                      <p>{appointment.doctor?.specialty || "Specialty unavailable"}</p>
                      <p>{formatAppointmentDate(appointment.date)}</p>
                    </div>
                    {appointment.reason && <p className="mt-3 line-clamp-2 border-t border-slate-100 pt-3 text-sm text-muted">{appointment.reason}</p>}
                    <Button variant="outline" size="sm" className="mt-4" onClick={() => openDetails(appointment)} aria-label={`View details for ${patientName}`}>
                      <Eye className="h-4 w-4" />View details
                    </Button>
                  </Card>
                );
              })}
            </div>

            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted">
                Showing {showingStart}–{showingEnd} of {pagination.total} appointments
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  disabled={listLoading || page <= 1}
                  aria-label="Previous page"
                >
                  Previous
                </Button>
                <span className="text-sm font-semibold text-navy-700">
                  Page {page} of {pagination.totalPages || 1}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((current) => current + 1)}
                  disabled={listLoading || pagination.totalPages === 0 || page >= pagination.totalPages}
                  aria-label="Next page"
                >
                  Next
                </Button>
              </div>
            </div>
          </>
        )}
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={closeDetails}
        title="Appointment details"
        footer={<Button variant="outline" onClick={closeDetails} disabled={updating}>Close</Button>}
      >
        {selected && (
          <div className="space-y-6">
            <dl className="space-y-4">
              <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
                <dt className="text-sm font-semibold text-muted">Patient</dt>
                <dd className="text-right text-sm font-bold text-navy-800">
                  {selected.user?.name || "Patient unavailable"}
                  {selected.user?.email && <span className="mt-1 block break-all text-xs font-medium text-muted">{selected.user.email}</span>}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
                <dt className="text-sm font-semibold text-muted">Doctor</dt>
                <dd className="text-right text-sm font-bold text-navy-800">
                  {selected.doctor ? `Dr. ${selected.doctor.name}` : "Doctor unavailable"}
                  {selected.doctor?.specialty && <span className="mt-1 block text-xs font-medium text-muted">{selected.doctor.specialty}</span>}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
                <dt className="text-sm font-semibold text-muted">Preferred date</dt>
                <dd className="text-right text-sm font-bold text-navy-800">{formatAppointmentDate(selected.date)}</dd>
              </div>
              <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
                <dt className="text-sm font-semibold text-muted">Status</dt>
                <dd><AppointmentStatus status={selectedStatus} /></dd>
              </div>
              <div>
                <dt className="text-sm font-semibold text-muted">Reason for visit</dt>
                <dd className="mt-3 whitespace-pre-wrap break-words rounded-xl bg-canvas p-4 text-sm leading-7 text-ink">{selected.reason || "No reason was provided."}</dd>
              </div>
            </dl>

            <div className="rounded-2xl border border-navy-100 p-4">
              <h3 className="font-extrabold text-navy-800">Update status</h3>
              {pendingAction ? (
                <div className="mt-3 space-y-4" role="alertdialog" aria-label="Confirm status change">
                  <p className="text-sm leading-6 text-muted">
                    Change this appointment status from <strong className="text-navy-800">{getAppointmentStatusLabel(selectedStatus)}</strong> to <strong className="text-navy-800">{getAppointmentStatusLabel(pendingAction)}</strong>?
                  </p>
                  {actionError && <InlineError message={actionError} />}
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setPendingAction(null);
                        setActionError("");
                      }}
                      disabled={updating}
                    >
                      Back
                    </Button>
                    <Button
                      variant={pendingAction === "cancelled" ? "danger" : "primary"}
                      size="sm"
                      loading={updating}
                      onClick={handleStatusUpdate}
                    >
                      {updating ? "Updating…" : getAppointmentTransitionConfirmationLabel(pendingAction)}
                    </Button>
                  </div>
                </div>
              ) : allowedTransitions.length === 0 ? (
                <p className="mt-2 text-sm leading-6 text-muted">
                  This appointment is {selectedStatus} and cannot be changed further.
                </p>
              ) : (
                <div className="mt-3 flex flex-wrap gap-2">
                  {allowedTransitions.map((nextStatus) => (
                    <Button
                      key={nextStatus}
                      variant={nextStatus === "cancelled" ? "danger" : "primary"}
                      size="sm"
                      onClick={() => {
                        setActionError("");
                        setPendingAction(nextStatus);
                      }}
                    >
                      {getAppointmentTransitionLabel(nextStatus)}
                    </Button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
