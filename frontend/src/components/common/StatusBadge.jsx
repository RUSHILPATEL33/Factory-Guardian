import { AlertTriangle, Check, CircleAlert } from "lucide-react";

export default function StatusBadge({ status }) {
  const normalized = (status || "unknown").toLowerCase();
  const Icon = normalized === "healthy" ? Check : normalized === "warning" ? AlertTriangle : CircleAlert;
  return <span className={`status-badge status-${normalized}`}><Icon size={13} />{status || "Unknown"}</span>;
}
