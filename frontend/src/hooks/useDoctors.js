import { useCallback, useEffect, useState } from "react";
import { getDoctors } from "../services/doctorService";

export default function useDoctors() {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [requestVersion, setRequestVersion] = useState(0);

  const reload = useCallback(
    () => setRequestVersion((version) => version + 1),
    []
  );

  useEffect(() => {
    const controller = new AbortController();

    const loadDoctors = async () => {
      setLoading(true);
      setError("");
      try {
        const data = await getDoctors(controller.signal);
        setDoctors(Array.isArray(data) ? data : []);
      } catch (requestError) {
        if (requestError.name !== "AbortError") {
          setError(requestError.message);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    loadDoctors();
    return () => controller.abort();
  }, [requestVersion]);

  return { doctors, loading, error, reload };
}
