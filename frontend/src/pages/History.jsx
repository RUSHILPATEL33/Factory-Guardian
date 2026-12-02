import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Clock3, Database, Download, Eye, History as HistoryIcon, Trash2, X } from "lucide-react";
import StatusBadge from "../components/common/StatusBadge";
import { usePredictionHistory } from "../hooks/usePredictionHistory";
import { useToast } from "../components/common/Toast";
import { getPredictionsExportUrl } from "../services/api";

export default function History() {
  const { history, deletePrediction, clearHistory } = usePredictionHistory();
  const [selected, setSelected] = useState(null);
  const toast = useToast();

  async function remove(id) {
    await deletePrediction(id);
    if (selected?.id === id) setSelected(null);
    toast("Prediction removed from server history.", "success");
  }

  async function clearAll() {
    if (!window.confirm("Clear all server prediction history? This cannot be undone.")) return;
    await clearHistory();
    setSelected(null);
    toast("Local prediction history cleared.", "success");
  }

  return (
    <div className="page-stack">
      <section className="welcome-row compact-welcome">
        <div><div className="section-kicker"><span className="kicker-line" /> SERVER RECORDS</div><h2 className="page-heading">Prediction history</h2><p className="page-subtitle">Successful results persisted by the configured backend.</p></div>
        {history.length > 0 && <div className="history-actions"><a className="button button-secondary" href={getPredictionsExportUrl()} download><Download size={15} /> Export CSV</a><button className="button button-danger-ghost" onClick={clearAll}><Trash2 size={15} /> Clear history</button></div>}
      </section>

      <div className="history-storage-note"><Database size={16} /><span><strong>Stored by the backend</strong> · Successful predictions are persisted on the server and can be exported as CSV.</span><span className="local-storage-chip">{history.length} RECORD{history.length === 1 ? "" : "S"}</span></div>

      <section className="panel table-panel">
        <div className="panel-heading activity-heading"><div><h3>Saved predictions</h3><p>Most recent predictions appear first</p></div>{history.length > 0 && <span className="history-retention"><Clock3 size={13} /> Up to 100 records</span>}</div>
        {history.length ? (
          <div className="table-scroll"><table className="data-table history-table"><thead><tr><th>Date & time</th><th>Predicted RUL</th><th>Health status</th><th>Cycle</th><th>Actions</th></tr></thead><tbody>
            {history.map((item) => <tr key={item.id}>
              <td><div className="date-cell"><span className="date-cell-icon"><Clock3 size={15} /></span><span><strong>{new Date(item.createdAt).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })}</strong><small>{new Date(item.createdAt).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</small></span></div></td>
              <td><strong className="table-rul">{Number(item.result.predicted_rul).toFixed(2)} <small>cycles</small></strong></td>
              <td><StatusBadge status={item.result.health_status} /></td>
              <td><span className="cycle-value">Cycle {item.input.cycle}</span></td>
              <td><div className="row-actions"><button className="row-icon-action" onClick={() => setSelected(item)} aria-label="View prediction details" title="View details"><Eye size={16} /></button><button className="row-icon-action danger-action" onClick={() => remove(item.id)} aria-label="Delete prediction" title="Delete record"><Trash2 size={15} /></button></div></td>
            </tr>)}
          </tbody></table></div>
        ) : <div className="empty-state"><div className="empty-icon"><HistoryIcon size={23} /></div><h3>No prediction history</h3><p>When you receive a successful result from the backend, it will be saved in server history.</p><Link className="button button-primary" to="/prediction">Run your first prediction <ArrowRight size={15} /></Link></div>}
      </section>

      {selected && <div className="modal-backdrop" role="presentation" onClick={(event) => event.target === event.currentTarget && setSelected(null)}><section className="detail-modal history-detail-modal" role="dialog" aria-modal="true" aria-labelledby="history-detail-title">
        <div className="modal-heading"><div><div className="section-kicker"><span className="kicker-line" /> LOCAL PREDICTION</div><h2 id="history-detail-title">Prediction details</h2></div><button className="icon-button" aria-label="Close details" onClick={() => setSelected(null)}><X size={19} /></button></div>
        <div className="detail-result-strip"><div><span>Predicted RUL</span><strong>{Number(selected.result.predicted_rul).toFixed(2)} <small>{selected.result.unit || "cycles"}</small></strong></div><StatusBadge status={selected.result.health_status} /></div>
        <p className="detail-recommendation">{selected.result.recommendation}</p>
        <div className="detail-meta"><span>Cycle <strong>{selected.input.cycle}</strong></span><span>Saved <strong>{new Date(selected.createdAt).toLocaleString()}</strong></span></div>
        <h3 className="sensor-list-title">Prediction input</h3>
        <div className="input-detail-grid"><div><strong>Operating settings</strong>{[1, 2, 3].map((index) => <span key={index}>Setting {index}<b>{selected.input[`op_setting_${index}`]}</b></span>)}</div><div><strong>Sensor readings</strong>{Array.from({ length: 21 }, (_, index) => index + 1).map((index) => <span key={index}>Sensor {index}<b>{selected.input[`sensor_${index}`]}</b></span>)}</div></div>
        <div className="history-modal-actions"><button className="button button-danger-ghost" onClick={() => remove(selected.id)}><Trash2 size={15} /> Delete record</button><button className="button button-secondary" onClick={() => setSelected(null)}>Close</button></div>
      </section></div>}
    </div>
  );
}
