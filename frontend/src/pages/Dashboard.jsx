import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight, ArrowUpRight, Activity, AlertTriangle, CircleGauge, Clock3,
  Cpu, Plus, ShieldCheck, Sparkles,
} from "lucide-react";
import {
  Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from "recharts";
import StatusBadge from "../components/common/StatusBadge";
import { usePredictionHistory } from "../hooks/usePredictionHistory";

const demoHealth = [
  { name: "Healthy", value: 92, color: "var(--success)" },
  { name: "Warning", value: 24, color: "var(--warning)" },
  { name: "Critical", value: 12, color: "var(--danger)" },
];
const demoTrend = [
  { day: "Mon", rul: 94 }, { day: "Tue", rul: 87 }, { day: "Wed", rul: 103 },
  { day: "Thu", rul: 78 }, { day: "Fri", rul: 91 }, { day: "Sat", rul: 84 }, { day: "Sun", rul: 98 },
];

const fmt = (date) => new Date(date).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

function MetricCard({ label, value, note, icon: Icon, tone = "blue", arrow }) {
  return (
    <article className="metric-card">
      <div className={`metric-icon metric-${tone}`}><Icon size={18} /></div>
      <div className="metric-topline"><span>{label}</span>{arrow && <span className="metric-trend"><ArrowUpRight size={13} />{arrow}</span>}</div>
      <div className="metric-value">{value}</div>
      <div className="metric-note">{note}</div>
    </article>
  );
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return <div className="chart-tooltip"><strong>{label || payload[0].name}</strong><span>{payload[0].value}{payload[0].unit || ""}</span></div>;
}

export default function Dashboard() {
  const { history } = usePredictionHistory();
  const recent = history.slice(0, 4);
  const avgRul = useMemo(() => history.length ? (history.reduce((sum, row) => sum + Number(row.result.predicted_rul), 0) / history.length).toFixed(1) : null, [history]);
  const healthCounts = useMemo(() => [
    { name: "Healthy", value: history.filter((row) => row.result.health_status === "Healthy").length, color: "var(--success)" },
    { name: "Warning", value: history.filter((row) => row.result.health_status === "Warning").length, color: "var(--warning)" },
    { name: "Critical", value: history.filter((row) => row.result.health_status === "Critical").length, color: "var(--danger)" },
  ], [history]);
  const hasLocalHealth = healthCounts.some((item) => item.value > 0);
  const localTrend = [...history].slice(0, 7).reverse().map((row, i) => ({
    day: new Date(row.createdAt).toLocaleDateString(undefined, { weekday: "short" }),
    rul: Number(row.result.predicted_rul),
    index: i,
  }));
  const trendData = history.length ? localTrend : demoTrend;
  const healthData = hasLocalHealth ? healthCounts : demoHealth;
  const demo = !hasLocalHealth;

  return (
    <div className="page-stack">
      <section className="welcome-row">
        <div>
          <div className="section-kicker"><span className="kicker-line" /> {new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "2-digit", year: "numeric" }).toUpperCase()}</div>
          <h2 className="page-heading">Good afternoon, Operator <span className="heading-spark">✳</span></h2>
          <p className="page-subtitle">A clear view of engine health starts here. Your next prediction is one step away.</p>
        </div>
        <Link className="button button-primary" to="/prediction"><Plus size={17} /> New prediction</Link>
      </section>

      <div className="notice-banner">
        <div className="notice-icon"><AlertTriangle size={17} /></div>
        <div><strong>Fleet metrics are illustrative</strong><span>The backend currently supports individual RUL predictions only. Sample figures below are demonstrations, not live engine data.</span></div>
        <Link to="/engines" className="notice-link">Data scope <ArrowRight size={14} /></Link>
      </div>

      <section className="metric-grid" aria-label="Fleet overview sample metrics">
        <MetricCard label="Engines monitored" value="128" note="Illustrative sample fleet" icon={Cpu} tone="blue" />
        <MetricCard label="Healthy engines" value="92" note="Illustrative sample · 71.9%" icon={ShieldCheck} tone="green" arrow="4.8%" />
        <MetricCard label="Needs attention" value="24" note="Illustrative sample · warning" icon={AlertTriangle} tone="amber" />
        <MetricCard label="Critical engines" value="12" note="Illustrative sample · critical" icon={Activity} tone="red" />
      </section>

      <section className="metric-grid metric-grid-secondary">
        <MetricCard label="Average predicted RUL" value={avgRul ? `${avgRul} cycles` : "83.6 cycles"} note={avgRul ? `From ${history.length} local prediction${history.length === 1 ? "" : "s"}` : "Illustrative sample · not live API data"} icon={CircleGauge} tone="blue" />
        <div className="metric-callout">
          <div className="callout-ornament"><Sparkles size={16} /></div>
          <div><strong>{history.length ? `${history.length} server prediction${history.length === 1 ? "" : "s"} saved` : "Ready for your first prediction"}</strong><span>{history.length ? "Backend-stored results are available in your prediction history." : "Submit sensor readings to get an RUL estimate from your model."}</span></div>
          <Link className="callout-link" to={history.length ? "/history" : "/prediction"} aria-label={history.length ? "View prediction history" : "Start a prediction"}><ArrowRight size={18} /></Link>
        </div>
      </section>

      <section className="chart-grid dashboard-charts">
        <article className="panel chart-panel">
          <div className="panel-heading"><div><h3>Prediction trend</h3><p>{history.length ? "Your recent saved predictions" : "Illustrative trend · no backend history available"}</p></div><span className={`chart-label ${history.length ? "label-local" : "label-demo"}`}>{history.length ? "LOCAL HISTORY" : "SAMPLE DATA"}</span></div>
          <div className="chart-area trend-chart">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
                <defs><linearGradient id="rulGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--primary)" stopOpacity={0.28} /><stop offset="100%" stopColor="var(--primary)" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
                <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fill: "var(--text-muted)", fontSize: 11 }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: "var(--text-muted)", fontSize: 11 }} />
                <Tooltip content={<ChartTooltip />} />
                <Area type="monotone" dataKey="rul" name="RUL estimate" unit=" cycles" stroke="var(--primary)" strokeWidth={2.5} fill="url(#rulGradient)" activeDot={{ r: 5, fill: "var(--primary)", stroke: "var(--surface)" }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="chart-legend-row"><span><i className="legend-dot blue-dot" />Remaining useful life</span>{!history.length && <span className="chart-footnote">For interface demonstration only</span>}</div>
        </article>

        <article className="panel chart-panel health-panel">
          <div className="panel-heading"><div><h3>Health distribution</h3><p>{demo ? "Illustrative fleet sample · not live monitoring" : "Classification from local predictions"}</p></div><span className={`chart-label ${demo ? "label-demo" : "label-local"}`}>{demo ? "SAMPLE DATA" : "LOCAL HISTORY"}</span></div>
          <div className="health-chart-wrap">
            <div className="health-donut">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart><Pie data={healthData} dataKey="value" nameKey="name" innerRadius="69%" outerRadius="91%" paddingAngle={4} stroke="none">{healthData.map((item) => <Cell key={item.name} fill={item.color} />)}</Pie><Tooltip content={<ChartTooltip />} /></PieChart>
              </ResponsiveContainer>
              <div className="donut-center"><strong>{demo ? "128" : history.length}</strong><span>{demo ? "sample" : "saved"}</span></div>
            </div>
            <div className="health-legend">{healthData.map((item) => <div key={item.name}><span><i className="legend-dot" style={{ backgroundColor: item.color }} />{item.name}</span><strong>{item.value}</strong></div>)}</div>
          </div>
          {demo && <div className="sample-inline-note">Illustrative engine counts for UI preview only.</div>}
        </article>
      </section>

      <section className="panel activity-panel">
        <div className="panel-heading activity-heading"><div><h3>Recent prediction activity</h3><p>Successful predictions saved by the backend</p></div><Link className="text-link" to="/history">View history <ArrowRight size={14} /></Link></div>
        {recent.length ? (
          <div className="activity-list">
            {recent.map((row) => <Link className="activity-item" key={row.id} to="/history"><div className="activity-symbol"><CircleGauge size={17} /></div><div className="activity-main"><strong>RUL prediction completed</strong><span><Clock3 size={12} />{fmt(row.createdAt)}</span></div><div className="activity-rul"><strong>{Number(row.result.predicted_rul).toFixed(2)}</strong><small>cycles</small></div><StatusBadge status={row.result.health_status} /><ArrowRight className="activity-arrow" size={16} /></Link>)}
          </div>
        ) : (
          <div className="empty-activity"><div className="empty-icon"><Activity size={20} /></div><div><strong>No prediction activity yet</strong><span>When you run a prediction, its result will appear here.</span></div><Link to="/prediction" className="text-link">Run a prediction <ArrowRight size={14} /></Link></div>
        )}
      </section>
    </div>
  );
}
