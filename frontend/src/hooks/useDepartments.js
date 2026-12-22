import { useCallback, useEffect, useState } from "react";
import { getDepartments } from "../services/departmentService";

export default function useDepartments() {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [requestVersion, setRequestVersion] = useState(0);

  const reload = useCallback(
    () => setRequestVersion((version) => version + 1),
    []
  );

  useEffect(() => {
    const controller = new AbortController();

    const loadDepartments = async () => {
      setLoading(true);
      setError("");
      try {
        const data = await getDepartments(controller.signal);
        setDepartments(Array.isArray(data) ? data : []);
      } catch (requestError) {
        if (requestError.name !== "AbortError") {
          setError(requestError.message);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    loadDepartments();
    return () => controller.abort();
  }, [requestVersion]);

  return { departments, loading, error, reload };
}
