import { useState } from "react";
import { AlertCircle, ArrowRight, Check, ChevronDown, CircleGauge, Download, RotateCcw, Send, ShieldCheck, Sparkles, Upload } from "lucide-react";
import { getApiErrorMessage, predictBatch, predictRul } from "../services/api";
import { usePredictionHistory } from "../hooks/usePredictionHistory";
import { useToast } from "../components/common/Toast";
import StatusBadge from "../components/common/StatusBadge";

const defaultInput = () => ({
  cycle: "",
  op_setting_1: "",
  op_setting_2: "",
  op_setting_3: "",
  sensor_1: "", sensor_2: "", sensor_3: "", sensor_4: "", sensor_5: "", sensor_6: "", sensor_7: "",
  sensor_8: "", sensor_9: "", sensor_10: "", sensor_11: "", sensor_12: "", sensor_13: "", sensor_14: "",
  sensor_15: "", sensor_16: "", sensor_17: "", sensor_18: "", sensor_19: "", sensor_20: "", sensor_21: "",
});

const exampleInput = {
  cycle: 1, op_setting_1: -0.0007, op_setting_2: -0.0004, op_setting_3: 100.0,
  sensor_1: 518.67, sensor_2: 641.82, sensor_3: 1589.7, sensor_4: 1400.6,
  sensor_5: 14.62, sensor_6: 21.61, sensor_7: 554.36, sensor_8: 2388.06,
  sensor_9: 9046.19, sensor_10: 1.3, sensor_11: 47.47, sensor_12: 521.66,
  sensor_13: 2388.02, sensor_14: 8138.62, sensor_15: 8.4195, sensor_16: 0.03,
  sensor_17: 392.0, sensor_18: 2388.0, sensor_19: 100.0, sensor_20: 39.06, sensor_21: 23.419,
};

const opFields = [
  ["op_setting_1", "Operating setting 1", "Operating condition"],
  ["op_setting_2", "Operating setting 2", "Operating condition"],
  ["op_setting_3", "Operating setting 3", "Operating condition"],
];
const sensorDescriptions = [
  "Fan inlet temperature", "LPC outlet temperature", "HPC outlet temperature", "LPT outlet temperature", "Fan inlet pressure",
  "Bypass-duct pressure", "HPC outlet pressure", "Physical fan speed", "Core speed", "Engine pressure ratio",
  "HPC outlet static pressure", "Fuel flow ratio", "Corrected fan speed", "Corrected core speed", "Bypass ratio",
  "Burner fuel-air ratio", "Bleed enthalpy", "Required fan speed", "Required core speed", "HPT coolant bleed",
  "LPT coolant bleed",
];
const sensorFields = sensorDescriptions.map((description, index) => [`sensor_${index + 1}`, `Sensor ${index + 1}`, description]);

function Field({ name, label, hint, value, onChange, error, integer = false, positive = false }) {
  const id = `field-${name}`;
  return (
    <div className={`field-wrap ${error ? "field-invalid" : ""}`}>
      <label htmlFor={id}>{label}<span className="required-star">*</span></label>
      <div className="input-shell"><input id={id} name={name} type="number" step={integer ? "1" : "any"} min={integer || positive ? "0.0000001" : undefined} value={value} onChange={(event) => onChange(name, event.target.value)} placeholder={integer ? "e.g. 1" : "Enter value"} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : `${id}-hint`} required /><span className="input-hint">{integer ? "integer" : "value"}</span></div>
      <div className="field-note" id={`${id}-hint`}>{hint}</div>
      {error && <div className="field-error" id={`${id}-error`}>{error}</div>}
    </div>
  );
}

function validate(values) {
  const errors = {};
  for (const [name, value] of Object.entries(values)) {
    if (value === "" || value === null || value === undefined) {
      errors[name] = "This field is required.";
      continue;
    }
    const number = Number(value);
    if (!Number.isFinite(number)) errors[name] = "Enter a valid finite number.";
    else if (name === "cycle" && (!Number.isInteger(number) || number <= 0)) errors[name] = "Cycle must be a positive whole number.";
    else if (name.startsWith("sensor_") && number <= 0) errors[name] = "Sensor readings must be greater than zero.";
  }
  return errors;
}

function ResultPanel({ record, onDismiss }) {
  const value = Number(record.result.predicted_rul);
  const progress = Math.max(0, Math.min(100, (value / 125) * 100));
  const tone = record.result.health_status.toLowerCase();
  return (
    <section className={`result-panel result-${tone}`} aria-live="polite">
      <div className="result-topline"><div className="result-success"><span><Check size={14} /></span> PREDICTION COMPLETE</div><button className="result-dismiss" aria-label="Dismiss result" onClick={onDismiss}>×</button></div>
      <div className="result-main">
        <div className="result-copy"><div className="result-label">REMAINING USEFUL LIFE</div><div className="result-number">{value.toFixed(2)} <span>{record.result.unit || "cycles"}</span></div><StatusBadge status={record.result.health_status} /></div>
        <div className="rul-gauge" style={{ "--gauge-progress": `${progress}%` }}><div className="gauge-inner"><CircleGauge size={21} /><strong>{Math.round(progress)}<small>%</small></strong><span>of model range</span></div></div>
      </div>
      <div className="result-recommendation"><div className="recommendation-icon"><ShieldCheck size={18} /></div><div><strong>Maintenance recommendation</strong><p>{record.result.recommendation}</p></div></div>
      <div className="result-footer"><span>Model response received from your configured API.</span><a href="/history" className="result-history-link">View history <ArrowRight size={14} /></a></div>
    </section>
  );
}

export default function Prediction() {
  const [values, setValues] = useState(defaultInput);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);
  const [record, setRecord] = useState(null);
  const [batchLoading, setBatchLoading] = useState(false);
  const [batchResult, setBatchResult] = useState(null);
  const { savePrediction } = usePredictionHistory();
  const toast = useToast();

  const handleChange = (name, value) => {
    setValues((current) => ({ ...current, [name]: value }));
    if (formError.startsWith("Please correct")) setFormError("");
    setErrors((current) => {
      if (!current[name]) return current;
      const next = { ...current };
      delete next[name];
      return next;
    });
  };

  const reset = () => {
    setValues(defaultInput());
    setErrors({});
    setFormError("");
    setRecord(null);
  };

  function downloadTemplate() {
    const headers = ["cycle", "op_setting_1", "op_setting_2", "op_setting_3", ...Array.from({ length: 21 }, (_, index) => `sensor_${index + 1}`)];
    const blob = new Blob([`${headers.join(",")}\n${Object.keys(exampleInput).map((key) => exampleInput[key]).join(",")}\n`], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "factory-guardian-template.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  async function uploadBatch(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setBatchLoading(true);
    setBatchResult(null);
    try {
      const text = await file.text();
      const rows = text.trim().split(/\r?\n/).filter(Boolean);
      if (rows.length < 2) throw new Error("The CSV must contain a header row and at least one data row.");
      const headers = rows[0].split(",").map((header) => header.trim());
      const required = ["cycle", "op_setting_1", "op_setting_2", "op_setting_3", ...Array.from({ length: 21 }, (_, index) => `sensor_${index + 1}`)];
      const missing = required.filter((header) => !headers.includes(header));
      if (missing.length) throw new Error(`Missing CSV columns: ${missing.join(", ")}`);
      const items = rows.slice(1).map((row) => {
        const columns = row.split(",").map((value) => value.trim());
        const item = Object.fromEntries(headers.map((header, index) => [header, Number(columns[index])]));
        return item;
      });
      if (items.length > 500) throw new Error("CSV batch size cannot exceed 500 rows.");
      const response = await predictBatch(items);
      setBatchResult(response);
      toast(`${response.count} batch predictions completed and saved.`, "success");
    } catch (error) {
      const message = error.response ? getApiErrorMessage(error) : error.message;
      setFormError(message);
      toast(message, "error");
    } finally {
      setBatchLoading(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    const nextErrors = validate(values);
    setErrors(nextErrors);
    setFormError("");
    if (Object.keys(nextErrors).length) {
      setFormError(`Please correct ${Object.keys(nextErrors).length} highlighted field${Object.keys(nextErrors).length === 1 ? "" : "s"} before predicting.`);
      document.querySelector(".field-invalid input")?.focus();
      return;
    }
    const payload = Object.fromEntries(Object.entries(values).map(([name, value]) => [name, name === "cycle" ? Number.parseInt(value, 10) : Number(value)]));
    setLoading(true);
    setRecord(null);
    try {
      const response = await predictRul(payload);
      const saved = await savePrediction(response, payload);
      setRecord(saved);
      toast("RUL prediction completed and saved to server history.", "success");
    } catch (error) {
      const message = getApiErrorMessage(error);
      setFormError(message);
      toast(message, "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page-stack">
      <section className="welcome-row compact-welcome">
        <div><div className="section-kicker"><span className="kicker-line" /> MODEL INFERENCE <span className="model-chip"><Sparkles size={12} /> FD001</span></div><h2 className="page-heading">RUL prediction</h2><p className="page-subtitle">Submit one engine cycle of operating settings and sensor readings to estimate remaining useful life.</p></div>
        <div className="model-info"><span className="model-indicator" /><span>NASA C-MAPSS <b>·</b> FD001 model</span></div>
      </section>

      <div className="prediction-layout">
        <form className="prediction-form panel" onSubmit={submit} noValidate>
          <div className="form-top"><div><h3>Engine input parameters</h3><p>All 25 fields are required by the prediction API.</p></div><button type="button" className="text-link fill-example" onClick={() => { setValues(Object.fromEntries(Object.entries(exampleInput).map(([key, value]) => [key, String(value)]))); setErrors({}); setFormError(""); setRecord(null); }}><Sparkles size={14} /> Fill example</button></div>

          <div className="batch-tools">
            <div><strong>Batch prediction</strong><span>Upload a CSV with 25 model columns.</span></div>
            <button type="button" className="text-link" onClick={downloadTemplate}><Download size={14} /> Template</button>
            <label className="button button-secondary batch-upload">
              <Upload size={14} /> {batchLoading ? "Processing..." : "Upload CSV"}
              <input type="file" accept=".csv,text/csv" onChange={uploadBatch} disabled={batchLoading} />
            </label>
          </div>

          <section className="form-section">
            <div className="form-section-head"><span className="form-section-number">01</span><div><h4>Operating cycle</h4><p>Engine age at the time of this sensor reading.</p></div></div>
            <div className="form-grid one-field"><Field name="cycle" label="Current operating cycle" hint="Positive whole number" integer value={values.cycle} onChange={handleChange} error={errors.cycle} /></div>
          </section>

          <section className="form-section">
            <div className="form-section-head"><span className="form-section-number">02</span><div><h4>Operating conditions</h4><p>Three normalized operating settings for this cycle.</p></div></div>
            <div className="form-grid">{opFields.map(([name, label, hint]) => <Field key={name} name={name} label={label} hint={hint} value={values[name]} onChange={handleChange} error={errors[name]} />)}</div>
          </section>

          <section className="form-section sensor-section">
            <div className="form-section-head"><span className="form-section-number">03</span><div><h4>Sensor readings <span className="sensor-count">21 SENSORS</span></h4><p>Enter positive values for each engine sensor measurement.</p></div></div>
            <details className="sensor-guide"><summary><span><InfoIcon /> Sensor reference guide</span><ChevronDown size={15} /></summary><p>Sensor fields follow the original NASA C-MAPSS FD001 feature ordering. Values should use the units and scales expected by the trained model.</p></details>
            <div className="form-grid sensor-grid">{sensorFields.map(([name, label, hint]) => <Field key={name} name={name} label={label} hint={hint} positive value={values[name]} onChange={handleChange} error={errors[name]} />)}</div>
          </section>

          {formError && <div className="form-error-banner" role="alert"><AlertCircle size={17} /><span>{formError}</span></div>}
          <div className="form-actions"><div className="required-note"><span className="required-star">*</span> Required fields · negative operating settings are allowed</div><div className="form-action-buttons"><button type="button" className="button button-secondary" onClick={reset} disabled={loading}><RotateCcw size={15} /> Reset</button><button type="submit" className="button button-primary" disabled={loading}>{loading ? <><span className="spinner" /> Predicting…</> : <><Send size={15} /> Predict RUL</>}</button></div></div>
        </form>

        <aside className="prediction-aside">
          <div className="prediction-aside-intro"><div className="aside-icon"><CircleGauge size={19} /></div><div><strong>RUL estimate</strong><span>Model-powered assessment</span></div></div>
          {record ? <ResultPanel record={record} onDismiss={() => setRecord(null)} /> : (
            <div className="result-placeholder panel">
              <div className="placeholder-ring"><CircleGauge size={26} /></div><strong>Your result will appear here</strong><span>Complete all 25 inputs, then run a prediction against your configured backend.</span>
              <div className="placeholder-divider" />
              <div className="placeholder-item"><span className="placeholder-check"><Check size={12} /></span> Predicted remaining useful life</div>
              <div className="placeholder-item"><span className="placeholder-check"><Check size={12} /></span> Engine health classification</div>
              <div className="placeholder-item"><span className="placeholder-check"><Check size={12} /></span> Model recommendation</div>
            </div>
          )}
          {batchResult && (
            <div className="batch-result panel">
              <strong>{batchResult.count} batch predictions saved</strong>
              <div className="batch-result-list">
                {batchResult.predictions.slice(0, 5).map((prediction) => (
                  <span key={prediction.id}>
                    Row {prediction.row}: <b>{prediction.result.predicted_rul} cycles</b> · {prediction.result.health_status}
                  </span>
                ))}
              </div>
              {batchResult.count > 5 && <span>Showing 5 of {batchResult.count} results.</span>}
            </div>
          )}
          <div className="threshold-card panel"><div className="threshold-title"><ShieldCheck size={16} /><strong>Health thresholds</strong></div><div className="threshold-row"><StatusBadge status="Healthy" /><span>More than 75 cycles</span></div><div className="threshold-row"><StatusBadge status="Warning" /><span>31–75 cycles</span></div><div className="threshold-row"><StatusBadge status="Critical" /><span>0–30 cycles</span></div><small>Classification thresholds are defined by the backend model service.</small></div>
          <div className="prediction-disclaimer"><InfoIcon /><span>RUL is a model estimate. It is not a substitute for inspection or maintenance guidance.</span></div>
        </aside>
      </div>
    </div>
  );
}

function InfoIcon() {
  return <span className="info-icon"><AlertCircle size={14} /></span>;
}
