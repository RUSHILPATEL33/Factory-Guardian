import axios from "axios";

export const DEFAULT_API_URL =
  "https://factory-guardian-yhb7-rho.vercel.app";
export const API_URL_KEY = "factory-guardian-api-url";
export const API_CONFIG_EVENT = "factory-guardian-api-config-changed";

export function getApiBaseUrl() {
  return (localStorage.getItem(API_URL_KEY) || DEFAULT_API_URL).replace(/\/+$/, "");
}

const client = axios.create({ timeout: 12000 });

function getRequestUrl(path, baseUrl = getApiBaseUrl()) {
  const configuredUrl = baseUrl.replace(/\/+$/, "");
  const requestBase = import.meta.env.DEV && configuredUrl === DEFAULT_API_URL ? "/__api" : configuredUrl;
  return `${requestBase}${path}`;
}

export async function checkApiHealth(baseUrl) {
  const response = await client.get(getRequestUrl("/health", baseUrl));
  return response.data;
}

export async function predictRul(payload) {
  const response = await client.post(getRequestUrl("/predict"), payload);
  const result = response.data;
  if (
    result?.status !== "success" ||
    !Number.isFinite(Number(result.predicted_rul)) ||
    typeof result.health_status !== "string" ||
    typeof result.recommendation !== "string"
  ) {
    throw new Error("The prediction service returned an unexpected response.");
  }
  return result;
}

export async function predictBatch(items) {
  const response = await client.post(getRequestUrl("/predictions/batch"), { items });
  if (response.data?.status !== "success" || !Array.isArray(response.data.predictions)) {
    throw new Error("The prediction service returned an unexpected batch response.");
  }
  return response.data;
}

export async function getPredictions(limit = 100) {
  const response = await client.get(getRequestUrl(`/predictions?limit=${limit}`));
  return Array.isArray(response.data?.predictions) ? response.data.predictions : [];
}

export async function deletePrediction(id) {
  await client.delete(getRequestUrl(`/predictions/${id}`));
}

export async function clearPredictions() {
  await client.delete(getRequestUrl("/predictions"));
}

export function getPredictionsExportUrl() {
  return `${getRequestUrl("/predictions/export")}`;
}

export function getApiErrorMessage(error) {
  if (error.code === "ECONNABORTED") {
    return "The request timed out. Check that the backend is running and try again.";
  }
  if (error.response) {
    const detail = error.response.data?.detail;
    if (Array.isArray(detail)) {
      return detail.map((item) => `${item.loc?.at(-1) || "Input"}: ${item.msg}`).join(" · ");
    }
    return error.response.data?.message || error.response.data?.detail || `Backend returned status ${error.response.status}.`;
  }
  if (error.request) {
    return "Could not reach the backend. Check the API URL and confirm the FastAPI server is running.";
  }
  return error.message || "An unexpected error occurred.";
}
