import { useEffect, useState } from "react";
import { ArrowLeft, ChevronDown, Lightbulb, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "../../lib/api";

// ─── Color scale for retention heatmap ───────────────────────────────────────

const getRetentionColor = (pct) => {
  if (pct >= 80) return "bg-[#1E3A5F] text-white";
  if (pct >= 60) return "bg-[#2D5A8E] text-white";
  if (pct >= 40) return "bg-[#5A8BBD] text-white";
  if (pct >= 25) return "bg-[#8FBBDB] text-gray-900";
  if (pct >= 15) return "bg-[#C4DCF0] text-gray-900";
  return "bg-[#E8F1F8] text-gray-600";
};

const COHORT_COLORS = ["#EF4444", "#3B82F6", "#10B981", "#F59E0B", "#8B5CF6"];

// ─── Main Component ──────────────────────────────────────────────────────────

const CohortAnalysisPage = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [cohortData, setCohortData] = useState(null);

  const fetchCohortData = async () => {
    setLoading(true);
    try {
      const res = await api.get("/api/analytics/cohort");
      setCohortData(res.data);
    } catch (err) {
      console.error("Failed to fetch cohort data:", err);
      setCohortData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchCohortData(); }, []);

  const cohorts = cohortData?.cohorts || [];
  const summary = cohortData?.summary || { avgMonth1: 0, bestCohort: "—", worstCohort: "—", totalCohorts: 0 };
  const maxMonths = cohorts.length > 0 ? Math.max(...cohorts.map(c => (c.months || []).length)) : 5;

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <p className="text-sm text-gray-500">Loading cohort analysis...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1100px]">
        {/* Back link */}
        <button onClick={() => navigate("/dashboard/reports")} className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-gray-900">
          <ArrowLeft size={16} /> Back to Reports
        </button>

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Cohort Analysis</h1>
          <p className="mt-1 text-sm text-gray-500">Understand how customer groups behave over time. Track repeat rates by acquisition month.</p>
        </div>

        {/* ═══ Monthly Cohort Retention Matrix ═══ */}
        <div className="mb-6 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm" style={{ borderLeft: "3px solid #1E3A5F" }}>
          <div className="flex items-center justify-between px-6 py-5">
            <div className="flex items-center gap-3">
              <Users size={20} className="text-[#1E3A5F]" />
              <h2 className="text-lg font-bold text-gray-900">Monthly Cohort Retention Matrix</h2>
            </div>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-700">Acquisition: All <ChevronDown size={14} /></span>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-700">Channel: All <ChevronDown size={14} /></span>
            </div>
          </div>

          <div className="border-t border-gray-100 px-6 pb-6 pt-4">
            {/* Heatmap Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left">
                    <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-gray-500">Cohort</th>
                    {Array.from({ length: maxMonths }, (_, i) => (
                      <th key={i} className="px-4 py-2.5 text-center text-[11px] font-semibold uppercase tracking-wider text-gray-500">Month {i}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {cohorts.map((cohort, idx) => (
                    <tr key={idx} className="border-t border-gray-50">
                      <td className="px-4 py-3 font-medium text-gray-900">{cohort.label}</td>
                      {(cohort.months || []).map((val, i) => (
                        <td key={i} className="px-2 py-2 text-center">
                          <span className={`inline-block w-full rounded px-3 py-2 text-xs font-semibold ${getRetentionColor(val)}`}>
                            {val}%
                          </span>
                        </td>
                      ))}
                      {/* Fill empty cells if this cohort has fewer months */}
                      {Array.from({ length: maxMonths - (cohort.months || []).length }, (_, i) => (
                        <td key={`empty-${i}`} className="px-2 py-2" />
                      ))}
                    </tr>
                  ))}
                  {cohorts.length === 0 && (
                    <tr><td colSpan={maxMonths + 1} className="px-4 py-8 text-center text-gray-400">No cohort data available yet. Data will appear once customers place repeat orders.</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Legend */}
            <div className="mt-4 flex items-center justify-end gap-2 text-xs text-gray-500">
              <span>Retention:</span>
              {[100, 60, 40, 25, 15, 0].map((pct) => (
                <span key={pct} className="flex items-center gap-1">
                  <span className={`inline-block h-3 w-3 rounded-sm ${getRetentionColor(pct)}`} />
                  {pct}%
                </span>
              ))}
            </div>

            {/* Summary KPIs */}
            <div className="mt-6 grid grid-cols-1 gap-4 border-t border-gray-100 pt-6 sm:grid-cols-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Avg Month 1 Retention</p>
                <p className="mt-1 text-3xl font-bold text-gray-900">{summary.avgMonth1}%</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Best Cohort</p>
                <p className="mt-1 text-3xl font-bold text-gray-900">{summary.bestCohort}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Worst Cohort</p>
                <p className="mt-1 text-3xl font-bold text-gray-900">{summary.worstCohort}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Total Cohorts</p>
                <p className="mt-1 text-3xl font-bold text-gray-900">{summary.totalCohorts}</p>
              </div>
            </div>

            {/* Insight */}
            <div className="mt-5 flex items-start gap-3 rounded-xl border-l-[3px] border-[#2D8CFF] bg-[#EFF6FF] px-5 py-4">
              <Lightbulb size={16} className="mt-0.5 shrink-0 text-[#2D8CFF]" />
              <p className="flex-1 text-sm text-gray-800">
                {summary.bestCohort} cohort shows strongest retention ({summary.avgMonth1}% at Month 1). {summary.worstCohort} cohort is underperforming — investigate acquisition channel mix.
              </p>
            </div>
          </div>
        </div>

        {/* ═══ Cohort Retention Curves ═══ */}
        <div className="mb-6 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm" style={{ borderLeft: "3px solid #1E3A5F" }}>
          <div className="px-6 py-5">
            <h2 className="text-lg font-bold text-gray-900">Cohort Retention Curves</h2>
          </div>
          <div className="border-t border-gray-100 px-6 pb-6 pt-4">
            {/* SVG Line Chart */}
            <div className="relative">
              {/* Y-axis labels */}
              <div className="absolute left-0 top-0 flex h-[220px] flex-col justify-between text-[10px] text-gray-400">
                <span>100%</span><span>75%</span><span>50%</span><span>25%</span><span>0%</span>
              </div>
              {/* Chart */}
              <div className="ml-10">
                <svg viewBox="0 0 500 220" className="h-[220px] w-full" preserveAspectRatio="none">
                  {/* Horizontal grid lines */}
                  {[0, 55, 110, 165, 220].map((y) => (
                    <line key={y} x1="0" y1={y} x2="500" y2={y} stroke="#E2E8F0" strokeWidth="0.5" strokeDasharray="4 4" />
                  ))}
                  {/* Cohort lines */}
                  {cohorts.map((cohort, idx) => {
                    const months = cohort.months || [];
                    if (months.length < 2) return null;
                    const step = 500 / (maxMonths - 1);
                    const points = months.map((val, i) => `${i * step},${220 - (val / 100) * 220}`).join(" ");
                    return (
                      <g key={idx}>
                        <polyline fill="none" stroke={COHORT_COLORS[idx % COHORT_COLORS.length]} strokeWidth="2.5" points={points} />
                        {months.map((val, i) => (
                          <circle key={i} cx={i * step} cy={220 - (val / 100) * 220} r="4" fill={COHORT_COLORS[idx % COHORT_COLORS.length]} stroke="white" strokeWidth="1.5" />
                        ))}
                      </g>
                    );
                  })}
                </svg>
                {/* X-axis labels */}
                <div className="mt-2 flex justify-between text-[10px] text-gray-400">
                  {Array.from({ length: maxMonths }, (_, i) => <span key={i}>Month {i}</span>)}
                </div>
              </div>
            </div>
            {/* Legend */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xs text-gray-600">
              {cohorts.map((cohort, idx) => (
                <span key={idx} className="flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: COHORT_COLORS[idx % COHORT_COLORS.length] }} />
                  {cohort.label}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CohortAnalysisPage;
