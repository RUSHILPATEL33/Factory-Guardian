import { useState } from "react";
import { Activity, AlertCircle, Check, CheckCircle2, ExternalLink, PlugZap, RotateCcw, Save, Settings as SettingsIcon, Sun } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { API_CONFIG_EVENT, API_URL_KEY, checkApiHealth, DEFAULT_API_URL, getApiBaseUrl, getApiErrorMessage } from "../services/api";
import { useToast } from "../components/common/Toast";

export default function Settings() {
  const { theme, setTheme } = useTheme();
  const [apiUrl, setApiUrl] = useState(getApiBaseUrl);
  const [savedUrl, setSavedUrl] = useState(getApiBaseUrl);
  const [urlError, setUrlError] = useState("");
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const toast = useToast();
  const dirty = apiUrl.trim().replace(/\/+$/, "") !== savedUrl;

  function validateUrl(value) {
    try {
      const parsed = new URL(value.trim());
      if (!["http:", "https:"].includes(parsed.protocol)) return "Use an HTTP or HTTPS URL.";
      return "";
    } catch {
      return "Enter a valid backend URL, such as http://127.0.0.1:8000.";
    }
  }

  function saveUrl(event) {
    event.preventDefault();
    const error = validateUrl(apiUrl);
    setUrlError(error);
    if (error) return;
    setSaving(true);
    try {
      const normalized = apiUrl.trim().replace(/\/+$/, "");
      localStorage.setItem(API_URL_KEY, normalized);
      setSavedUrl(normalized);
      setApiUrl(normalized);
      setTestResult(null);
      window.dispatchEvent(new Event(API_CONFIG_EVENT));
      toast("Backend API URL saved.", "success");
    } catch (error) {
      toast(`Could not save settings: ${error.message}`, "error");
    } finally {
      setSaving(false);
    }
  }

  async function testConnection() {
    const error = validateUrl(apiUrl);
    setUrlError(error);
    if (error) return;
    setTesting(true);
    setTestResult(null);
    try {
      const data = await checkApiHealth(apiUrl.trim().replace(/\/+$/, ""));
      setTestResult({ ok: true, message: `Connected · ${data.status || "health check passed"}${data.model_loaded ? " · model loaded" : ""}` });
      toast("Backend connection successful.", "success");
    } catch (error) {
      const message = getApiErrorMessage(error);
      setTestResult({ ok: false, message });
      toast(message, "error");
    } finally {
      setTesting(false);
    }
  }

  function resetUrl() {
    setApiUrl(DEFAULT_API_URL);
    setUrlError("");
    setTestResult(null);
  }

  return (
    <div className="page-stack settings-page">
      <section className="welcome-row compact-welcome"><div><div className="section-kicker"><span className="kicker-line" /> PREFERENCES</div><h2 className="page-heading">Settings</h2><p className="page-subtitle">Configure your workspace appearance and backend connection.</p></div></section>

      <section className="settings-section panel">
        <div className="settings-heading"><div className="settings-section-icon"><Sun size={18} /></div><div><h3>Appearance</h3><p>Choose your dashboard color theme. Your preference is stored on this device.</p></div></div>
        <div className="theme-choices">
          <button className={`theme-choice ${theme === "light" ? "theme-choice-selected" : ""}`} onClick={() => setTheme("light")} aria-pressed={theme === "light"}>
            <span className="theme-preview light-preview"><i /><i /><i /><b /></span><span><strong>Light</strong><small>Bright and clean</small></span><span className="theme-radio">{theme === "light" && <Check size={11} />}</span>
          </button>
          <button className={`theme-choice ${theme === "dark" ? "theme-choice-selected" : ""}`} onClick={() => setTheme("dark")} aria-pressed={theme === "dark"}>
            <span className="theme-preview dark-preview"><i /><i /><i /><b /></span><span><strong>Dark</strong><small>Easy on the eyes</small></span><span className="theme-radio">{theme === "dark" && <Check size={11} />}</span>
          </button>
        </div>
      </section>

      <section className="settings-section panel">
        <div className="settings-heading"><div className="settings-section-icon api-settings-icon"><PlugZap size={18} /></div><div><h3>Backend connection</h3><p>Predictions and health checks are sent to this FastAPI service.</p></div></div>
        <form className="api-settings-form" onSubmit={saveUrl}>
          <label htmlFor="backend-url">Backend API base URL</label>
          <div className={`url-input-row ${urlError ? "field-invalid" : ""}`}><input id="backend-url" type="url" value={apiUrl} onChange={(event) => { setApiUrl(event.target.value); setUrlError(""); setTestResult(null); }} placeholder={DEFAULT_API_URL} aria-invalid={Boolean(urlError)} aria-describedby={urlError ? "url-error" : "url-help"} /><button type="button" className="button button-secondary test-button" onClick={testConnection} disabled={testing || saving}>{testing ? <><span className="spinner" /> Testing…</> : <><Activity size={15} /> Test connection</>}</button></div>
          {urlError ? <div id="url-error" className="field-error"><AlertCircle size={13} />{urlError}</div> : <div id="url-help" className="field-note">Default: {DEFAULT_API_URL} · Include the protocol and port, but no endpoint path.</div>}
          {testResult && <div className={`connection-test-result ${testResult.ok ? "test-ok" : "test-failed"}`}>{testResult.ok ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}<span>{testResult.message}</span></div>}
          <div className="api-url-actions"><button type="button" className="text-link reset-url" onClick={resetUrl}><RotateCcw size={13} /> Reset to default</button><button type="submit" className="button button-primary" disabled={saving || !dirty}>{saving ? <><span className="spinner" /> Saving…</> : <><Save size={15} /> Save URL</>}</button></div>
        </form>
        <div className="api-contract-note"><span className="api-contract-status"><CheckCircle2 size={15} /></span><div><strong>Expected API endpoints</strong><span><code>GET /health</code> for connectivity · <code>POST /predict</code> for individual engine inference</span></div></div>
      </section>

      <section className="settings-section panel about-panel">
        <div className="settings-heading"><div className="settings-section-icon about-settings-icon"><SettingsIcon size={18} /></div><div><h3>About Factory Guardian</h3><p>Predictive maintenance intelligence for turbofan engines.</p></div></div>
        <div className="about-grid"><div><span>APPLICATION</span><strong>Factory Guardian</strong></div><div><span>VERSION</span><strong>1.0.0</strong></div><div><span>MODEL DATASET</span><strong>NASA C-MAPSS · FD001</strong></div><div><span>MODEL OUTPUT</span><strong>Remaining useful life · cycles</strong></div></div>
        <div className="about-footer"><span><span className="about-brand-mark">FG</span> Detect. Predict. Prevent.</span><span><ExternalLink size={13} /> Backend is separately managed</span></div>
      </section>
      <div className="settings-disclaimer"><AlertCircle size={14} /> API URL, theme, and prediction history are stored locally in this browser. Avoid sharing devices if these records are sensitive.</div>
    </div>
  );
}
