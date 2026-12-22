import { useCallback, useEffect, useState } from "react";
import { getAppointments } from "../services/appointmentService";

export default function useAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [requestVersion, setRequestVersion] = useState(0);

  const reload = useCallback(
    () => setRequestVersion((version) => version + 1),
    []
  );

  useEffect(() => {
    const controller = new AbortController();

    const loadAppointments = async () => {
      setLoading(true);
      setError("");
      try {
        const data = await getAppointments(controller.signal);
        setAppointments(Array.isArray(data) ? data : []);
      } catch (requestError) {
        if (requestError.name !== "AbortError") {
          setError(requestError.message);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    loadAppointments();
    return () => controller.abort();
  }, [requestVersion]);

  const removeAppointment = useCallback((id) => {
    setAppointments((current) =>
      current.filter((appointment) => appointment._id !== id)
    );
  }, []);

  return { appointments, loading, error, reload, removeAppointment };
}
