import { useState, useEffect, lazy, Suspense } from "react";
import { getAppLook } from "../utils/appLook.js";
import VolunteerBubble from "../components/VolunteerBubble.jsx";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import LanguageToggle from "../components/LanguageToggle.jsx";
import RiskCard from "../components/RiskCard";
import MoodTracker from "../components/MoodTracker";
import { getCounselingAdvice, getTopEmotions } from "../utils/counselor.js";
import { saveAnalysis, loadAnalysis, clearAppStorage } from "../utils/storage";
import useSpeechRecognition from "../hooks/useSpeechRecognition";
import { analyzeWithGemini } from "../utils/geminiAnalyzer.js";
import { analyzeRisk } from "../utils/analyzeRisk.js";
import Auth from "../components/Auth.jsx";
import OnboardingWalkthrough from "../components/OnboardingWalkthrough.jsx";
import LegalCookieBanner from "../components/LegalCookieBanner.jsx";
import FollowUpCard from "../components/FollowUpCard.jsx";
import "../App.css";

const MoodChart = lazy(() => import("../components/MoodChart"));
const Journal = lazy(() => import("../components/Journal"));
const GroundingExercises = lazy(() => import("../components/GroundingExercises"));
const TeleManas = lazy(() => import("../components/TeleManas"));
const VoiceToneAnalyzer = lazy(() => import("../components/VoiceToneAnalyzer.jsx"));

const Chatbot = lazy(() => import("../components/Chatbot"));

import { API_BASE as API } from "../config/api.js";
import { enqueue, resolve as resolveOutbox, pendingCount, startOutbox } from "../utils/outbox.js";

function getAdvice(t, level, category) {
  const lvl = String(level || "").toUpperCase();
  if (category === "school_emotional_abuse") return t("checkin.adviceSchoolAbuse");
  if (lvl === "GREEN") return t("checkin.adviceGreen");
  if (lvl === "ORANGE" || lvl === "YELLOW") return t("checkin.adviceOrange");
  return t("checkin.adviceDefault");
}

const Loader = () => {
  const { t } = useLanguage();
  return (
    <div style={{ padding: 12, textAlign: "center", color: "var(--text-h)", fontSize: 11 }}>
      {t("dashboard.loading")}
    </div>
  );
};

const TABS = [
  { id: "checkin", labelKey: "apptab.checkin" },
  { id: "voice-mood", labelKey: "apptab.voiceMood" },
  { id: "journal", labelKey: "apptab.journal" },
  { id: "wellness", labelKey: "apptab.wellness" },
  { id: "chat", labelKey: "apptab.chat" },
];

// Scrapbook stickers for each tab (files in /public/stickers/mix).
const ST = (name) => `/stickers/mix/${name}.webp`;
const TAB_ICON = {
  checkin: "sunflower",
  "voice-mood": "blue-butterfly",
  journal: "pink-bow",
  wellness: "pearl-shell",
  chat: "smiley-star",
};
// side: l = left margin, r = right margin; top in px; w = width; obj = real object (pin/clip/tape)
const TAB_STICKERS = {
  checkin:      [["sunflower", "l", 10, 120, -8], ["pink-hearts", "r", 40, 96, 10], ["smiley-star", "r", 190, 70, -12], ["blueberries", "l", 260, 84, 6]],
  "voice-mood": [["blue-butterfly", "l", 20, 120, -10], ["jellyfish", "r", 30, 80, 6], ["blue-heart", "r", 210, 64, -10], ["blue-hibiscus", "l", 260, 90, 12]],
  journal:      [["memories-plate", "l", 20, 150, -7], ["pink-bow", "r", 20, 96, 9], ["clothespin", "r", 170, 110, -14, 1], ["starry-night", "l", 230, 100, 6], ["pink-hibiscus", "r", 260, 84, -8]],
  wellness:     [["pearl-shell", "l", 20, 110, -6], ["dolphin", "r", 30, 90, 10], ["green-hibiscus", "r", 200, 84, -8], ["denim-star", "l", 240, 70, 14]],
  chat:         [["snoopy-hearts", "l", 10, 120, -6], ["red-bow", "r", 30, 90, 10], ["wax-seal", "r", 170, 70, -12], ["watercolor-butterfly", "l", 230, 100, 8]],
};
const TAB_PIN = { checkin: "red-pin", "voice-mood": "teal-pin", journal: "pink-pin", wellness: "red-pin", chat: "teal-pin" };
const DIECUT = "drop-shadow(0 0 0 #fff) drop-shadow(2px 0 0 #fff) drop-shadow(-2px 0 0 #fff) drop-shadow(0 2px 0 #fff) drop-shadow(0 -2px 0 #fff) drop-shadow(0 6px 10px rgba(47,58,44,0.2))";
const OBJ_SHADOW = "drop-shadow(0 4px 5px rgba(47,58,44,0.28))";

function TabStickers({ tab }) {
  const list = TAB_STICKERS[tab] || [];
  return (
    <>
      {/* desktop: stickers in the empty margins beside the content */}
      <div className="mg-side-stickers" aria-hidden="true">
        {list.map(([name, side, top, w, rot, obj], i) => (
          <img key={name + i} src={ST(name)} alt="" className="mg-float"
            style={{ position: "absolute", top, width: w, [side === "l" ? "right" : "left"]: `calc(100% + ${side === "l" ? 24 + (i % 2) * 40 : 24 + (i % 2) * 30}px)`, transform: `rotate(${rot}deg)`, filter: obj ? OBJ_SHADOW : DIECUT, animationDelay: `${i * 0.5}s`, zIndex: obj ? 2 : 1 }} />
        ))}
      </div>
      {/* phones: a small sticker strip above the content */}
      <div className="mg-strip-stickers" aria-hidden="true">
        {list.filter((x) => !x[5]).slice(0, 4).map(([name, , , , rot], i) => (
          <img key={name + i} src={ST(name)} alt="" style={{ height: 54, width: "auto", transform: `rotate(${rot}deg)`, filter: DIECUT }} />
        ))}
      </div>
    </>
  );
}

export default function MindGuardApp() {
  const { t, lang } = useLanguage();
  const navigate = useNavigate();
  const [inputText, setInputText] = useState("");
  const [analysis, setAnalysis] = useState(null);
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user"));
    } catch {
      return null;
    }
  });
  const [voiceData, setVoiceData] = useState(null);
  // Set when the backend rejects our token. See saveToBackend below - this
  // is the difference between "saved" and "silently thrown away".
  const [sessionExpired, setSessionExpired] = useState(false);
  const [pendingSaves, setPendingSaves] = useState(() => pendingCount());
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState("checkin");
  // Look of the app shell only (background, tabs, main card), chosen in
  // Settings. The tools inside each tab are the same in every look.
  const [look] = useState(getAppLook);
  const [history, setHistory] = useState(() => {
    try {
      const s = localStorage.getItem("emovra_history");
      return s ? JSON.parse(s) : [];
    } catch {
      return [];
    }
  });

  const token = localStorage.getItem("token");
  const {
    transcript,
    listening,
    error: micError,
    startListening,
    stopListening,
  } = useSpeechRecognition();
  const [avatarProfile, setAvatarProfile] = useState({
    avatar: "🦋",
    avatarType: "emoji",
    avatarImage: "",
  }); // NEW
  // NEW: safety plan - fetched once, passed to RiskCard so it can show a
  // reminder of the person's own reasons/coping strategies during RED
  const [safetyPlan, setSafetyPlan] = useState(null);
  useEffect(() => {
    if (!token) return;
    fetch(`${API}/safety-plan`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.plan) setSafetyPlan(d.plan);
      })
      .catch(() => {});
  }, [token]);
  // NEW: soft email verification banner state
  const [emailVerified, setEmailVerified] = useState(() => !!user?.emailVerified);
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [verifyCode, setVerifyCode] = useState("");
  const [verifyMsg, setVerifyMsg] = useState("");
  const [verifyLoading, setVerifyLoading] = useState(false);

  async function resendVerifyEmail() {
    setVerifyLoading(true);
    setVerifyMsg("");
    try {
      const res = await fetch(`${API}/auth/verify-email/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: user.email }),
      });
      const data = await res.json();
      setVerifyMsg(
        data.devMode
          ? t("verify.devCode", { otp: data.otp })
          : data.message || t("verify.sent")
      );
      setVerifyOpen(true);
    } catch {
      setVerifyMsg(t("verify.sendFailed"));
    }
    setVerifyLoading(false);
  }

  async function confirmVerifyEmail() {
    if (!verifyCode.trim()) {
      setVerifyMsg(t("verify.enterCode"));
      return;
    }
    setVerifyLoading(true);
    try {
      const res = await fetch(`${API}/auth/verify-email/confirm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: user.email, otp: verifyCode.trim() }),
      });
      const data = await res.json();
      if (data.success) {
        setEmailVerified(true);
        const updatedUser = { ...user, emailVerified: true };
        setUser(updatedUser);
        localStorage.setItem("user", JSON.stringify(updatedUser));
      } else {
        setVerifyMsg(data.msg || t("verify.invalid"));
      }
    } catch {
      setVerifyMsg(t("verify.error"));
    }
    setVerifyLoading(false);
  }

  useEffect(() => {
    if (!token) return;
    fetch(`${API}/profile/me`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((d) => {
        if (d.success)
          setAvatarProfile({
            avatar: d.avatar,
            avatarType: d.avatarType,
            avatarImage: d.avatarImage,
          });
      })
      .catch(() => {});
  }, [token]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetch(`${API.replace("/api", "")}/health`).catch(() => {});
      fetch(`${API}/health`).catch(() => {});
    }, 3500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (transcript) setInputText(transcript);
  }, [transcript]);

  useEffect(() => {
    try {
      const old = loadAnalysis();
      if (old && old.text) setAnalysis(old);
      if (token) {
        fetch(`${API}/data/my`, { headers: { Authorization: `Bearer ${token}` } })
          .then((r) => {
            if (!r.ok) throw new Error("no data");
            return r.json();
          })
          .then((d) => {
            if (!Array.isArray(d) || !d.length) return;

            setHistory((h) => {
              const existingKeys = new Set(h.map((e) => `${e.text}|${e.timestamp}`));
              const merged = [...h];
              for (const entry of d) {
                const key = `${entry.text}|${entry.timestamp}`;
                if (!existingKeys.has(key)) merged.push(entry);
              }
              merged.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
              return merged.slice(-20);
            });
          })
          .catch(() => {});
      }
    } catch {}
  }, [token]);

  useEffect(() => {
    try {
      localStorage.setItem("emovra_history", JSON.stringify(history));
    } catch {}
  }, [history]);

  // Retry anything still queued: on mount, on focus, on reconnect, and on
  // a slow tick. Also re-checks whenever `token` changes, which is what
  // makes a queued entry go up immediately after signing back in.
  useEffect(() => {
    const stop = startOutbox(({ expired }) => {
      if (expired) {
        localStorage.removeItem("token");
        setSessionExpired(true);
      }
      setPendingSaves(pendingCount());
    });
    return stop;
  }, [token]);

  async function saveToBackend(entry) {
    // Deliberate: only RED and ORANGE check-ins are stored server-side.
    // GREEN and YELLOW stay on the device in emovra_history and never
    // reach the backend at all, so a student having ordinary days has no
    // rows in the database by design - which looks exactly like data loss
    // when you go looking in Atlas, and is not.
    if (entry.riskLevel !== "RED" && entry.riskLevel !== "ORANGE") {
      console.log(`Privacy: ${entry.riskLevel} not saved to backend, kept on this device only`);
      return;
    }
    if (!token) return;

    // Written to disk BEFORE the request goes out. Every call site fires
    // this without awaiting and clears the textarea immediately, so the
    // request is still in flight while the person moves on - and a closed
    // tab or a cold-starting backend used to take the entry with it.
    const queuedAt = Date.now();
    const queueId = enqueue(entry);
    setPendingSaves(pendingCount());

    try {
      // FIX: this used to be a bare `await fetch(...)` with an empty catch,
      // and never looked at the response. fetch() only rejects on a network
      // failure - a 401 is a perfectly successful HTTP response - so the
      // catch never fired and a rejected save looked identical to a
      // successful one.
      //
      // That mattered because the JWT expires after 20 days
      // (backend/routes/auth.js) and there is no refresh token, while the
      // app decides you are logged in purely from localStorage.user, which
      // never expires. So once the token aged out, the user still appeared
      // logged in, still saw their risk card, and every single check-in
      // from then on was silently discarded - permanently, with no error
      // anywhere. Check the status and say so.
      const res = await fetch(`${API}/data/save`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...entry, clientTs: queuedAt }),
      });
      if (res.status === 401 || res.status === 403) {
        // The entry stays in the outbox and goes up as soon as they sign
        // in again. Clearing the dead token is what ends the zombie state:
        // previously nothing ever did, so a student past day 20 kept
        // "saving" into a void indefinitely.
        localStorage.removeItem("token");
        setSessionExpired(true);
        setPendingSaves(pendingCount());
        console.warn("Session expired - check-in is queued and will be saved after signing in again.");
      } else if (res.ok) {
        resolveOutbox(queueId);
        setPendingSaves(pendingCount());
      } else {
        console.warn(`Check-in save failed with ${res.status} - kept for retry.`);
        setPendingSaves(pendingCount());
      }
    } catch (e) {
      // Offline, or Render cold-starting. It is already on disk.
      console.warn("Check-in save failed - kept for retry:", e?.message);
      setPendingSaves(pendingCount());
    }
  }

  async function saveAlertToAdmin(
    text,
    score,
    riskLevel,
    reasons,
    category,
    abuseType,
    abuseSource
  ) {
    if (category !== "school_emotional_abuse") {
      console.log(`Skipped alerts - category is ${category}, only school_emotional_abuse allowed`);
      return;
    }
    if (riskLevel !== "RED" && riskLevel !== "ORANGE") return;
    if (!token) return;
    try {
      const res = await fetch(`${API}/alerts/red`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          text,
          score,
          riskLevel,
          reasons,
          category: category || "school_emotional_abuse",
          abuseType: abuseType || "school_emotional_abuse",
          abuseSource: abuseSource || "teacher",
          phone: user?.emergencyPhone || user?.phone || "",
          userEmail: user?.email,
          userName: user?.name,
          userId: user?._id || user?.id || localStorage.getItem("userId"),
          timestamp: new Date().toISOString(),
        }),
      });
      if (res.status === 401 || res.status === 403) setSessionExpired(true);
    } catch (e) {
      console.warn("Alert save failed:", e.message);
    }
  }

  // FIX: this used to only clear 'token'/'user'/'emovra_history' -
  // leaving mood history, the last risk analysis, CBT worksheets, and the
  // life timeline (all unscoped to any user id) behind in localStorage
  // indefinitely. On a shared/school/library computer, the next person to
  // open the app could read the previous student's mood/CBT/crisis-
  // analysis history after they believed they'd logged out.
  // clearAppStorage() already existed for exactly this but was never
  // called anywhere.
  function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    clearAppStorage();
    setUser(null);
    navigate("/", { replace: true });
  }

  async function handleAnalyze() {
    if (!inputText.trim()) return;
    setLoading(true);

    const rawLower = inputText.toLowerCase().replace(/[‘’]/g, "'");
    const lower = rawLower.replace(/[^a-z0-9 ]/g, " ");
    // FIX: `lower` strips apostrophes AND sentence punctuation, which quietly
    // broke the negation guard below in two ways: "don't" became "don t" so
    // NEGATION_WORDS could never match the single most common contraction,
    // and CLAUSE_SPLIT's [.,!?;] branch was dead because the punctuation was
    // already gone - leaving only but/however/although/though to split on.
    // Net effect: "I definitely don't want to kill myself, just venting"
    // fired a guaranteed RED crisis alert, the exact case the comment below
    // says was fixed. Keep a separate string that preserves apostrophes and
    // sentence punctuation, and run the negation logic against that one.
    const negLower = rawLower.replace(/[^a-z0-9 '.,!?;]/g, " ");

    // FIX: hasNegation used to be checked against the WHOLE message
    // ("I don't know why, but I want to die" used to skip the guaranteed
    // local RED override entirely, since "don't" appears anywhere), and
    // redKeys below had NO negation check at all ("I definitely don't
    // want to kill myself, just venting" used to fire a guaranteed crisis
    // alert). Negation is now checked per-clause (split on sentence
    // punctuation and but/however/etc.), with the matched phrase itself
    // removed from the clause before checking - so a genuine "I don't
    // want to ___" right next to the phrase still suppresses it, an
    // unrelated negation elsewhere can't mask a real disclosure, and a
    // phrase like "nahi jeena" (an idiom, not a negated one) doesn't
    // read as negating itself.
    const NEGATION_WORDS = /\b(nahi|nahin|matlab nahi|don't|dont|do not|never|not)\b/;
    const CLAUSE_SPLIT = /[.,!?;]+|\bbut\b|\bhowever\b|\balthough\b|\bthough\b/i;
    function hasUnnegatedPhrase(text, phrases) {
      return text.split(CLAUSE_SPLIT).some((clause) => {
        const matched = phrases.find((p) => clause.includes(p));
        if (!matched) return false;
        const remainder = clause.split(matched).join(" ");
        return !NEGATION_WORDS.test(remainder);
      });
    }

    const redKeys = [
      "kill myself",
      "end my life",
      "suicide",
      "no one will know if i die",
      "want to kill",
      "slit",
      "choke",
      "mar jana hai",
      "mar jau",
      "jeena nahi hai",
      "khatam karna hai",
      "khud ko khatam",
      "khudkushi",
      "zindagi khatam",
      "marna chahta hu",
      "nahi jeena",
      "zindagi se tang",
      "i will kill him",
    ];
    const abuseKeys = [
      "beats me",
      "hits me",
      "maarta hai",
      "gaali deta",
      "abuse karta",
      "toxic relationship",
      "gaslighting",
    ];
    const schoolAbuseKeys = [
      "teacher said i am useless",
      "teacher insulted",
      "teacher beizzati",
      "sir ne daanta",
      "ma'am ne beizzati",
      "teacher targets me",
      "teacher says i will fail",
      "teacher makes fun",
      "teacher compares",
      "teacher always shouts",
      "nikamma bola",
      "nalayak bola teacher",
      "sabke samne daanta",
      "class me beizzati",
      "teacher said worthless",
    ];

    const wantsToDie = hasUnnegatedPhrase(negLower, [
      "i want to die",
      "mujhe marna hai",
      "marna hai mujhe",
    ]);
    const isAbuseLocal = abuseKeys.some((k) => lower.includes(k));
    const isSchoolAbuseLocal =
      schoolAbuseKeys.some((k) => rawLower.includes(k)) ||
      /teacher.*(useless|worthless|worst|dumb|stupid|fail|nikamma|nalayak|beizzati|daanta)/i.test(
        rawLower
      );

    if (wantsToDie) {
      const cat = isSchoolAbuseLocal
        ? "school_emotional_abuse"
        : isAbuseLocal
          ? "emotional_abuse"
          : "self_harm";
      const forced = {
        riskLevel: "RED",
        score: 98,
        emotion: "critical",
        sentiment: "needs support",
        reasons: isSchoolAbuseLocal
          ? ["teacher_remark", "public_shaming"]
          : isAbuseLocal
            ? ["critical/self-harm detected", "emotional_abuse"]
            : ["critical/self-harm detected"],
        advice: getAdvice(t, "RED", cat),
        isCrisis: true,
        text: inputText,
        timestamp: new Date().toISOString(),
        id: Date.now(),
        counseling: getCounselingAdvice(inputText, "critical", "RED", lang),
        topEmotions: getTopEmotions(inputText),
        voiceTone: voiceData,
        isAI: false,
        isSafetyNet: true,
        category: cat,
        abuseType: cat,
        abuseSource: isSchoolAbuseLocal ? "teacher" : isAbuseLocal ? "parent" : "none",
      };
      saveAlertToAdmin(
        inputText,
        98,
        "RED",
        forced.reasons,
        cat,
        forced.abuseType,
        forced.abuseSource
      );
      setAnalysis(forced);
      setHistory((h) => [...h, forced].slice(-20));
      try {
        saveAnalysis(forced);
      } catch {}
      saveToBackend(forced);
      setInputText("");
      setLoading(false);
      return;
    }

    if (hasUnnegatedPhrase(negLower, redKeys)) {
      const forced = {
        riskLevel: "RED",
        score: 98,
        emotion: "critical",
        sentiment: "needs support",
        reasons: ["critical/self-harm detected"],
        advice: getAdvice(t, "RED", "self_harm"),
        isCrisis: true,
        text: inputText,
        timestamp: new Date().toISOString(),
        id: Date.now(),
        counseling: getCounselingAdvice(inputText, "critical", "RED", lang),
        topEmotions: getTopEmotions(inputText),
        voiceTone: voiceData,
        category: "self_harm",
        abuseType: "none",
        abuseSource: "none",
      };
      saveAlertToAdmin(inputText, 98, "RED", forced.reasons, "self_harm", "none", "none");
      setAnalysis(forced);
      setHistory((h) => [...h, forced].slice(-20));
      try {
        saveAnalysis(forced);
      } catch {}
      saveToBackend(forced);
      setInputText("");
      setLoading(false);
      return;
    }

    if (isSchoolAbuseLocal) {
      const forced = {
        riskLevel: "ORANGE",
        score: 85,
        emotion: "humiliated",
        sentiment: "distressed",
        reasons: ["teacher_remark", "public_shaming"],
        advice: getAdvice(t, "ORANGE", "school_emotional_abuse"),
        text: inputText,
        timestamp: new Date().toISOString(),
        id: Date.now(),
        counseling: getCounselingAdvice(inputText, "humiliated", "ORANGE", lang),
        topEmotions: getTopEmotions(inputText),
        voiceTone: voiceData,
        isAI: false,
        isSafetyNet: true,
        category: "school_emotional_abuse",
        abuseType: "school_emotional_abuse",
        abuseSource: "teacher",
      };
      saveAlertToAdmin(
        inputText,
        85,
        "ORANGE",
        forced.reasons,
        "school_emotional_abuse",
        "school_emotional_abuse",
        "teacher"
      );
      setAnalysis(forced);
      setHistory((h) => [...h, forced].slice(-20));
      try {
        saveAnalysis(forced);
      } catch {}
      saveToBackend(forced);
      setInputText("");
      setLoading(false);
      return;
    }

    let result;
    let alreadySavedServerSide = false; // NEW - see the fix note below

    try {
      const res = await fetch(`${API}/analyze`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: token ? `Bearer ${token}` : "",
        },
        body: JSON.stringify({
          text: inputText,
          message: inputText,
          userId: user?._id || user?.id || localStorage.getItem("userId") || `user_${Date.now()}`,
          userEmail: user?.email,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        // FIX: /api/analyze already saves RED/ORANGE server-side (see
        // backend utils/saveAnalysis.js, called from inside that route).
        // Previously this file ALSO called saveToBackend()/saveAlertToAdmin()
        // below for every result regardless of source, which meant a
        // message that went through this branch got saved TWICE - once by
        // the backend automatically, once again by this file explicitly.
        // Marking it here so we skip the redundant client-side save later.
        alreadySavedServerSide = true;

        let riskUpper = (data.risk || data.riskLevel || "GREEN").toUpperCase();
        const confidence = data.confidence || data.score || 75;
        if (confidence < 60 && riskUpper === "RED") {
          riskUpper = "ORANGE";
          console.log("Low confidence RED downgraded to ORANGE");
        }
        let fixedSentiment = "positive";
        if (riskUpper === "RED") fixedSentiment = "needs support";
        else if (riskUpper === "ORANGE") fixedSentiment = "distressed";
        else fixedSentiment = "positive";

        let backendAdvice = data.reply || data.reason || "";
        if (!backendAdvice || backendAdvice.toLowerCase().includes("error")) {
          backendAdvice = getAdvice(t, riskUpper, data.category || data.abuseType);
        }

        result = {
          riskLevel: riskUpper,
          score: data.score || 50,
          emotion:
            data.emotion ||
            (riskUpper === "GREEN"
              ? "neutral"
              : data.category === "school_emotional_abuse"
                ? "humiliated"
                : "stressed"),
          sentiment: fixedSentiment,
          reasons: (data.triggers || data.reasons || ["general"]).filter((t) => t !== "error"),
          advice: backendAdvice,
          source: data.isAI ? "gemini-backend" : "backend-safety",
          confidence: confidence,
          isAI: data.isAI !== false,
          category:
            data.category ||
            (data.abuseType?.includes("school")
              ? "school_emotional_abuse"
              : data.triggers?.includes("emotional_abuse")
                ? "emotional_abuse"
                : "general"),
          abuseType: data.abuseType || data.category || "none",
          abuseSource:
            data.abuseSource || (data.category === "school_emotional_abuse" ? "teacher" : "none"),
        };
      } else {
        throw new Error("backend failed");
      }
    } catch (e) {
      console.warn("Backend analyze failed:", e.message);

      try {
        const g = await analyzeWithGemini(inputText, voiceData);
        // FIX: analyzeWithGemini() talks to /api/chat, and that route runs
        // saveAnalysis() itself - so reaching it already wrote the Entry
        // (and, for school abuse, the Alert). Without this line the code
        // below still ran saveToBackend() -> /data/save and
        // saveAlertToAdmin() -> /alerts/red, storing the SAME disclosure a
        // second time. Every RED/ORANGE check-in that fell through to this
        // fallback path (i.e. any time /api/analyze was cold-starting or
        // rate limited) was counted twice in the student's own history, in
        // the admin panel, and by the early-warning rule that escalates on
        // repeated flags - so a single message could look like a pattern.
        if (g.savedServerSide) alreadySavedServerSide = true;
        const lvl = (g.level || "GREEN").toUpperCase();
        result = {
          riskLevel: lvl,
          score: g.score || 75,
          emotion: g.emotion || "neutral",
          sentiment:
            lvl === "RED"
              ? "needs support"
              : lvl === "ORANGE"
                ? "distressed"
                : g.sentiment || "neutral",
          reasons: (g.reasons || ["general"]).filter((t) => t !== "error"),
          advice: g.advice || getAdvice(t, lvl, "general"),
          source: "gemini-frontend",
          category: "general",
          abuseType: "none",
          abuseSource: "none",
          confidence: 70,
        };
      } catch {
        const f = analyzeRisk(inputText);
        const positiveWords = ["happy", "great", "good", "awesome", "joy", "excited", "love"];
        const hasPositive = positiveWords.some((w) => lower.includes(w));
        const hasNegative = [
          "sad",
          "depressed",
          "anxious",
          "alone",
          "tired",
          "upset",
          "angry",
          "hate",
          "lonely",
        ].some((w) => lower.includes(w));

        // FIX: the two keyword branches below used to ignore `f` entirely,
        // so when the backend was down a message like "I'm so happy I
        // finally decided to end things" hit the positive-keywords branch
        // and came back GREEN even though analyzeRisk() scored it RED.
        // The keyword heuristic may only *lower* risk when the local
        // analyzer also sees nothing - never override a RED/ORANGE it found.
        const localLevel = (f.riskLevel || f.level || "GREEN").toUpperCase();
        const localSaysRisk = localLevel === "RED" || localLevel === "ORANGE";

        if (hasPositive && !hasNegative && !localSaysRisk) {
          result = {
            riskLevel: "GREEN",
            score: 82,
            emotion: "happy",
            sentiment: "positive",
            reasons: ["positive keywords detected"],
            advice: getAdvice(t, "GREEN", "general"),
            source: "fallback-positive",
            category: "general",
            abuseType: "none",
            abuseSource: "none",
            confidence: 65,
          };
        } else if (hasPositive && hasNegative && !localSaysRisk) {
          result = {
            riskLevel: "ORANGE",
            score: 55,
            emotion: "mixed",
            sentiment: "mixed - needs attention",
            reasons: ["mixed emotions detected"],
            advice: getAdvice(t, "ORANGE", "general"),
            source: "fallback-mixed",
            category: "general",
            abuseType: "none",
            abuseSource: "none",
            confidence: 60,
          };
        } else {
          const lvl = (f.riskLevel || f.level || "ORANGE").toUpperCase();
          result = {
            ...f,
            riskLevel: lvl,
            sentiment:
              lvl === "RED" ? "needs support" : lvl === "ORANGE" ? "distressed" : "positive",
            reasons: ["general"],
            advice: getAdvice(t, lvl, "general"),
            source: "fallback",
            category: "general",
            abuseType: "none",
            abuseSource: "none",
            confidence: 50,
          };
        }
      }
    }

    if (!alreadySavedServerSide) {
      if (result.riskLevel === "RED" || result.riskLevel === "ORANGE") {
        saveAlertToAdmin(
          inputText,
          result.score,
          result.riskLevel,
          result.reasons,
          result.category,
          result.abuseType,
          result.abuseSource
        );
      }
    }

    const withTime = {
      ...result,
      counseling: getCounselingAdvice(inputText, result.emotion, result.riskLevel, lang),
      topEmotions: getTopEmotions(inputText),
      voiceTone: voiceData,
      timestamp: new Date().toISOString(),
      id: Date.now(),
      text: inputText,
    };

    setAnalysis(withTime);
    setHistory((h) => {
      const newH = [...h, withTime].slice(-20);
      try {
        localStorage.setItem("emovra_history", JSON.stringify(newH));
      } catch {}
      return newH;
    });
    try {
      saveAnalysis(withTime);
    } catch {}
    if (!alreadySavedServerSide) {
      saveToBackend(withTime);
    }
    setInputText("");
    setLoading(false);
  }

  if (!user) {
    return (
      <>
        <Auth onAuth={setUser} onLogin={setUser} />
        <LegalCookieBanner />
      </>
    );
  }

  // TEMPORARILY DISABLED (see mailer.js / server logs) - verification
  // emails currently can't reliably reach anyone but the sender, since
  // Brevo + a free Gmail sender address gets rejected by Gmail's own
  // anti-spoofing protections. Blocking signup behind a step that can't
  // structurally complete right now would lock every real user out.
  // Re-enable by changing this back to `if (!emailVerified)` once a real
  // domain is authenticated with Brevo - everything else (the gate UI,
  // send/confirm functions, backend routes) is untouched and ready to go.
  if (false && !emailVerified) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "var(--bg)",
          color: "var(--text)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 20,
        }}
      >
        <div
          style={{
            maxWidth: 420,
            width: "100%",
            background: "var(--card-bg, var(--surface))",
            borderRadius: 20,
            padding: 32,
            border: "1px solid var(--border)",
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: 44 }}>📧</div>
          <h2 style={{ color: "var(--text-h)", marginTop: 10 }}>{t("verify.title")}</h2>
          <p style={{ fontSize: 13, opacity: 0.7, marginTop: 8, lineHeight: 1.6 }}>
            {t("verify.intro")} <b>{user.email}</b>.
          </p>

          {!verifyOpen ? (
            <button
              onClick={resendVerifyEmail}
              disabled={verifyLoading}
              style={{
                marginTop: 20,
                padding: "10px 24px",
                borderRadius: 999,
                border: "none",
                background: "var(--accent)",
                color: "#000",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {verifyLoading ? t("verify.sending") : t("verify.send")}
            </button>
          ) : (
            <div style={{ marginTop: 20, textAlign: "left" }}>
              <div style={{ fontSize: 12, color: "var(--text-h)", marginBottom: 4 }}>
                {verifyMsg}
              </div>
              <div style={{ fontSize: 11, opacity: 0.6, marginBottom: 12 }}>
                {t("verify.spam")}
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <input
                  value={verifyCode}
                  onChange={(e) => setVerifyCode(e.target.value)}
                  placeholder={t("verify.placeholder")}
                  style={{
                    flex: 1,
                    minWidth: 140,
                    padding: "10px 12px",
                    borderRadius: 8,
                    border: "0.5px solid color-mix(in srgb, var(--accent-ink) 24%, transparent)",
                    background: "var(--surface)",
                    color: "var(--text)",
                  }}
                />
                <button
                  onClick={confirmVerifyEmail}
                  disabled={verifyLoading}
                  style={{
                    padding: "10px 18px",
                    borderRadius: 8,
                    background: "#22c55e",
                    color: "#000",
                    fontWeight: 700,
                    border: "none",
                    cursor: "pointer",
                    fontSize: 13,
                  }}
                >
                  {t("verify.confirm")}
                </button>
              </div>
              <button
                onClick={resendVerifyEmail}
                disabled={verifyLoading}
                style={{
                  marginTop: 10,
                  padding: "8px 12px",
                  borderRadius: 8,
                  background: "transparent",
                  border: "1px solid color-mix(in srgb, var(--accent-ink) 24%, transparent)",
                  color: "var(--muted)",
                  cursor: "pointer",
                  fontSize: 11,
                }}
              >
                {t("verify.resend")}
              </button>
            </div>
          )}

          <button
            onClick={handleLogout}
            style={{
              marginTop: 20,
              display: "block",
              width: "100%",
              background: "transparent",
              border: "none",
              color: "var(--muted)",
              cursor: "pointer",
              fontSize: 12,
              textDecoration: "underline",
            }}
          >
            {t("verify.logout")}
          </button>
        </div>
      </div>
    );
  }

  const advice = analysis?.advice || getAdvice(t, analysis?.riskLevel, analysis?.category);
  const counselingArray = Array.isArray(analysis?.counseling) ? analysis.counseling : [];
  const isAdmin = user.role === "admin";

  return (
    <>
      <OnboardingWalkthrough />
      <style>{`
        body{background:var(--bg)!important; color:var(--text)!important}
        button[style*="linear-gradient"], button[style*="#8b5cf6"], button[style*="#7c3aed"], button[style*="#a855f7"]{ background:var(--accent)!important; color:#000!important; border:none!important; }
        button{font-family:Inter,sans-serif}
      `}</style>

      <div
        className={`mg-board mg-look-${look}`}
        style={{
          minHeight: "100vh",
          background: "var(--bg)",
          backgroundImage: "var(--bg-image, none)",
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundAttachment: "fixed",
          color: "var(--text)",
        }}
      >
        <VolunteerBubble raised={look === "cozy"} />
        <div className="mg-header"
          style={{
            position: "sticky",
            top: 0,
            zIndex: 100,
            background: "var(--card-bg)",
            backdropFilter: "blur(20px)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
              padding: "14px 20px",
              maxWidth: 900,
              margin: "0 auto",
              borderBottom: "0.5px solid color-mix(in srgb, var(--accent-ink) 18%, transparent)",
            }}
          >
            <div
              onClick={() => navigate("/")}
              style={{
                fontWeight: 800,
                fontSize: 18,
                color: "var(--text-h)",
                letterSpacing: "0.15em",
                cursor: "pointer",
              }}
            >
              EMOVRA
            </div>
            <div className="mg-header-actions" style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <LanguageToggle style={{ color: "#a78bfa", borderColor: "rgba(167,139,250,0.4)" }} />
              <button
                onClick={() => navigate("/dashboard")}
                style={{
                  padding: "6px 12px",
                  borderRadius: 999,
                  border: "0.5px solid color-mix(in srgb, var(--accent-ink) 36%, transparent)",
                  background: "transparent",
                  color: "var(--text-h)",
                  cursor: "pointer",
                  fontSize: 11,
                  fontWeight: 700,
                }}
              >
                📊 {t("app.dashboardBtn")}
              </button>
              {avatarProfile.avatarType === "custom" && avatarProfile.avatarImage ? (
                <img
                  src={avatarProfile.avatarImage}
                  alt="avatar"
                  style={{ width: 24, height: 24, borderRadius: "50%", objectFit: "cover" }}
                />
              ) : (
                <span style={{ fontSize: 20 }}>{avatarProfile.avatar}</span>
              )}
              <span className="mg-hi" style={{ fontSize: 12, color: "var(--text)", opacity: 0.7 }}>
                {t("app.hiGreeting", { name: user.name })} {isAdmin && "👑"}
              </span>
              {isAdmin && (
                <button
                  onClick={() => navigate("/admin")}
                  style={{
                    padding: "6px 12px",
                    borderRadius: 999,
                    border: "0.5px solid color-mix(in srgb, var(--accent-ink) 36%, transparent)",
                    background: "color-mix(in srgb, var(--accent-ink) 14%, transparent)",
                    color: "var(--text-h)",
                    cursor: "pointer",
                    fontSize: 11,
                    fontWeight: 700,
                  }}
                >
                  {t("app.admin")}
                </button>
              )}
              <button
                onClick={handleLogout}
                style={{
                  padding: "6px 14px",
                  borderRadius: 999,
                  border: "0.5px solid color-mix(in srgb, var(--accent-ink) 36%, transparent)",
                  background: "var(--surface)",
                  color: "var(--text-h)",
                  cursor: "pointer",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                {t("app.logout")}
              </button>
            </div>
          </div>

          <div
            className="mg-tabs"
            style={{
              maxWidth: 900,
              margin: "0 auto",
              padding: "10px 16px 0",
              display: "flex",
              gap: 6,
              flexWrap: "wrap",
            }}
          >
            {TABS.map((tb) => (
              <button
                key={tb.id}
                onClick={() => setTab(tb.id)}
                className="mg-tab-pill"
                style={{
                  padding: "8px 16px 8px 12px",
                  borderRadius: 999,
                  fontSize: 12.5,
                  cursor: "pointer",
                  transform: tab === tb.id ? "rotate(-1.5deg)" : "none",
                  boxShadow: tab === tb.id ? "3px 3px 0 color-mix(in srgb, var(--accent-ink) 30%, transparent)" : "none",
                  border:
                    tab === tb.id ? "1px solid var(--accent)" : "0.5px solid color-mix(in srgb, var(--accent-ink) 24%, transparent)",
                  background: tab === tb.id ? "color-mix(in srgb, var(--accent-ink) 18%, transparent)" : "transparent",
                  color: tab === tb.id ? "var(--text-h)" : "var(--muted)",
                  fontWeight: tab === tb.id ? 700 : 500,
                }}
              >
                <img src={ST(TAB_ICON[tb.id])} alt="" aria-hidden="true" style={{ width: 20, height: 20, objectFit: "contain", marginRight: 6, verticalAlign: "-5px", filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.15))" }} />
                <span className="mg-tab-label">{t(tb.labelKey)}</span>
              </button>
            ))}
          </div>
        </div>

        <style>{`
          .mg-float{animation:mgFloat 5s ease-in-out infinite}
          @keyframes mgFloat{0%,100%{translate:0 0}50%{translate:0 -8px}}
          .mg-side-stickers{position:absolute;inset:0;pointer-events:none}
          .mg-strip-stickers{display:none}
          .mg-tab-pill{transition:transform .15s}
          html:not([data-bg-image="1"]) .mg-board{background-image:radial-gradient(color-mix(in srgb, var(--accent-ink) 22%, transparent) 1.2px, transparent 1.3px)!important;background-size:22px 22px!important}
          .mg-tab-pill:hover{transform:rotate(-2deg) translateY(-1px)}
          @media (max-width:1100px){.mg-side-stickers{display:none}.mg-strip-stickers{display:flex;justify-content:center;gap:14px;margin:-4px 0 14px}}
          @media (prefers-reduced-motion:reduce){.mg-float{animation:none}.mg-tab-pill{transition:none}}
          @media (max-width:480px){.mg-hi{display:none}.mg-header-actions{gap:6px!important}}
          /* Basic follows the student's theme: the bar uses the page colour, cards use their card colour. */
          .mg-look-basic .mg-header{background:var(--bg)!important}
          .mg-look-basic .mg-header button:not(.mg-tab-pill){background:var(--card-bg)!important}
          .mg-look-basic .mg-btn-speak,.mg-look-basic .mg-btn-clear{background:var(--card-bg)!important;border:1.5px solid color-mix(in srgb, var(--accent-ink) 45%, transparent)!important;color:var(--text-h)!important}

          /* The top bar takes each look's own background, so the tabs sit on the page instead of a white strip. */
          .mg-look-journal .mg-header{background:#4F6B45!important;--text:#E9E4BF;--text-h:#FFFDF6;--muted:#CCCEB0;--accent-ink:#E9E4BF}
          .mg-look-cozy .mg-header{background:#E9E4BF!important}
          .mg-look-journal .mg-header button:not(.mg-tab-pill){background:rgba(255,253,246,.1)!important;color:#FFFDF6!important;border-color:rgba(233,228,191,.5)!important}
          /* No white boxes in the themed looks: each one tints its cards, typing box and buttons. */
          .mg-look-journal .mg-main{--card-bg:#FFFDF6;--surface:#F7F1D3}
          .mg-look-journal .mg-main div[style*="var(--card-bg)"]{border:1.5px dashed #CCCEB0!important;box-shadow:none!important}
          .mg-look-journal .mg-btn-speak,.mg-look-journal .mg-btn-clear{background:transparent!important;border:1.5px solid #4F6B45!important;color:#2F3A2C!important}
          .mg-look-cozy .mg-main{background:#FFFDF6!important;--card-bg:#F6F0D2;--surface:#FBEDE0}
          .mg-look-cozy .mg-btn-speak{background:#B5C0A2!important;border:1.5px solid #4F6B45!important;color:#2F3A2C!important}
          .mg-look-cozy .mg-btn-clear{background:transparent!important;border:1.5px solid #4F6B45!important;color:#2F3A2C!important}
          .mg-look-cozy .mg-header button:not(.mg-tab-pill){background:#FFF8E6!important}
          .mg-look-pinboard .mg-main{--card-bg:#FBF3D5;--surface:#FFFBEA}
          .mg-look-pinboard .mg-main::before{background:#FBF3D5!important}
          .mg-look-pinboard .mg-main{padding-top:30px!important}
          .mg-look-pinboard .mg-main div[style*="var(--card-bg)"]{border:none!important;box-shadow:none!important;padding:4px 26px 0!important}
          .mg-look-pinboard .mg-main h3{font-size:1.75em!important;margin:0 0 14px!important}
          .mg-look-pinboard .mg-main textarea{background-color:#FFFBEA!important;background-image:repeating-linear-gradient(transparent 0 31px,#e6dcc0 31px 32px)!important;background-attachment:local!important;line-height:32px!important;padding:2px 14px!important;border:1px solid #eadfbf!important;border-radius:4px!important}
          .mg-look-pinboard .mg-btn-row{justify-content:space-between;align-items:center;flex-wrap:wrap;margin-top:18px!important}
          .mg-look-pinboard .mg-btn-speak{order:1}.mg-look-pinboard .mg-btn-clear{order:2;margin-right:auto}
          .mg-look-pinboard .mg-btn-analyze{order:3;padding:12px 26px!important;font-size:15px!important;transform:rotate(-2deg);box-shadow:2px 3px 0 #2F3A2C!important}
          .mg-look-pinboard .mg-btn-speak,.mg-look-pinboard .mg-btn-clear{padding:9px 16px!important;font-size:13px!important}
          @media (max-width:520px){.mg-look-pinboard .mg-btn-analyze{flex-basis:100%;margin-top:4px;transform:rotate(-1deg)}.mg-look-pinboard .mg-main div[style*="var(--card-bg)"]{padding:4px 12px 0!important}.mg-look-pinboard .mg-main h3{font-size:1.5em!important;line-height:1.2}}
          .mg-look-pinboard .mg-btn-speak,.mg-look-pinboard .mg-btn-clear{border:none!important;border-radius:3px!important;box-shadow:1px 2px 0 rgba(0,0,0,.18)!important;color:#2F3A2C!important}
          .mg-look-pinboard .mg-btn-speak{background:#E7CFB8!important;transform:rotate(-1.5deg)}
          .mg-look-pinboard .mg-btn-clear{background:#D9BF96!important;transform:rotate(1.5deg)}
          /* Pinboard top: one calm strip of kraft paper above the cork, tabs as straight paper labels. */
          .mg-look-pinboard .mg-header{background-color:#C9A77C!important;background-image:radial-gradient(rgba(90,60,30,.25) 1px,transparent 1.5px),radial-gradient(rgba(255,240,210,.25) 1px,transparent 1.5px)!important;background-size:9px 9px,13px 13px!important;background-position:0 0,4px 6px!important;border-bottom:none!important;box-shadow:none!important;--text-h:#2F3A2C;--text:#2F3A2C;--accent-ink:#2F3A2C}
          .mg-look-pinboard .mg-header > div:first-child{border-bottom-color:rgba(47,58,44,.18)!important}
          .mg-look-pinboard .mg-hi{color:#2F3A2C!important;opacity:.85!important}
          .mg-look-pinboard .mg-header button:not(.mg-tab-pill){background:#FFFDF6!important;border:1px solid rgba(47,58,44,.25)!important;border-radius:999px!important}
          .mg-look-pinboard .mg-tab-pill{border-radius:6px 6px 2px 2px!important;border:none!important;background:#FFFDF6!important;color:#2F3A2C!important;box-shadow:0 2px 0 rgba(0,0,0,.12)!important;transform:none!important}
          .mg-look-pinboard .mg-tab-pill[style*="rotate(-1.5deg)"]{background:#F2B48C!important;box-shadow:0 2px 0 #B8956A!important;font-weight:800!important}
          /* ---------- Journal: an open diary ---------- */
          html:not([data-bg-image="1"]) .mg-board.mg-look-journal{background-color:#4F6B45!important;background-image:radial-gradient(rgba(255,255,255,.07) 1px,transparent 1.2px)!important;background-size:18px 18px!important}
          .mg-look-journal .mg-tabs{gap:4px!important;align-items:flex-end;max-width:752px!important}
          .mg-look-journal .mg-tab-pill{border-radius:14px 14px 0 0!important;border:none!important;box-shadow:none!important;transform:none!important;padding:10px 14px 14px!important;color:#2F3A2C!important;opacity:.82}
          .mg-look-journal .mg-tab-pill:nth-child(1){background:#F2B48C!important}.mg-look-journal .mg-tab-pill:nth-child(2){background:#B5C0A2!important}.mg-look-journal .mg-tab-pill:nth-child(3){background:#E7CFB8!important}.mg-look-journal .mg-tab-pill:nth-child(4){background:#CCCEB0!important}.mg-look-journal .mg-tab-pill:nth-child(5){background:#E9E4BF!important}
          .mg-look-journal .mg-tab-pill[style*="rotate(-1.5deg)"]{opacity:1;padding-top:14px!important;font-weight:800!important}
          .mg-look-journal .mg-main{background:#FFFDF6;border-radius:4px 18px 18px 18px;padding:46px 26px 30px 58px!important;box-shadow:0 26px 50px rgba(0,0,0,.35);background-image:linear-gradient(90deg,transparent 40px,#f2b8b0 40px,#f2b8b0 42px,transparent 42px),repeating-linear-gradient(#FFFDF6 0 35px,#e3e8ef 35px 36px);color:#2F3A2C;--text:#2F3A2C;--text-h:#2F3A2C;--muted:#6b7363}
          .mg-look-journal .mg-main h1,.mg-look-journal .mg-main h2,.mg-look-journal .mg-main h3{font-family:'Instrument Serif',Georgia,serif!important;font-style:italic;font-weight:400!important;letter-spacing:0}
          .mg-look-journal .mg-main textarea{background:transparent!important}
          .mg-look-journal .mg-side-stickers{inset:-10px -40px}

          /* ---------- Cozy: big friendly cards ---------- */
          html:not([data-bg-image="1"]) .mg-board.mg-look-cozy{background-color:#E9E4BF!important;background-image:none!important}
          .mg-look-cozy .mg-tab-pill{border-radius:18px!important;padding:10px 16px 10px 12px!important;font-size:13px!important;background:#FFFDF6!important;border:none!important;box-shadow:0 3px 0 #B5C0A2!important;transform:none!important}
          .mg-look-cozy .mg-tab-pill[style*="rotate(-1.5deg)"]{background:#4F6B45!important;color:#FFFDF6!important;box-shadow:0 3px 0 #2F3A2C!important}
          .mg-look-cozy .mg-main{background:#fff;border-radius:34px;padding:30px 26px!important;box-shadow:0 10px 0 #B5C0A2;--card-bg:#FFFDF6}
          .mg-look-cozy .mg-main h1,.mg-look-cozy .mg-main h2,.mg-look-cozy .mg-main h3{font-family:'Instrument Serif',Georgia,serif!important;font-weight:400!important;font-size:1.45em}
          .mg-look-cozy .mg-main button{border-radius:999px}
          @media (max-width:700px){
            .mg-look-cozy .mg-header{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
            .mg-look-cozy .mg-tabs{position:fixed;left:10px;right:10px;bottom:10px;z-index:50;max-width:none!important;margin:0!important;padding:8px!important;background:#4F6B45;border-radius:24px;flex-wrap:nowrap!important;justify-content:space-around;box-shadow:0 8px 24px rgba(0,0,0,.25)}
            .mg-look-cozy .mg-tab-pill{flex-direction:column;display:flex!important;align-items:center;gap:2px;padding:6px 4px!important;font-size:10px!important;background:transparent!important;color:#E9E4BF!important;box-shadow:none!important;min-width:0;flex:1}
            .mg-look-cozy .mg-tab-pill img{margin:0!important;width:24px!important;height:24px!important}
            .mg-look-cozy .mg-tab-pill[style*="rotate(-1.5deg)"]{background:#E9E4BF!important;color:#2F3A2C!important}
            .mg-look-cozy .mg-tab-label{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
            .mg-look-cozy .mg-main{margin-bottom:110px!important;border-radius:28px;padding:22px 16px!important}
          }

          /* ---------- Pinboard: notes on a corkboard ---------- */
          html:not([data-bg-image="1"]) .mg-board.mg-look-pinboard{background-color:#C9A77C!important;background-image:radial-gradient(rgba(90,60,30,.25) 1px,transparent 1.5px),radial-gradient(rgba(255,240,210,.25) 1px,transparent 1.5px)!important;background-size:9px 9px,13px 13px!important;background-position:0 0,4px 6px!important}
          .mg-look-pinboard .mg-main{isolation:isolate;padding:40px 28px 30px!important;color:#2F3A2C;--text:#2F3A2C;--text-h:#2F3A2C;--muted:#6b7363}
          .mg-look-pinboard .mg-main::before{content:"";position:absolute;inset:0 16px;background:#FFFDF6;box-shadow:4px 10px 20px rgba(0,0,0,.28);transform:rotate(-.6deg);z-index:-1}
          .mg-look-pinboard .mg-main h1,.mg-look-pinboard .mg-main h2,.mg-look-pinboard .mg-main h3{font-family:'Instrument Serif',Georgia,serif!important;font-style:italic;font-weight:400!important}
          @media (max-width:700px){.mg-look-journal .mg-main{padding:40px 14px 24px 34px!important;background-image:linear-gradient(90deg,transparent 22px,#f2b8b0 22px,#f2b8b0 24px,transparent 24px),repeating-linear-gradient(#FFFDF6 0 35px,#e3e8ef 35px 36px)}.mg-look-journal .mg-tab-pill{padding:8px 8px 12px!important;font-size:11px!important}.mg-look-pinboard .mg-main{padding:34px 16px 24px!important}}
        `}</style>
        <main id="main-content" className="mg-main" style={{ maxWidth: 720, margin: "26px auto 18px", padding: "0 16px", position: "relative" }}>
          <TabStickers tab={tab} />
          <img className="mg-pin" src={ST(TAB_PIN[tab])} alt="" aria-hidden="true" style={{ position: "absolute", top: -20, right: 30, width: 34, transform: "rotate(-12deg)", filter: "drop-shadow(0 4px 4px rgba(47,58,44,0.3))", zIndex: 5, pointerEvents: "none" }} />
          {tab === "checkin" && (
            <>
              {/* Day-after check-back for a RED disclosure. Renders nothing
                  unless one is actually due, so it costs a single request
                  and is invisible to everyone else. Placed above the
                  composer on purpose: it should be the first thing seen,
                  not something found after scrolling. */}
              {/* The session-expired banner. Deliberately NOT an auto
                  logout: a student may have just written something serious
                  and is reading their risk card - yanking them to a login
                  screen at that moment is the wrong trade. Their result and
                  helplines stay on screen; this tells them the truth about
                  what was saved and lets them choose when to sign back in. */}
              {sessionExpired && (
                <div
                  role="alert"
                  style={{
                    background: "rgba(220,38,38,0.08)", border: "1px solid rgba(220,38,38,0.5)",
                    borderRadius: 14, padding: "16px 18px", marginBottom: 18,
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{t("session.expiredTitle")}</div>
                  <p style={{ fontSize: 13, opacity: 0.85, margin: "6px 0 12px", lineHeight: 1.6 }}>
                    {pendingSaves > 0
                      ? t("session.expiredQueued", { n: pendingSaves })
                      : t("session.expiredBody")}
                  </p>
                  <button
                    onClick={() => {
                      localStorage.removeItem("token");
                      localStorage.removeItem("user");
                      setUser(null);
                    }}
                    style={{
                      background: "var(--accent)", color: "#000", border: "none",
                      padding: "9px 18px", borderRadius: 999, fontWeight: 700,
                      fontSize: 13, cursor: "pointer",
                    }}
                  >
                    {t("session.signInAgain")}
                  </button>
                </div>
              )}
              <FollowUpCard />
              <div
                style={{
                  padding: 20,
                  borderRadius: 16,
                  border: "0.5px solid color-mix(in srgb, var(--accent-ink) 22%, transparent)",
                  background: "var(--card-bg)",
                }}
              >
                <h3 style={{ margin: "0 0 12px 0", color: "var(--text)" }}>
                  {t("checkin.howAreYouFeeling")}
                </h3>
                <textarea
                  rows={5}
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleAnalyze();
                    }
                  }}
                  placeholder={t("checkin.placeholder")}
                  style={{
                    width: "100%",
                    padding: 14,
                    borderRadius: 12,
                    border: "0.5px solid color-mix(in srgb, var(--accent-ink) 22%, transparent)",
                    background: "var(--surface)",
                    color: "var(--text)",
                    outline: "none",
                  }}
                />
                <div className="mg-btn-row"
                  style={{
                    display: "flex",
                    gap: 10,
                    marginTop: 14,
                    flexWrap: "wrap",
                    alignItems: "center",
                  }}
                >
                  <button className="mg-btn-analyze"
                    onClick={handleAnalyze}
                    disabled={loading}
                    style={{
                      padding: "10px 18px",
                      borderRadius: 999,
                      border: "none",
                      background: "var(--accent)",
                      color: "#000",
                      fontWeight: 800,
                      cursor: loading ? "default" : "pointer",
                      fontSize: 12,
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
                    {loading && (
                      <span
                        style={{
                          width: 12,
                          height: 12,
                          border: "2px solid rgba(0,0,0,0.25)",
                          borderTopColor: "#000",
                          borderRadius: "50%",
                          display: "inline-block",
                          animation: "emovra-spin 0.7s linear infinite",
                        }}
                      />
                    )}
                    {loading ? t("checkin.analyzing") : `✨ ${t("checkin.analyze")}`}
                  </button>
                  {loading && (
                    <span style={{ fontSize: 11, opacity: 0.5 }}>{t("checkin.takesTime")}</span>
                  )}
                  <button className="mg-btn-speak"
                    onClick={() => (listening ? stopListening() : startListening())}
                    style={{
                      padding: "10px 18px",
                      borderRadius: 999,
                      border: "0.5px solid color-mix(in srgb, var(--accent-ink) 36%, transparent)",
                      background: "transparent",
                      color: "var(--text-h)",
                      cursor: "pointer",
                      fontSize: 12,
                    }}
                  >
                    🎙 {listening ? t("checkin.stop") : t("checkin.speak")}
                  </button>
                  <button className="mg-btn-clear"
                    onClick={() => {
                      setInputText("");
                      setAnalysis(null);
                    }}
                    style={{
                      padding: "10px 18px",
                      borderRadius: 999,
                      border: "0.5px solid color-mix(in srgb, var(--text) 12%, transparent)",
                      background: "transparent",
                      color: "var(--muted)",
                      cursor: "pointer",
                      fontSize: 12,
                    }}
                  >
                    {t("checkin.clear")}
                  </button>
                </div>
                {micError && (
                  <div
                    style={{
                      background: "#fee2e2",
                      color: "#991b1b",
                      padding: 8,
                      borderRadius: 8,
                      fontSize: 12,
                      marginTop: 10,
                    }}
                  >
                    {micError}
                  </div>
                )}
              </div>

              {analysis && (
                <div style={{ marginTop: 16 }}>
                  <div
                    style={{
                      background: "var(--card-bg)",
                      border: "0.5px solid color-mix(in srgb, var(--accent-ink) 18%, transparent)",
                      borderRadius: 12,
                      padding: 8,
                    }}
                  >
                    <RiskCard
                      analysis={analysis}
                      text={analysis.text}
                      userName={user.name}
                      emergencyPhone={user.emergencyPhone}
                      emergencyCountryCode={user.countryCode}
                      safetyPlan={safetyPlan}
                    />
                    <Suspense fallback={<Loader />}>
                      <MoodChart history={history.length ? history : [analysis]} />
                    </Suspense>
                  </div>
                  <div
                    style={{
                      marginTop: 12,
                      padding: 14,
                      border: "0.5px solid color-mix(in srgb, var(--accent-ink) 22%, transparent)",
                      borderRadius: 12,
                      background: "var(--card-bg)",
                      color: "var(--text)",
                      fontSize: 13,
                    }}
                  >
                    <b style={{ color: "var(--text-h)" }}>{t("checkin.adviceLabel")}</b> {advice}
                  </div>
                  {counselingArray.length > 0 && (
                    <div style={{ marginTop: 12 }}>
                      <h4 style={{ color: "var(--text-h)" }}>{t("checkin.solutions")}</h4>
                      {counselingArray.map((c, i) => (
                        <div
                          key={i}
                          style={{
                            padding: 12,
                            border: "0.5px solid color-mix(in srgb, var(--accent-ink) 18%, transparent)",
                            background: "var(--card-bg)",
                            borderRadius: 10,
                            marginTop: 8,
                            fontSize: 13,
                          }}
                        >
                          <b style={{ color: "var(--text-h)" }}>{c.technique}</b>
                          <p style={{ margin: "6px 0 0 0", color: "var(--muted)" }}>
                            {c.advice}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {tab === "voice-mood" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <Suspense fallback={<Loader />}>
                <VoiceToneAnalyzer token={token} onResult={setVoiceData} />
                <MoodTracker />
              </Suspense>
            </div>
          )}

          {tab === "journal" && (
            <Suspense fallback={<Loader />}>
              <Journal />
            </Suspense>
          )}

          {tab === "wellness" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <Suspense fallback={<Loader />}>
                <GroundingExercises />
                <TeleManas />
              </Suspense>
            </div>
          )}

          {tab === "chat" && (
            <Suspense fallback={<Loader />}>
              <Chatbot />
            </Suspense>
          )}

          <div
            style={{
              marginTop: 20,
              padding: "16px",
              textAlign: "center",
              fontSize: "11px",
              color: "var(--muted)",
              borderTop: "0.5px solid color-mix(in srgb, var(--accent-ink) 14%, transparent)",
            }}
          >
            <span style={{ color: "var(--text-h)", letterSpacing: "0.15em", fontWeight: 700 }}>
              EMOVRA
            </span>{" "}
            - {t("checkin.footerDisclaimer")}
          </div>
        </main>
        <LegalCookieBanner />
      </div>
    </>
  );
}
