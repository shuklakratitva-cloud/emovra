import VolunteerBubble from "../components/VolunteerBubble.jsx";
import { getAppLook } from "../utils/appLook.js";
import { useEffect, useState, useRef, lazy, Suspense } from "react";
import { useNavigate, useLocation, Routes, Route } from "react-router-dom";
import {
  Home, Smile, BookOpen, Palette, MessageCircle, Droplets, Trees,
  Shield, Settings as SettingsIcon, Bell, Moon, Sparkles, HelpCircle, X,
} from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import LanguageToggle from "../components/LanguageToggle.jsx";
import Footer from "../components/Footer.jsx";
import VirtualPet from "../components/VirtualPet.jsx";
import GoalReminders from "../components/GoalReminders.jsx";
import FollowUpCard from "../components/FollowUpCard.jsx";
import { loadMoodHistory } from "../utils/storage.js";

const HabitTracker = lazy(() => import("../components/HabitTracker"));
const GoalPlanner = lazy(() => import("../components/GoalPlanner"));
const MoodHistory = lazy(() => import("../components/MoodHistory"));
const SleepAssistant = lazy(() => import("../components/SleepAssistant"));
const CreativeCorner = lazy(() => import("../components/CreativeCorner"));
const MusicTherapy = lazy(() => import("../components/MusicTherapy"));
const PersonalityQuiz = lazy(() => import("../components/PersonalityQuiz"));
const ThemeAvatarSettings = lazy(() => import("../components/ThemeAvatarSettings"));
const RelaxationGames = lazy(() => import("../components/RelaxationGames"));
const SocialSkills = lazy(() => import("../components/SocialSkills"));
const FortuneCookie = lazy(() => import("../components/FortuneCookie"));
const CBTTools = lazy(() => import("../components/CBTTools"));
const CreativeExpression = lazy(() => import("../components/CreativeExpression"));
const MindGames = lazy(() => import("../components/MindGames"));
const ZenGarden = lazy(() => import("../components/ZenGarden"));
const SelfCareTools = lazy(() => import("../components/SelfCareTools"));
const CloudPrompts = lazy(() => import("../components/CloudPrompts"));
const CalmGarden = lazy(() => import("../components/CalmGarden"));
const ScheduledLetters = lazy(() => import("../components/ScheduledLetters"));
const LifeTimeline = lazy(() => import("../components/LifeTimeline"));
const DigitalTimeMachine = lazy(() => import("../components/DigitalTimeMachine"));
const SafetyPlan = lazy(() => import("../components/SafetyPlan"));
const Chatbot = lazy(() => import("../components/Chatbot"));

const Journal = lazy(() => import("../components/Journal"));

import { API_BASE as API } from "../config/api.js";

function authHeaders() {
  const token = localStorage.getItem("token");
  return { "Content-Type": "application/json", Authorization: `Bearer ${token}` };
}

const Loader = () => {
  const { t } = useLanguage();
  return <div style={{ padding: 12, textAlign: "center", color: "var(--text-h)", fontSize: 11 }}>{t("dashboard.loading")}</div>;
};

const NAV_ITEMS = [
  { id: "dashboard", labelKey: "nav.dashboard", icon: Home },
  { id: "mood", labelKey: "nav.mood", icon: Smile },
  { id: "journal", labelKey: "nav.journal", icon: BookOpen },
  { id: "creative", labelKey: "nav.creative", icon: Palette },
  { id: "companion", labelKey: "nav.companion", icon: MessageCircle },
  { id: "rituals", labelKey: "nav.rituals", icon: Droplets },
  { id: "sanctuary", labelKey: "nav.sanctuary", icon: Trees },
];

export default function Dashboard() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [claiming, setClaiming] = useState(null);
  const [toast, setToast] = useState(null);
  const [showGuide, setShowGuide] = useState(false);
  const [pendingChallengesScroll, setPendingChallengesScroll] = useState(false);
  const location = useLocation();
  // Which challenges were claimable at the last refresh. null means "not
  // seeded yet" - the first load must not announce things the student
  // finished hours ago.
  const readyRef = useRef(null);
  const toastTimer = useRef(null);
  const firstPathRun = useRef(true);

  // Every toast used to set its own bare setTimeout, so a second toast
  // arriving within four seconds inherited the first one's countdown and
  // vanished early. One timer, cleared on each new message.
  function showToast(message, ms = 4000) {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), ms);
  }
  useEffect(() => () => { if (toastTimer.current) clearTimeout(toastTimer.current); }, []);

  const activeId = location.pathname === "/dashboard" ? "dashboard" : (location.pathname.split("/")[2] || "dashboard");
  const goTo = (id) => navigate(id === "dashboard" ? "/dashboard" : `/dashboard/${id}`);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [location.pathname]);

  // The bell needs to be visible from every dashboard sub-page, but the
  // #ev-challenges card only exists on the index route. If we're not
  // already there, navigate home first and scroll once that card mounts.
  function goToChallenges() {
    if (activeId !== "dashboard") {
      setPendingChallengesScroll(true);
      goTo("dashboard");
    } else {
      document.getElementById("ev-challenges")?.scrollIntoView({ behavior: "smooth" });
    }
  }

  useEffect(() => {
    if (pendingChallengesScroll && activeId === "dashboard") {
      const el = document.getElementById("ev-challenges");
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
        setPendingChallengesScroll(false);
      }
    }
  }, [pendingChallengesScroll, activeId, data]);

  const isAdmin = (() => {
    try { return JSON.parse(localStorage.getItem("user") || "null")?.role === "admin"; }
    catch { return false; }
  })();

  async function load() {
    setLoading(true);
    try {
      const res = await fetch(`${API}/dashboard`, { headers: authHeaders() });
      const json = await res.json();
      if (json.success) setData(json);
    } catch {}
    setLoading(false);
  }

  useEffect(() => {
    if (!localStorage.getItem("token")) { navigate("/"); return; }
    load();
  }, []);

  // Announce the moment a challenge becomes claimable. Keyed on the
  // challenge list so it fires however the data arrived - a route change, a
  // window focus, the slow poll below.
  useEffect(() => {
    const list = data?.challenges;
    if (!list) return;
    const readyNow = list.filter((c) => c.completed && !c.claimed).map((c) => c.id);
    const seen = readyRef.current;
    readyRef.current = new Set(readyNow);
    if (seen === null) return;
    const fresh = readyNow.filter((id) => !seen.has(id));
    if (!fresh.length) return;
    if (fresh.length === 1) {
      showToast(`🎉 ${t("dash.readyToClaim", { title: t(`challenge.${fresh[0]}`) })}`, 5000);
    } else {
      showToast(`🎉 ${t("dash.readyToClaimMany", { n: fresh.length })}`, 5000);
    }
    // `t` is in the deps only to satisfy exhaustive-deps. It is not stable
    // (LanguageContext rebuilds it every render), so this effect runs often -
    // which is harmless: readyRef is compared before anything is announced,
    // so a run with unchanged challenges finds nothing fresh and returns.
  }, [data?.challenges, t]);

  // A challenge is finished on some OTHER screen - the journal, habits,
  // sleep - and those are nested routes of this same component, so coming
  // back to any dashboard route is the natural moment to re-check. The
  // first run is skipped because load() has just fetched on mount.
  useEffect(() => {
    if (firstPathRun.current) { firstPathRun.current = false; return; }
    if (!localStorage.getItem("token")) return;
    loadQuiet();
  }, [location.pathname]);

  // Focus and a slow poll cover the student who never navigates: a habit
  // ticked in another tab, or the dashboard simply left open. Both skip a
  // hidden tab, so a backgrounded page is not polling all afternoon.
  useEffect(() => {
    if (!localStorage.getItem("token")) return;
    const refresh = () => { if (!document.hidden) loadQuiet(); };
    const id = setInterval(refresh, 90000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(id);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  async function claim(id) {
    setClaiming(id);
    try {
      const res = await fetch(`${API}/challenges/${id}/claim`, { method: "POST", headers: authHeaders() });
      const json = await res.json();
      if (json.success) {
        setData((d) => d ? { ...d, challenges: d.challenges.map((c) => c.id === id ? { ...c, claimed: true } : c) } : d);
        if (json.newBadges?.length) {
          showToast(`🎉 New badge: ${json.newBadges.map((b) => b.name).join(", ")}!`);
        } else if (json.leveledUp) {
          showToast(`🎉 Level up! You're now level ${json.level}`);
        }
        await loadQuiet();
      } else {
        // Was a browser alert(), which blocks the page and reads like an
        // error dialog for what is usually just "you have not done it yet".
        showToast(json.message || t("dashboard.couldNotClaim"), 5000);
      }
    } catch {}
    setClaiming(null);
  }

  async function loadQuiet() {
    try {
      const res = await fetch(`${API}/dashboard`, { headers: authHeaders() });
      const json = await res.json();
      if (json.success) setData(json);
    } catch {}
  }

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", background: "var(--bg)", color: "var(--text)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Inter, sans-serif" }}>
        {t("dashboard.loadingDashboard")}
      </div>
    );
  }

  const g = data?.gamification;
  const progressPct = g ? Math.round((g.progress || 0) * 100) : 0;
  const firstName = data?.name ? data.name.split(" ")[0] : "";
  const hour = new Date().getHours();
  const greeting = hour < 12 ? t("dashboard.greetingMorning") : hour < 18 ? t("dashboard.greetingAfternoon") : t("dashboard.greetingEvening");
  const unclaimedCount = (data?.challenges || []).filter(
    (c) => !c.claimed && c.completed !== false
  ).length;
  const hasAlert = !!data?.earlyWarning?.triggered;

  const MOOD_SCALE = { "Happy": 5, "Calm": 4, "Neutral": 3, "Sad": 2, "Anxious": 2, "Angry": 1, "Lonely": 1, "Overwhelmed": 1, "Don't Know What To Do": 2, "Everything Fell On You At Once": 1 };
  const moodHistory = loadMoodHistory();
  const moodChartData = (() => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const dayEntries = moodHistory.filter((e) => new Date(e.timestamp).toISOString().slice(0, 10) === key);
      const scores = dayEntries.map((e) => MOOD_SCALE[e.mood]).filter((s) => s !== undefined);
      const avg = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null;
      days.push({ label: d.toLocaleDateString(undefined, { weekday: "short" }), value: avg });
    }
    return days;
  })();

  // NOT `unclaimedCount === 0`. That counter now means "nothing is claimable
  // right now", which is also true at 7am when the student has done nothing
  // yet - the green dot would have declared the day complete before it
  // started. The dot means every challenge is actually claimed.
  const allChallengesDone =
    (data?.challenges?.length || 0) > 0 && (data?.challenges || []).every((c) => c.claimed);

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)", backgroundImage: "var(--bg-image, none)", backgroundSize: "cover", backgroundPosition: "center", backgroundAttachment: "fixed", color: "var(--text)", fontFamily: "Inter, sans-serif" }}>
      <style>{`
        .ev-shell { display: flex; min-height: 100vh; }
        /* Looks chosen in Settings (same choice as the main app). Basic keeps the student's own theme. */
        html:not([data-bg-image="1"]) .ev-look-journal { background-color: #3A5230; background-image: radial-gradient(rgba(255,255,255,.07) 1px, transparent 1.2px); background-size: 18px 18px; }
        .ev-look-journal .ev-sidebar, .ev-look-journal .ev-topbar { --text-h: #FFFDF6; --muted: #E9E4BF; --text: #FFFDF6; }
        .ev-look-journal .ev-sidebar { border-right-color: rgba(233,228,191,.25); }
        .ev-look-journal .ev-topbar h1, .ev-look-journal .ev-logo { color: #FFFDF6; }
        .ev-look-journal .ev-nav-item { color: #E9E4BF; }
        .ev-look-journal .ev-nav-item.active { background: rgba(255,253,246,.14); border-color: rgba(233,228,191,.45); }
        .ev-look-journal .ev-card { --card-bg: #FFFDF6; --text-h: #2F3A2C; --text: #2F3A2C; --muted: #5B6656; background: #FFFDF6 !important; border: none; border-radius: 6px 18px 18px 6px; box-shadow: 0 14px 28px rgba(0,0,0,.28); background-image: linear-gradient(90deg, transparent 14px, #f2b8b0 14px, #f2b8b0 16px, transparent 16px) !important; padding-left: 30px; color: #2F3A2C; }
        .ev-look-journal .ev-card-title, .ev-look-journal .ev-card h3 { font-family: 'Instrument Serif', Georgia, serif; font-style: italic; font-weight: 400; font-size: 1.25em; }
        html:not([data-bg-image="1"]) .ev-look-cozy { background-color: #E9E4BF; }
        .ev-look-cozy .ev-card { --card-bg: #FFFFFF; background: #FFFFFF !important; border: none; border-radius: 28px; box-shadow: 0 8px 0 #B5C0A2; }
        .ev-look-cozy .ev-nav-item.active { background: #3A5230; color: #FFFDF6; border-color: #3A5230; }
        .ev-look-cozy .ev-card-title, .ev-look-cozy .ev-card h3 { font-family: 'Instrument Serif', Georgia, serif; font-weight: 400; font-size: 1.3em; }
        html:not([data-bg-image="1"]) .ev-look-pinboard { background-color: #C9A77C; background-image: radial-gradient(rgba(90,60,30,.25) 1px, transparent 1.5px), radial-gradient(rgba(255,240,210,.25) 1px, transparent 1.5px); background-size: 9px 9px, 13px 13px; background-position: 0 0, 4px 6px; }
        .ev-look-pinboard .ev-sidebar, .ev-look-pinboard .ev-topbar { --text-h: #2F3A2C; --muted: #3d4a38; --text: #2F3A2C; }
        .ev-look-pinboard .ev-sidebar { border-right-color: rgba(47,58,44,.18); }
        .ev-look-pinboard .ev-nav-item.active { background: #FBF3D5; border-color: transparent; box-shadow: 1px 2px 0 rgba(0,0,0,.15); }
        .ev-look-pinboard .ev-card { --card-bg: #FBF3D5; --text-h: #2F3A2C; --text: #2F3A2C; --muted: #5B6656; background: #FBF3D5 !important; border: none; border-radius: 3px; box-shadow: 3px 8px 16px rgba(0,0,0,.25); color: #2F3A2C; }
        .ev-look-pinboard .ev-bento-row > .ev-card:nth-child(odd) { transform: rotate(-.6deg); }
        .ev-look-pinboard .ev-bento-row > .ev-card:nth-child(even) { transform: rotate(.6deg); }
        .ev-look-pinboard .ev-card-title, .ev-look-pinboard .ev-card h3 { font-family: 'Instrument Serif', Georgia, serif; font-style: italic; font-weight: 400; font-size: 1.25em; }
        .ev-sidebar {
          width: 230px; flex-shrink: 0; padding: 22px 16px;
          border-right: 0.5px solid color-mix(in srgb, var(--accent-ink) 18%, transparent);
          display: flex; flex-direction: column; position: sticky; top: 0; height: 100vh;
        }
        .ev-logo { display: flex; align-items: center; gap: 8px; font-weight: 800; font-size: 15px; letter-spacing: 0.08em; color: var(--text-h); padding: 4px 8px 22px; }
        .ev-nav-item {
          display: flex; align-items: center; gap: 12px; padding: 11px 14px; border-radius: 12px;
          color: var(--muted); font-size: 13.5px; cursor: pointer; margin-bottom: 4px;
          border: 1px solid transparent; background: transparent; transition: 0.15s;
        }
        .ev-nav-item:hover { background: color-mix(in srgb, var(--accent-ink) 7%, transparent); }
        .ev-nav-item.active { background: color-mix(in srgb, var(--accent-ink) 14%, transparent); color: var(--text-h); border-color: color-mix(in srgb, var(--accent-ink) 36%, transparent); font-weight: 600; }
        .ev-sidebar-bottom { margin-top: auto; display: flex; flex-direction: column; gap: 4px; padding-top: 12px; border-top: 0.5px solid color-mix(in srgb, var(--accent-ink) 14%, transparent); }
        .ev-main { flex: 1; min-width: 0; padding: 28px 28px 60px; }
        .ev-topbar { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; margin-bottom: 22px; }
        .ev-streak-pill { display: inline-flex; align-items: center; gap: 6px; background: color-mix(in srgb, var(--accent-ink) 14%, transparent); border: 1px solid color-mix(in srgb, var(--accent-ink) 36%, transparent); padding: 5px 14px; border-radius: 999px; font-size: 12px; font-weight: 700; margin-left: 12px; }
        .ev-bell { position: relative; width: 38px; height: 38px; border-radius: 50%; border: 1px solid var(--border); background: var(--card-bg); display: flex; align-items: center; justify-content: center; cursor: pointer; }
        .ev-dot { position: absolute; top: 7px; right: 8px; width: 8px; height: 8px; border-radius: 50%; background: #f87171; border: 1.5px solid var(--bg); }
        .ev-status-dot { width: 22px; height: 22px; border-radius: 50%; border: 2px solid var(--bg); box-shadow: 0 0 0 1px color-mix(in srgb, var(--accent-ink) 24%, transparent); }
        .ev-card { background: var(--card-bg); border: 1px solid color-mix(in srgb, var(--accent-ink) 22%, transparent); border-radius: 22px; padding: 20px; box-shadow: 4px 4px 0 color-mix(in srgb, var(--accent-ink) 16%, transparent); }
        .ev-hello-sticker { width: 52px; height: 52px; border-radius: 50%; overflow: hidden; border: 3px solid #fff; background: var(--surface); margin-right: 12px; flex-shrink: 0; box-shadow: 0 4px 10px rgba(0,0,0,0.12); transform: rotate(-6deg); }
        .ev-hello-sticker img { width: 90%; margin: 5%; display: block; }
        .ev-card { position: relative; }
        .ev-st { position: absolute; pointer-events: none; z-index: 2; filter: drop-shadow(0 0 0 #fff) drop-shadow(1.5px 0 0 #fff) drop-shadow(-1.5px 0 0 #fff) drop-shadow(0 1.5px 0 #fff) drop-shadow(0 -1.5px 0 #fff) drop-shadow(0 3px 5px rgba(0,0,0,0.18)); }
        .ev-st.ev-st-plain { filter: drop-shadow(0 3px 4px rgba(0,0,0,0.22)); }
        @media (max-width: 640px) { .ev-st { transform: scale(0.8); } }
        .ev-card-title { font-size: 13.5px; font-weight: 700; margin: 0 0 4px; color: var(--text-h); }
        .ev-bento-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-top: 14px; }
        .ev-mini-card { cursor: pointer; transition: transform 0.15s, border-color 0.15s; }
        .ev-mini-card:hover { transform: translateY(-2px); border-color: color-mix(in srgb, var(--accent-ink) 48%, transparent); }
        @media (max-width: 980px) { .ev-bento-row { grid-template-columns: 1fr 1fr; } }
        @media (max-width: 640px) {
          .ev-sidebar { display: none; }
          .ev-main { padding: 18px 14px 120px; }
          .ev-bento-row { grid-template-columns: 1fr; }
          .ev-mobile-nav { display: flex !important; }
        }
        .ev-mobile-nav { display: none; position: fixed; bottom: 0; left: 0; right: 0; background: var(--card-bg); border-top: 0.5px solid color-mix(in srgb, var(--accent-ink) 22%, transparent); padding: 8px 6px calc(8px + env(safe-area-inset-bottom)); justify-content: space-between; z-index: 50; overflow-x: auto; }
      `}</style>

      <div className={`ev-shell ev-look-${getAppLook()}`}>
        <VolunteerBubble />
        <aside className="ev-sidebar">
          <div className="ev-logo"><Moon size={16} /> EMOVRA</div>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.id} className={`ev-nav-item${activeId === item.id ? " active" : ""}`} onClick={() => goTo(item.id)}>
                <Icon size={17} /> {t(item.labelKey)}
              </div>
            );
          })}
          <div className="ev-sidebar-bottom">
            {isAdmin && (
              <div className="ev-nav-item" onClick={() => navigate("/admin")}>
                <Shield size={17} /> {t("nav.admin")}
              </div>
            )}
            <div className={`ev-nav-item${activeId === "settings" ? " active" : ""}`} onClick={() => goTo("settings")}>
              <SettingsIcon size={17} /> {t("nav.settings")}
            </div>
          </div>
        </aside>

        <div className="ev-main">
          {toast && (
            <div style={{ position: "fixed", top: 20, left: "50%", transform: "translateX(-50%)", background: "var(--accent)", color: "#000", padding: "12px 24px", borderRadius: 999, fontWeight: 700, fontSize: 14, zIndex: 999, boxShadow: "0 10px 30px rgba(0,0,0,0.4)" }}>
              {toast}
            </div>
          )}

          {showGuide && (
            <div
              onClick={() => setShowGuide(false)}
              style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", zIndex: 998, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                style={{ background: "var(--card-bg)", border: "0.5px solid color-mix(in srgb, var(--accent-ink) 30%, transparent)", borderRadius: 22, padding: 26, maxWidth: 520, width: "100%", maxHeight: "85vh", overflowY: "auto", boxShadow: "0 20px 60px rgba(0,0,0,0.45)" }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
                  <div>
                    <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: "var(--text-h)" }}>{t("dashboard.quickGuideTitle")}</h2>
                    <p style={{ fontSize: 12.5, color: "var(--muted)", margin: "6px 0 0" }}>{t("dashboard.quickGuideIntro")}</p>
                  </div>
                  <button onClick={() => setShowGuide(false)} aria-label={t("dashboard.quickGuideClose")} style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--muted)", padding: 4 }}>
                    <X size={18} />
                  </button>
                </div>

                <h3 style={{ fontSize: 12, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--accent-ink)", marginTop: 20, marginBottom: 10 }}>{t("guide.nav.title")}</h3>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {[
                    { icon: Home, text: t("guide.nav.dashboard") },
                    { icon: Smile, text: t("guide.nav.mood") },
                    { icon: BookOpen, text: t("guide.nav.journal") },
                    { icon: Palette, text: t("guide.nav.creative") },
                    { icon: MessageCircle, text: t("guide.nav.companion") },
                    { icon: Droplets, text: t("guide.nav.rituals") },
                    { icon: Trees, text: t("guide.nav.sanctuary") },
                  ].map(({ icon: Icon, text }, i) => (
                    <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                      <Icon size={15} style={{ marginTop: 2, flexShrink: 0, color: "var(--accent-ink)" }} />
                      <span style={{ fontSize: 13, lineHeight: 1.5, color: "var(--text)" }}>{text}</span>
                    </div>
                  ))}
                </div>

                <h3 style={{ fontSize: 12, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--accent-ink)", marginTop: 22, marginBottom: 10 }}>{t("guide.widgets.title")}</h3>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {[
                    t("guide.widget.levelXp"),
                    t("guide.widget.moodChart"),
                    t("guide.widget.sleep"),
                    t("guide.widget.habitTracker"),
                    t("guide.widget.virtualPet"),
                    t("guide.widget.zenGarden"),
                    t("guide.widget.aiCompanion"),
                    t("guide.widget.supportCard"),
                    t("guide.widget.challenges"),
                    t("guide.widget.bell"),
                    t("guide.widget.statusDots"),
                    t("guide.widget.languageToggle"),
                    t("guide.widget.settings"),
                  ].map((text, i) => (
                    <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                      <span style={{ width: 5, height: 5, borderRadius: "50%", background: "var(--accent)", marginTop: 7, flexShrink: 0 }} />
                      <span style={{ fontSize: 13, lineHeight: 1.5, color: "var(--text)" }}>{text}</span>
                    </div>
                  ))}
                </div>

                <button
                  onClick={() => setShowGuide(false)}
                  style={{ marginTop: 22, width: "100%", background: "var(--accent)", color: "#000", border: "none", padding: "12px 20px", borderRadius: 999, fontWeight: 700, fontSize: 13.5, cursor: "pointer" }}
                >
                  {t("dashboard.quickGuideClose")}
                </button>
              </div>
            </div>
          )}

                    <div className="ev-topbar">
            <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap" }}>
              <div className="ev-hello-sticker" aria-hidden="true"><img src="/stickers/mix/smiley-star.webp" alt="" /></div>
              <h1 style={{ fontSize: 26, fontWeight: 700, margin: 0 }}>
                {greeting}{firstName ? `, ${firstName}` : ""}
              </h1>
              {(g?.streakDays || 0) > 0 && (
                <span className="ev-streak-pill">🔥 {t("dashboard.dayStreak", { n: g.streakDays })}</span>
              )}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <LanguageToggle />
            <div className="ev-bell" onClick={() => setShowGuide(true)} title={t("dashboard.quickGuide")}>
              <HelpCircle size={16} />
            </div>
            <div className="ev-bell" onClick={() => goTo("settings")} title={t("nav.settings")}>
              <SettingsIcon size={16} />
            </div>
              <div className="ev-bell" onClick={goToChallenges} title={unclaimedCount > 0 ? t("dashboard.challengesWaiting", { n: unclaimedCount }) : t("dashboard.noNewNotifications")}>
                <Bell size={16} />
                {(unclaimedCount > 0 || hasAlert) && <span className="ev-dot" />}
              </div>
              <div style={{ display: "flex", gap: -4 }}>
                <div className="ev-status-dot" style={{ background: "var(--accent)", marginLeft: 0 }} title="Emovra" />
                <div className="ev-status-dot" style={{ background: allChallengesDone ? "#4ade80" : "rgba(74,222,128,0.25)", marginLeft: -8 }} title={allChallengesDone ? t("dashboard.todayCheckedOff") : t("dashboard.challengesStillOpen")} />
                <div className="ev-status-dot" style={{ background: hasAlert ? "#fb923c" : "rgba(251,146,60,0.2)", marginLeft: -8 }} title={hasAlert ? t("dashboard.nudgeActive") : t("dashboard.noActiveNudges")} />
              </div>
            </div>
          </div>

          <Routes>
            <Route index element={(
            <>
              {/* FIX: the day-after check-back was originally only on
                  /app -> Check-in, but Auth.jsx navigates to /dashboard on
                  both login and signup - so the students it exists for
                  could open the app, land here, and never see it. It is on
                  both screens now; it self-hides unless one is actually
                  due, so the duplicate costs one request and shows once. */}
              <FollowUpCard />
                            <div className="ev-card" style={{ marginBottom: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                  <div>
                    <div style={{ fontSize: 20, fontWeight: 700, color: "var(--text-h)" }}>{t("dash.level", { n: g?.level || 1 })}</div>
                    <div style={{ fontSize: 12, color: "var(--muted)" }}>{g?.xp || 0} XP</div>
                  </div>
                  <button onClick={() => navigate("/app")} style={{ background: "var(--accent)", color: "#000", border: "none", padding: "10px 20px", borderRadius: 999, fontWeight: 700, fontSize: 13, cursor: "pointer" }}>
                    {t("dash.continueToEmovra")}
                  </button>
                </div>
                <div style={{ marginTop: 14, height: 10, background: "color-mix(in srgb, var(--text) 6%, transparent)", borderRadius: 10, overflow: "hidden" }}>
                  <div style={{ width: `${progressPct}%`, height: "100%", background: "linear-gradient(90deg,var(--accent),var(--text))", transition: "width 0.4s ease" }} />
                </div>
                <div style={{ fontSize: 10, color: "var(--muted)", marginTop: 6 }}>{t("dash.progressToLevel", { pct: progressPct, n: (g?.level || 1) + 1 })}</div>
              </div>

                            <div className="ev-card">
                <img className="ev-st" src="/stickers/mix/pink-bow.webp" alt="" aria-hidden="true" style={{ top: -18, right: 70, width: 54, transform: "rotate(10deg)" }} />
                <h3 className="ev-card-title">{t("dashboard.moodThisWeek")}</h3>
                <svg viewBox="0 0 620 150" style={{ width: "100%", height: 150, marginTop: 10, overflow: "visible" }}>
                  <defs>
                    <linearGradient id="evMoodFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.5" />
                      <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  {(() => {
                    const points = moodChartData.map((d, i) => ({
                      x: 20 + i * (580 / 6),
                      y: d.value != null ? 118 - ((d.value - 1) / 4) * 92 : null,
                      label: d.label,
                    }));
                    const valid = points.filter((p) => p.y != null);
                    if (valid.length === 0) {
                      return <>
                        <image href="/stickers/mix/sunflower.webp" x="284" y="2" width="52" height="52" />
                        <text x="310" y="92" textAnchor="middle" fontSize="12.5" fill="var(--muted)">{t("dashboard.logMoodPrompt")}</text>
                      </>;
                    }
                    let linePath = "", areaPath = "", drawing = false, first = null, last = null;
                    points.forEach((p) => {
                      if (p.y == null) { drawing = false; return; }
                      if (!drawing) { linePath += `M${p.x},${p.y} `; areaPath += `M${p.x},130 L${p.x},${p.y} `; drawing = true; first = first ?? p; }
                      else { linePath += `L${p.x},${p.y} `; areaPath += `L${p.x},${p.y} `; }
                      last = p;
                    });
                    return (
                      <>
                        <line x1="20" y1="130" x2="600" y2="130" stroke="var(--accent-ink)" strokeWidth="1" />
                        <path d={`${areaPath}L${last.x},130 Z`} fill="url(#evMoodFill)" stroke="none" />
                        <path d={linePath} fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                        {points.map((p, i) => p.y != null && <circle key={i} cx={p.x} cy={p.y} r="4" fill="var(--accent)" stroke="var(--bg)" strokeWidth="1.5" />)}
                        {points.map((p, i) => <text key={i} x={p.x} y="144" textAnchor="middle" fontSize="10.5" fill="var(--muted)">{p.label}</text>)}
                      </>
                    );
                  })()}
                </svg>
              </div>

                            <div className="ev-bento-row">
                <div className="ev-card ev-mini-card" onClick={() => goTo("journal")}>
                  <img className="ev-st" src="/stickers/mix/blue-butterfly.webp" alt="" aria-hidden="true" style={{ top: -16, right: -10, width: 50, transform: "rotate(14deg)" }} />
                  <h3 className="ev-card-title"><Moon size={14} style={{ verticalAlign: -2, marginRight: 4 }} />{t("dashboard.sleep")}</h3>
                  <div style={{ marginTop: 8, height: 74, borderRadius: 14, background: "linear-gradient(160deg,#4F6B45,#2F3A2C)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Sparkles size={26} color="var(--accent-ink)" />
                  </div>
                  <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 10 }}>{t("dashboard.windDownLink")}</div>
                </div>

                <div className="ev-card ev-mini-card" onClick={() => goTo("rituals")}>
                  <h3 className="ev-card-title">{t("dashboard.habitTracker")}</h3>
                  {data?.habits?.count > 0 ? (
                    <div style={{ marginTop: 8, fontSize: 12.5, color: "var(--text)" }}>
                      🌱 {t("dashboard.dueToday", { due: data.habits.dueToday, count: data.habits.count })}
                    </div>
                  ) : (
                    <div style={{ marginTop: 8, fontSize: 12.5, color: "var(--muted)" }}>{t("dashboard.noHabitsYet")}</div>
                  )}
                  <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 10 }}>{t("dashboard.openRituals")}</div>
                </div>

                <div className="ev-card" style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
                  <h3 className="ev-card-title" style={{ alignSelf: "flex-start" }}>{t("dashboard.virtualCompanionPet")}</h3>
                  <VirtualPet level={g?.level || 1} xp={g?.xp || 0} />
                </div>
              </div>

                            <div className="ev-bento-row">
                <div className="ev-card ev-mini-card" onClick={() => goTo("sanctuary")}>
                  <img className="ev-st" src="/stickers/mix/pearl-shell.webp" alt="" aria-hidden="true" style={{ bottom: -12, right: -8, width: 46, transform: "rotate(-10deg)" }} />
                  <h3 className="ev-card-title">🪨 {t("dashboard.zenGarden")}</h3>
                  <div style={{ marginTop: 8, height: 74, borderRadius: 14, background: "linear-gradient(160deg,#E9E4BF,#CCCEB0)" }} />
                  <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 10 }}>{t("dashboard.openSanctuary")}</div>
                </div>

                <div className="ev-card" style={{ gridColumn: "span 1", cursor: "pointer" }} onClick={() => goTo("companion")}>
                  <h3 className="ev-card-title">💬 {t("dashboard.aiCompanionChat")}</h3>
                  <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 6 }}>
                    <div style={{ alignSelf: "flex-start", background: "color-mix(in srgb, var(--accent-ink) 12%, transparent)", border: "1px solid var(--border)", borderRadius: 12, padding: "6px 10px", fontSize: 11.5, maxWidth: "85%" }}>
                      {t("dashboard.companionGreeting")}
                    </div>
                  </div>
                  <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 10 }}>{t("dashboard.openCompanion")}</div>
                </div>

                <div className="ev-card" style={{
                  background: hasAlert ? "linear-gradient(135deg,#7c2d12,#c2410c)" : "linear-gradient(135deg, rgba(74,222,128,0.15), rgba(74,222,128,0.05))",
                  border: hasAlert ? "1px solid rgba(251,146,60,0.5)" : "1px solid rgba(74,222,128,0.25)",
                }}>
                  <h3 className="ev-card-title" style={{ color: hasAlert ? "#fff" : "var(--text-h)" }}>
                    {hasAlert ? `💛 ${t("dashboard.supportNotified")}` : `✅ ${t("dashboard.allClear")}`}
                  </h3>
                  <p style={{ fontSize: 12, marginTop: 6, lineHeight: 1.5, color: hasAlert ? "rgba(255,255,255,0.9)" : "var(--muted)" }}>
                    {hasAlert ? data.earlyWarning.message : t("dashboard.noActiveNudgesBody")}
                  </p>
                  {hasAlert && (
                    <a href="tel:14416" style={{ display: "inline-block", marginTop: 8, background: "#fff", color: "#7c2d12", padding: "6px 14px", borderRadius: 999, fontWeight: 700, fontSize: 11, textDecoration: "none" }}>
                      📞 Tele-MANAS: 14416
                    </a>
                  )}
                </div>
              </div>

              {data?.isBirthdayToday && (
                <div style={{ background: "linear-gradient(135deg, color-mix(in srgb, var(--accent-ink) 24%, transparent), rgba(168,85,247,0.12))", border: "1px solid var(--accent)", borderRadius: 16, padding: 20, marginTop: 14, textAlign: "center" }}>
                  <div style={{ fontSize: 28 }}>🎂🎉</div>
                  <div style={{ fontWeight: 700, fontSize: 16, marginTop: 6, color: "var(--text-h)" }}>{t("dash.happyBirthday")}{firstName ? `, ${firstName}` : ""}!</div>
                  <p style={{ fontSize: 12, marginTop: 4, color: "var(--muted)" }}>{t("dash.birthdayMsg")}</p>
                </div>
              )}

              {data?.friendEntryPreview && (
                <div className="ev-card" style={{ marginTop: 14, background: "rgba(168,85,247,0.08)", border: "1px solid rgba(168,85,247,0.25)" }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#c4b5fd" }}>👯 {t("dash.wroteIn", { author: data.friendEntryPreview.authorName })} "{data.friendEntryPreview.journalTitle}"</div>
                  <p style={{ fontSize: 13, marginTop: 8, color: "var(--text)", opacity: 0.85, fontStyle: "italic" }}>
                    "{data.friendEntryPreview.text.slice(0, 140)}{data.friendEntryPreview.text.length > 140 ? "..." : ""}"
                  </p>
                </div>
              )}

                            <div id="ev-challenges" className="ev-card" style={{ marginTop: 14 }}>
                <img className="ev-st ev-st-plain" src="/stickers/mix/pink-tape.webp" alt="" aria-hidden="true" style={{ top: -16, right: 28, width: 84, transform: "rotate(-4deg)" }} />
                <h3 className="ev-card-title" style={{ marginBottom: 10 }}>🎯 {t("dash.todaysChallenges")}</h3>
                {data?.challenges?.map((c) => (
                  <div key={c.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: "var(--bg)", border: "0.5px solid color-mix(in srgb, var(--accent-ink) 18%, transparent)", borderRadius: 16, padding: "12px 16px", marginBottom: 8 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span style={{ fontSize: 18 }}>{c.emoji}</span>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 600 }}>{t(`challenge.${c.id}`)}</div>
                        <div style={{ fontSize: 11, color: "var(--muted)" }}>+{c.xp} XP</div>
                      </div>
                    </div>
                    {c.claimed ? (
                      <span style={{ fontSize: 12, color: "#4ade80", fontWeight: 700 }}>✓ {t("dash.done")}</span>
                    ) : (
                      /* Deliberately `=== false`, not `!c.completed`. The site
                         and the API deploy separately, so a frontend that
                         ships first sees `completed` undefined - and should
                         then look exactly as it always did rather than
                         greying out every button. Also deliberately still
                         clickable when not done: the server is the authority
                         on whether XP is owed, so a completion check that
                         errors costs a student a hint, never the XP. */
                      <button
                        onClick={() => claim(c.id)}
                        disabled={claiming === c.id}
                        title={c.completed === false ? t("dash.notDoneYet") : undefined}
                        style={{
                          background: c.completed === false ? "color-mix(in srgb, var(--accent-ink) 12%, transparent)" : "var(--accent)",
                          color: c.completed === false ? "var(--muted)" : "#000",
                          border: c.completed === false ? "1px solid color-mix(in srgb, var(--accent-ink) 24%, transparent)" : "none",
                          padding: "6px 14px", borderRadius: 999, fontWeight: 700, fontSize: 12,
                          cursor: claiming === c.id ? "default" : "pointer",
                          opacity: claiming === c.id ? 0.7 : 1,
                          transition: "background 0.25s ease, color 0.25s ease",
                        }}
                      >
                        {claiming === c.id ? t("dashboard.claiming") : t("dash.claim")}
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {g?.badges?.length > 0 && (
                <div className="ev-card" style={{ marginTop: 14 }}>
                  <img className="ev-st" src="/stickers/mix/pink-hearts.webp" alt="" aria-hidden="true" style={{ top: -14, right: 16, width: 44, transform: "rotate(8deg)" }} />
                  <h3 className="ev-card-title" style={{ marginBottom: 10 }}>🏅 {t("dash.yourBadges")}</h3>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                    {g.badges.map((b) => (
                      <div key={b.id} title={b.description} style={{ background: "color-mix(in srgb, var(--accent-ink) 12%, transparent)", border: "1px solid color-mix(in srgb, var(--accent-ink) 30%, transparent)", borderRadius: 16, padding: "10px 14px", textAlign: "center", minWidth: 90 }}>
                        <div style={{ fontSize: 22 }}>{b.emoji}</div>
                        <div style={{ fontSize: 10, marginTop: 4, fontWeight: 600 }}>{b.name}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
            )} />

            <Route path="mood" element={(
              <Suspense fallback={<Loader />}>
                <MoodHistory />
                <PersonalityQuiz />
              </Suspense>
            )} />

            <Route path="journal" element={(
              <Suspense fallback={<Loader />}>
                <Journal />
                <SleepAssistant />
                <SocialSkills />
                <LifeTimeline />
                <ScheduledLetters />
                <SafetyPlan />
              </Suspense>
            )} />

            <Route path="creative" element={(
              <Suspense fallback={<Loader />}>
                <CreativeCorner />
                <CreativeExpression />
                <FortuneCookie />
              </Suspense>
            )} />

            <Route path="companion" element={(
              <Suspense fallback={<Loader />}>
                <Chatbot />
                <CBTTools />
                <MindGames />
                <DigitalTimeMachine />
              </Suspense>
            )} />

            <Route path="rituals" element={(
              <Suspense fallback={<Loader />}>
                <HabitTracker />
                <GoalPlanner />
                <GoalReminders />
              </Suspense>
            )} />

            <Route path="sanctuary" element={(
              <Suspense fallback={<Loader />}>
                <CloudPrompts />
                <RelaxationGames />
                <ZenGarden />
                <MusicTherapy />
                <SelfCareTools />
                <CalmGarden />
              </Suspense>
            )} />

            <Route path="settings" element={(
              <Suspense fallback={<Loader />}>
                <ThemeAvatarSettings onProfileUpdate={loadQuiet} />
              </Suspense>
            )} />

                        <Route path="*" element={<div style={{ padding: 20, color: "var(--muted)", fontSize: 13 }}>{t("dashboard.pageNotFound")}</div>} />
          </Routes>

          <Footer />
        </div>
      </div>

            <div className="ev-mobile-nav">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <button key={item.id} onClick={() => goTo(item.id)} style={{
              background: "transparent", border: "none", display: "flex", flexDirection: "column", alignItems: "center",
              gap: 2, padding: "6px 10px", color: activeId === item.id ? "var(--text-h)" : "var(--muted)",
              fontSize: 9, cursor: "pointer", flexShrink: 0,
            }}>
              <Icon size={16} />
              {t(item.labelKey)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
