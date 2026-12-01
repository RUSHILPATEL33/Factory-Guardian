import { useMemo } from "react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { Activity, Database, Info } from "lucide-react";
import { usePredictionHistory } from "../hooks/usePredictionHistory";

const demoBins = [
  { range: "0–30", count: 12 }, { range: "31–60", count: 21 },
  { range: "61–90", count: 35 }, { range: "91–125", count: 60 },
];
const demoTrends = [
  { day: "Mon", rul: 94 }, { day: "Tue", rul: 87 }, { day: "Wed", rul: 103 },
  { day: "Thu", rul: 78 }, { day: "Fri", rul: 91 }, { day: "Sat", rul: 84 }, { day: "Sun", rul: 98 },
];
const demoSensors = [518.67, 641.82, 1589.7, 1400.6, 14.62, 21.61, 554.36, 2388.06, 9046.19, 1.3, 47.47, 521.66, 2388.02, 8138.62, 8.4195, 0.03, 392, 2388, 100, 39.06, 23.419].map((value, i) => ({ sensor: `S${i + 1}`, value }));
const statusColors = { Healthy: "var(--success)", Warning: "var(--warning)", Critical: "var(--danger)" };

function TooltipBox({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return <div className="chart-tooltip"><strong>{label || payload[0].name}</strong><span>{payload[0].value}</span></div>;
}

function ChartCard({ title, subtitle, label, children }) {
  return <article className="panel chart-panel analytics-chart"><div className="panel-heading"><div><h3>{title}</h3><p>{subtitle}</p></div><span className={`chart-label ${label === "LOCAL HISTORY" ? "label-local" : "label-demo"}`}>{label}</span></div>{children}</article>;
}

export default function Analytics() {
  const { history } = usePredictionHistory();
  const hasData = history.length > 0;
  const distributions = useMemo(() => {
    const bins = [{ range: "0–30", min: 0, max: 30 }, { range: "31–60", min: 31, max: 60 }, { range: "61–90", min: 61, max: 90 }, { range: "91–125", min: 91, max: 125 }];
    return bins.map((bin) => ({ range: bin.range, count: history.filter((record) => {
      const rul = Number(record.result.predicted_rul);
      return rul >= bin.min && rul <= bin.max;
    }).length }));
  }, [history]);
  const health = useMemo(() => ["Healthy", "Warning", "Critical"].map((name) => ({
    name,
    value: history.filter((record) => record.result.health_status === name).length,
    color: statusColors[name],
  })), [history]);
  const trend = [...history].slice(0, 12).reverse().map((record) => ({
    day: new Date(record.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
    rul: Number(record.result.predicted_rul),
  }));
  const latest = history[0];
  const sensorValues = latest ? Array.from({ length: 21 }, (_, index) => ({ sensor: `S${index + 1}`, value: Number(latest.input[`sensor_${index + 1}`]) })) : demoSensors;

  return (
    <div className="page-stack">
      <section className="welcome-row compact-welcome">
        <div><div className="section-kicker"><span className="kicker-line" /> MODEL INSIGHTS</div><h2 className="page-heading">Analytics</h2><p className="page-subtitle">Explore prediction patterns and sensor profiles from assessments stored in this browser.</p></div>
        <div className="analytics-total"><span>{history.length}</span><small>local predictions</small></div>
      </section>

      <div className={`analytics-scope ${hasData ? "analytics-local" : ""}`}>
        {hasData ? <Database size={16} /> : <Info size={16} />}
        <span>{hasData ? "Charts use successful predictions saved in this browser. The backend does not provide historical analytics." : "No local predictions yet. Charts show illustrative sample data only; the backend does not provide historical analytics."}</span>
        <span className="analytics-scope-tag">{hasData ? "LOCAL DATA" : "DEMO DATA"}</span>
      </div>

      <section className="chart-grid analytics-grid">
        <ChartCard title="RUL distribution" subtitle={hasData ? "Predictions grouped by remaining useful life" : "Example prediction distribution"} label={hasData ? "LOCAL HISTORY" : "SAMPLE DATA"}>
          <div className="chart-area analytics-bar">
            <ResponsiveContainer width="100%" height="100%"><BarChart data={hasData ? distributions : demoBins} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}><CartesianGrid stroke="var(--chart-grid)" vertical={false} /><XAxis dataKey="range" tickLine={false} axisLine={false} tick={{ fill: "var(--text-muted)", fontSize: 11 }} /><YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: "var(--text-muted)", fontSize: 11 }} /><Tooltip content={<TooltipBox />} /><Bar dataKey="count" name="Predictions" fill="var(--primary)" radius={[5, 5, 0, 0]} maxBarSize={38} /></BarChart></ResponsiveContainer>
          </div>
          <div className="chart-legend-row"><span><i className="legend-dot blue-dot" />Saved prediction count</span></div>
        </ChartCard>

        <ChartCard title="Health classification" subtitle={hasData ? "Model classifications across saved predictions" : "Illustrative classification breakdown"} label={hasData ? "LOCAL HISTORY" : "SAMPLE DATA"}>
          <div className="analytics-health">
            <div className="analytics-donut"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={hasData ? health : [{ name: "Healthy", value: 92, color: statusColors.Healthy }, { name: "Warning", value: 24, color: statusColors.Warning }, { name: "Critical", value: 12, color: statusColors.Critical }]} dataKey="value" nameKey="name" innerRadius="68%" outerRadius="91%" paddingAngle={4} stroke="none">{(hasData ? health : [{ name: "Healthy", value: 92, color: statusColors.Healthy }, { name: "Warning", value: 24, color: statusColors.Warning }, { name: "Critical", value: 12, color: statusColors.Critical }]).map((entry) => <Cell key={entry.name} fill={entry.color} />)}</Pie><Tooltip content={<TooltipBox />} /></PieChart></ResponsiveContainer><div className="donut-center"><strong>{hasData ? history.length : 128}</strong><span>{hasData ? "records" : "sample"}</span></div></div>
            <div className="health-legend">{(hasData ? health : [{ name: "Healthy", value: 92, color: statusColors.Healthy }, { name: "Warning", value: 24, color: statusColors.Warning }, { name: "Critical", value: 12, color: statusColors.Critical }]).map((item) => <div key={item.name}><span><i className="legend-dot" style={{ backgroundColor: item.color }} />{item.name}</span><strong>{item.value}</strong></div>)}</div>
          </div>
        </ChartCard>

        <ChartCard title="Prediction trend" subtitle={hasData ? "Recent locally stored RUL estimates" : "Example weekly estimates"} label={hasData ? "LOCAL HISTORY" : "SAMPLE DATA"}>
          <div className="chart-area analytics-trend"><ResponsiveContainer width="100%" height="100%"><AreaChart data={hasData ? trend : demoTrends} margin={{ top: 12, right: 8, left: -18, bottom: 0 }}><defs><linearGradient id="analyticsRul" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--primary)" stopOpacity={0.28} /><stop offset="100%" stopColor="var(--primary)" stopOpacity={0} /></linearGradient></defs><CartesianGrid stroke="var(--chart-grid)" vertical={false} /><XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fill: "var(--text-muted)", fontSize: 11 }} /><YAxis tickLine={false} axisLine={false} tick={{ fill: "var(--text-muted)", fontSize: 11 }} /><Tooltip content={<TooltipBox />} /><Area type="monotone" dataKey="rul" name="Predicted RUL" stroke="var(--primary)" fill="url(#analyticsRul)" strokeWidth={2.5} activeDot={{ r: 4 }} /></AreaChart></ResponsiveContainer></div>
          <div className="chart-legend-row"><span><i className="legend-dot blue-dot" />RUL (cycles)</span></div>
        </ChartCard>

        <ChartCard title="Latest sensor profile" subtitle={latest ? "Sensor values from your latest saved prediction input" : "Example readings from a sample engine input"} label={latest ? "LOCAL INPUT" : "SAMPLE INPUT"}>
          <div className="chart-area sensor-profile-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={sensorValues} margin={{ top: 10, right: 6, left: -21, bottom: 0 }}><CartesianGrid stroke="var(--chart-grid)" vertical={false} /><XAxis dataKey="sensor" interval={2} tickLine={false} axisLine={false} tick={{ fill: "var(--text-muted)", fontSize: 9 }} /><YAxis tickLine={false} axisLine={false} tick={{ fill: "var(--text-muted)", fontSize: 9 }} /><Tooltip content={<TooltipBox />} /><Bar dataKey="value" name="Reading" fill="var(--teal)" radius={[3, 3, 0, 0]} maxBarSize={14} /></BarChart></ResponsiveContainer></div>
          <div className="chart-legend-row"><span><i className="legend-dot teal-dot" />Sensor value (native scale)</span><span className="chart-footnote">Scales vary by sensor</span></div>
        </ChartCard>
      </section>
      <div className="analytics-footnote"><Activity size={14} /> No analytics are fetched from the server. Locally stored records remain on this device only.</div>
    </div>
  );
}
