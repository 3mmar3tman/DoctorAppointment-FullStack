import { apiRequest } from "./apiClient";

export const getDepartments = (signal) =>
  apiRequest("/department/allDepartment", { signal });

export const getDepartmentCount = (signal) =>
  apiRequest("/department/count", { signal });

export const createDepartment = (name) =>
  apiRequest("/department/addDepartment", {
    method: "POST",
    body: { name },
    authenticated: true,
  });
