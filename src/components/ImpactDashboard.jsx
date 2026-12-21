import { useEffect, useState } from "react";
import axios from "axios";

import { API_BASE as API } from "../config/api.js";
import { useLanguage } from "../i18n/LanguageContext.jsx";

// Aggregate, anonymized usage numbers for the admin panel - no names,
// emails, or message content ever pass through here, just counts. Meant
// to answer "is this actually being used / helping" for funding pitches
// and competition reporting without exposing any individual student.
export default function ImpactDashboard({ token }) {
  const { t } = useLanguage();
  const [stats, setStats] = useState(null);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await axios.get(`${API}/admin/impact-stats`, {
          headers: { Authorization: "Bearer " + token },
        });
        if (cancelled) return;
        if (res.data?.success) {
          setStats(res.data.stats);
          setNote(res.data.retentionNote || "");
        } else {
          setError(t("impact.loadError"));
        }
      } catch (err) {
        if (!cancelled) setError(err.response?.data?.message || t("impact.loadError"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  // This panel is a bonus on top of the alert queue below it - if it
  // fails to load, fail quietly rather than blocking the page admins
  // actually need (the RED/ORANGE alert list).
  if (error) return null;

  return (
    <div
      style={{
        background: "var(--card-bg)",
        border: "0.5px solid color-mix(in srgb, var(--accent-ink) 22%, transparent)",
        borderRadius: 12,
        padding: 20,
        marginTop: 20,
      }}
    >
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
        <h2 style={{ color: "var(--text-h)", margin: 0, fontSize: 18 }}>{t("impact.title")}</h2>
        {note && <span style={{ fontSize: 11, color: "var(--muted)" }}>{note}</span>}
      </div>

      {loading ? (
        <p style={{ color: "var(--muted)", marginTop: 12, fontSize: 13 }}>{t("impact.loading")}</p>
      ) : (
        <>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
              gap: 10,
              marginTop: 16,
            }}
          >
            <StatTile label={t("impact.registered")} value={stats.totalUsers} />
            <StatTile label={t("impact.checkins30")} value={stats.checkIns30d} />
            <StatTile label={t("impact.checkins7")} value={stats.checkIns7d} />
            <StatTile label={t("impact.active30")} value={stats.activeUsers30d} />
            <StatTile label={t("impact.active7")} value={stats.activeUsers7d} />
            <StatTile label={t("impact.red30")} value={stats.redAlerts30d} accent="#ef4444" />
            <StatTile label={t("impact.orange30")} value={stats.orangeAlerts30d} accent="#fb923c" />
          </div>

          <DailyTrendChart data={stats.dailyTrend} t={t} />
        </>
      )}
    </div>
  );
}

function StatTile({ label, value, accent = "var(--accent-ink)" }) {
  return (
    <div
      style={{
        background: "var(--surface)",
        border: "0.5px solid color-mix(in srgb, var(--accent-ink) 14%, transparent)",
        borderRadius: 10,
        padding: "12px 14px",
      }}
    >
      <div style={{ fontSize: 22, fontWeight: 800, color: accent, fontVariantNumeric: "tabular-nums" }}>
        {value ?? 0}
      </div>
      <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 2 }}>{label}</div>
    </div>
  );
}

function DailyTrendChart({ data, t }) {
  if (!data || data.length === 0) {
    return (
      <p style={{ color: "var(--muted)", fontSize: 13, marginTop: 16 }}>
        {t("impact.noActivity")}
      </p>
    );
  }

  const width = Math.max(data.length * 24, 320);
  const height = 120;
  const padding = 20;
  const max = Math.max(...data.map((d) => d.count), 1);
  const barWidth = (width - padding * 2) / data.length - 4;

  return (
    <div style={{ marginTop: 20 }}>
      <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 6 }}>{t("impact.dailyTitle")}</div>
      <div style={{ overflowX: "auto" }}>
        <svg viewBox={`0 0 ${width} ${height}`} style={{ width: "100%", minWidth: width, height, display: "block" }}>
          <line
            x1={padding}
            y1={height - padding}
            x2={width - padding}
            y2={height - padding}
            stroke="var(--muted)"
          />
          {data.map((d, i) => {
            const barHeight = (d.count / max) * (height - padding * 2);
            const x = padding + i * ((width - padding * 2) / data.length) + 2;
            const y = height - padding - barHeight;
            return (
              <rect
                key={d.date}
                x={x}
                y={y}
                width={Math.max(barWidth, 2)}
                height={Math.max(barHeight, 1)}
                rx={2}
                fill="var(--text-h)"
              >
                <title>{d.count === 1 ? t("impact.barOne", { date: d.date }) : t("impact.barMany", { date: d.date, n: d.count })}</title>
              </rect>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
