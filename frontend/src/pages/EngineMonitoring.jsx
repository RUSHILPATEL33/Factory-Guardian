import { useState } from "react";
import { Link } from "react-router-dom";
import { Activity, ArrowRight, CircleGauge, Cpu, Radio, X } from "lucide-react";
import StatusBadge from "../components/common/StatusBadge";
import { usePredictionHistory } from "../hooks/usePredictionHistory";

const sensorGroups = [
  { title: "Fan & temperature", sensors: [1, 2, 3, 4, 5, 6, 7] },
  { title: "Pressure & flow", sensors: [8, 9, 10, 11, 12, 13, 14] },
  { title: "Core & exhaust", sensors: [15, 16, 17, 18, 19, 20, 21] },
];

export default function EngineMonitoring() {
  const { history } = usePredictionHistory();
  const [selected, setSelected] = useState(null);

  return (
    <div className="page-stack">
      <section className="welcome-row compact-welcome">
        <div><div className="section-kicker"><span className="kicker-line" /> ENGINE STATUS</div><h2 className="page-heading">Engine monitoring</h2><p className="page-subtitle">Review your saved individual engine assessments. Live fleet telemetry is not available from the current API.</p></div>
        <Link to="/prediction" className="button button-primary"><CircleGauge size={17} /> Run assessment</Link>
      </section>

      <div className="scope-card">
        <div className="scope-icon"><Radio size={18} /></div>
        <div className="scope-copy"><strong>Individual predictions, not live monitoring</strong><span>The FastAPI service exposes a single-engine prediction endpoint; it does not stream sensor data or provide a fleet inventory. Records below are successful assessments saved locally in this browser.</span></div>
        <span className="scope-pill"><span /> API SCOPE</span>
      </div>

      <section className="panel table-panel">
        <div className="panel-heading activity-heading"><div><h3>Saved engine assessments</h3><p>{history.length} local result{history.length === 1 ? "" : "s"} · not a server-side fleet list</p></div><span className="local-storage-chip"><Cpu size={13} /> BROWSER STORAGE</span></div>
        {history.length ? (
          <div className="table-scroll"><table className="data-table"><thead><tr><th>Assessment</th><th>Predicted RUL</th><th>Health status</th><th>Operating cycle</th><th>Assessment time</th><th /></tr></thead><tbody>
            {history.map((item, index) => <tr key={item.id}>
              <td><div className="table-primary"><span className="table-icon"><Activity size={15} /></span><span><strong>Assessment {String(history.length - index).padStart(3, "0")}</strong><small>Local prediction result</small></span></div></td>
              <td><strong className="table-rul">{Number(item.result.predicted_rul).toFixed(2)} <small>cycles</small></strong></td>
              <td><StatusBadge status={item.result.health_status} /></td>
              <td><span className="cycle-value">Cycle {item.input.cycle}</span></td>
              <td><span className="date-value">{new Date(item.createdAt).toLocaleString()}</span></td>
              <td><button className="table-action" onClick={() => setSelected(item)}>Details <ArrowRight size={13} /></button></td>
            </tr>)}
          </tbody></table></div>
        ) : <div className="empty-state"><div className="empty-icon"><Activity size={23} /></div><h3>No saved assessments</h3><p>Run a prediction to see its input cycle, RUL estimate, and sensor readings here. This page does not display live engine data.</p><Link className="button button-primary" to="/prediction">Create first prediction <ArrowRight size={15} /></Link></div>}
      </section>

      {selected && (
        <div className="modal-backdrop" role="presentation" onClick={(event) => event.target === event.currentTarget && setSelected(null)}>
          <section className="detail-modal" role="dialog" aria-modal="true" aria-labelledby="detail-title">
            <div className="modal-heading"><div><div className="section-kicker"><span className="kicker-line" /> SAVED ASSESSMENT</div><h2 id="detail-title">Assessment detail</h2></div><button className="icon-button" aria-label="Close details" onClick={() => setSelected(null)}><X size={19} /></button></div>
            <div className="detail-result-strip"><div><span>Predicted RUL</span><strong>{Number(selected.result.predicted_rul).toFixed(2)} <small>cycles</small></strong></div><StatusBadge status={selected.result.health_status} /></div>
            <p className="detail-recommendation">{selected.result.recommendation}</p>
            <div className="detail-meta"><span>Cycle <strong>{selected.input.cycle}</strong></span><span>Saved <strong>{new Date(selected.createdAt).toLocaleString()}</strong></span></div>
            <h3 className="sensor-list-title">Input sensor readings</h3>
            <div className="sensor-detail-groups">{sensorGroups.map((group) => <div className="sensor-detail-group" key={group.title}><strong>{group.title}</strong><div>{group.sensors.map((number) => <span key={number}>S{number}<b>{Number(selected.input[`sensor_${number}`]).toLocaleString(undefined, { maximumFractionDigits: 4 })}</b></span>)}</div></div>)}</div>
          </section>
        </div>
      )}
    </div>
  );
}
