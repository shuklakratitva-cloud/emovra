import { useEffect, useRef, useState } from "react";
import { useLanguage } from "../i18n/LanguageContext.jsx";

// Tap any decorative sticker on the site: a short calming line appears and,
// unless sounds are off, a gentle 5-second sound plays. The same sticker then
// rests 5 seconds after its sound before it plays again; a different sticker
// plays straight away and gently fades out the one before it.
// Pins, clips, tape and stickers inside buttons or links are left alone so
// they never get in the way of real clicks.

const LINES = {
  en: [
    "Breathe in slowly. You're allowed to take up space.",
    "One small step today is still a step.",
    "Your feelings are visitors. Let them come and go.",
    "You don't have to have it all figured out right now.",
    "Rest is not a reward. It's something you need.",
    "Be as kind to yourself as you are to your best friend.",
    "This moment is hard, and you are still here. That counts.",
    "Drink some water, roll your shoulders, unclench your jaw.",
    "Progress isn't loud. Sometimes it's just getting through the day.",
    "You are more than your marks, your mistakes, or your bad days.",
    "Slow down. The world can wait for one deep breath.",
    "It's okay to ask for help. That's what people are for.",
    "Notice three things around you. You're here, right now.",
    "Some days you bloom, some days you rest. Both are growing.",
    "You've survived every hard day so far.",
    "Little by little is still forward.",
  ],
  hi: [
    "धीरे से सांस लें। आपको अपनी जगह लेने का हक़ है।",
    "आज का एक छोटा कदम भी एक कदम ही है।",
    "आपकी भावनाएं मेहमान हैं। उन्हें आने-जाने दें।",
    "अभी सब कुछ समझ में आना ज़रूरी नहीं है।",
    "आराम कोई इनाम नहीं, आपकी ज़रूरत है।",
    "खुद से उतने ही प्यार से बात करें, जितना अपने सबसे अच्छे दोस्त से।",
    "यह पल मुश्किल है, और आप फिर भी यहां हैं। यह मायने रखता है।",
    "थोड़ा पानी पिएं, कंधे ढीले करें, जबड़ा आराम से छोड़ें।",
    "तरक्की हमेशा शोर नहीं करती। कभी-कभी बस दिन निकाल लेना ही काफ़ी है।",
    "आप अपने नंबरों, गलतियों या बुरे दिनों से कहीं ज़्यादा हैं।",
    "धीमे हो जाइए। दुनिया एक गहरी सांस तक इंतज़ार कर सकती है।",
    "मदद मांगना ठीक है। लोग इसीलिए तो होते हैं।",
    "अपने आसपास की तीन चीज़ें देखें। आप यहीं हैं, अभी।",
    "किसी दिन आप खिलते हैं, किसी दिन आराम करते हैं। दोनों में बढ़ना है।",
    "आप अब तक हर मुश्किल दिन से निकले हैं।",
    "थोड़ा-थोड़ा करके भी आगे ही बढ़ते हैं।",
  ],
};

const UI = {
  en: { soundOn: "🔔 Sound on", soundOff: "🔕 Sound off", resting: "Sound resting…" },
  hi: { soundOn: "🔔 आवाज़ चालू", soundOff: "🔕 आवाज़ बंद", resting: "आवाज़ आराम कर रही है…" },
};

const SOUND_SECONDS = 5;
const COOLDOWN_SECONDS = 5;
const SKIP = /-pin\.|-clip\.|tape\.|clothespin\./;

// ---------- five gentle sounds, made in the browser (no audio files) ----------
let current = null; // the sound playing now, so a new one can fade it out
function out(ctx, volume = 0.18) {
  if (current) {
    try { current.gain.cancelScheduledValues(ctx.currentTime); current.gain.setTargetAtTime(0, ctx.currentTime, 0.08); } catch { /* already gone */ }
  }
  const g = ctx.createGain();
  current = g;
  g.gain.setValueAtTime(0, ctx.currentTime);
  g.gain.linearRampToValueAtTime(volume, ctx.currentTime + 0.4);
  g.gain.setValueAtTime(volume, ctx.currentTime + SOUND_SECONDS - 1.2);
  g.gain.linearRampToValueAtTime(0, ctx.currentTime + SOUND_SECONDS);
  g.connect(ctx.destination);
  return g;
}
function tone(ctx, dest, freq, start, dur, type = "sine", peak = 0.5) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, ctx.currentTime + start);
  g.gain.linearRampToValueAtTime(peak, ctx.currentTime + start + 0.02);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + dur);
  o.connect(g).connect(dest);
  o.start(ctx.currentTime + start);
  o.stop(ctx.currentTime + start + dur + 0.05);
}
function noise(ctx) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * SOUND_SECONDS, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  return src;
}
const SOUNDS = [
  // wind chimes
  (ctx) => {
    const o = out(ctx, 0.16);
    const notes = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
    for (let i = 0; i < 11; i++) tone(ctx, o, notes[Math.floor(Math.random() * notes.length)], 0.2 + i * 0.4 + Math.random() * 0.2, 2.4, "sine", 0.35);
  },
  // singing bowl
  (ctx) => {
    const o = out(ctx, 0.22);
    [[196, 0.5], [392.6, 0.2], [590, 0.12], [786, 0.06]].forEach(([f, p]) => tone(ctx, o, f, 0.1, 4.8, "sine", p));
    [[197.4, 0.25]].forEach(([f, p]) => tone(ctx, o, f, 0.1, 4.8, "sine", p)); // slow shimmer
  },
  // soft rain
  (ctx) => {
    const o = out(ctx, 0.12);
    const n = noise(ctx);
    const f = ctx.createBiquadFilter();
    f.type = "bandpass"; f.frequency.value = 1800; f.Q.value = 0.6;
    n.connect(f).connect(o); n.start();
    for (let i = 0; i < 14; i++) tone(ctx, o, 2400 + Math.random() * 1600, Math.random() * 4.5, 0.08, "sine", 0.08);
  },
  // ocean wave
  (ctx) => {
    const o = out(ctx, 0.2);
    const n = noise(ctx);
    const f = ctx.createBiquadFilter();
    f.type = "lowpass"; f.frequency.value = 500;
    const swell = ctx.createGain();
    swell.gain.setValueAtTime(0.15, ctx.currentTime);
    swell.gain.linearRampToValueAtTime(1, ctx.currentTime + 2.2);
    swell.gain.linearRampToValueAtTime(0.25, ctx.currentTime + 4.8);
    n.connect(f).connect(swell).connect(o); n.start();
  },
  // slow harp
  (ctx) => {
    const o = out(ctx, 0.18);
    [261.63, 329.63, 392, 523.25, 392, 329.63, 440, 523.25].forEach((f, i) => tone(ctx, o, f, 0.15 + i * 0.5, 2.2, "triangle", 0.4));
  },
];

export default function StickerMagic() {
  const { lang } = useLanguage();
  const [line, setLine] = useState(null);
  const [soundOn, setSoundOn] = useState(() => {
    try { return localStorage.getItem("emovra_sticker_sound") !== "off"; } catch { return true; }
  });
  const [resting, setResting] = useState(false);
  const ctxRef = useRef(null);
  const busyUntil = useRef({}); // per sticker: when it may play again
  const lastLine = useRef(-1);
  const lastSound = useRef(-1);
  const hideTimer = useRef(null);
  const soundOnRef = useRef(soundOn);
  const langRef = useRef(lang);
  useEffect(() => { soundOnRef.current = soundOn; }, [soundOn]);
  useEffect(() => { langRef.current = lang; }, [lang]);

  useEffect(() => {
    function playSound(key) {
      const now = Date.now();
      if (now < (busyUntil.current[key] || 0)) { setResting(true); return; }
      setResting(false);
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        if (!ctxRef.current) ctxRef.current = new AC();
        const ctx = ctxRef.current;
        if (ctx.state === "suspended") ctx.resume();
        let i;
        do { i = Math.floor(Math.random() * SOUNDS.length); } while (i === lastSound.current && SOUNDS.length > 1);
        lastSound.current = i;
        SOUNDS[i](ctx);
        busyUntil.current[key] = now + (SOUND_SECONDS + COOLDOWN_SECONDS) * 1000;
      } catch { /* no audio on this device: the line still shows */ }
    }

    function onClick(e) {
      const img = e.target.closest && e.target.closest('img[src*="/stickers/"]');
      if (!img || SKIP.test(img.getAttribute("src") || "") || img.closest("button, a, [role=button]")) return;
      const list = LINES[langRef.current] || LINES.en;
      let i;
      do { i = Math.floor(Math.random() * list.length); } while (i === lastLine.current && list.length > 1);
      lastLine.current = i;
      setLine(i);
      clearTimeout(hideTimer.current);
      hideTimer.current = setTimeout(() => { setLine(null); setResting(false); }, 6000);
      img.animate?.([{ transform: getComputedStyle(img).transform === "none" ? "scale(1)" : getComputedStyle(img).transform }, { transform: "scale(1.12) rotate(-4deg)" }, { transform: getComputedStyle(img).transform === "none" ? "scale(1)" : getComputedStyle(img).transform }], { duration: 380, easing: "ease-out" });
      if (soundOnRef.current) playSound(img.getAttribute("src") + "|" + Math.round(img.getBoundingClientRect().left + window.scrollX) + "," + Math.round(img.getBoundingClientRect().top + window.scrollY));
    }
    document.addEventListener("click", onClick);
    return () => { document.removeEventListener("click", onClick); clearTimeout(hideTimer.current); };
  }, []);

  function toggleSound() {
    const next = !soundOn;
    setSoundOn(next);
    try { localStorage.setItem("emovra_sticker_sound", next ? "on" : "off"); } catch { /* fine */ }
  }

  const list = LINES[lang] || LINES.en;
  const ui = UI[lang] || UI.en;
  return (
    <>
      <style>{`
        img[src*="/stickers/"]:not([src*="-pin."]):not([src*="-clip."]):not([src*="tape."]):not([src*="clothespin."]){pointer-events:auto!important;cursor:pointer}
        button img[src*="/stickers/"], a img[src*="/stickers/"]{cursor:inherit}
        @keyframes sm-pop{from{opacity:0;transform:translate(-50%,12px)}to{opacity:1;transform:translate(-50%,0)}}
      `}</style>
      {line !== null && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: "fixed", left: "50%", bottom: 24, transform: "translateX(-50%)", zIndex: 9999,
            maxWidth: "min(92vw, 460px)", background: "#FFFDF6", color: "#2F3A2C",
            border: "2px solid #2F3A2C", borderRadius: 16, padding: "14px 16px 10px",
            boxShadow: "4px 4px 0 #3A5230", animation: "sm-pop .25s ease-out", fontSize: 15, lineHeight: 1.5,
          }}
        >
          <div style={{ fontFamily: "'Instrument Serif', Georgia, serif", fontStyle: "italic", fontSize: 18 }}>“{list[line % list.length]}”</div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8, gap: 10, fontSize: 12 }}>
            <span style={{ color: "#4b5446", opacity: 0.8 }}>{resting && soundOn ? ui.resting : ""}</span>
            <button onClick={toggleSound} style={{ background: "transparent", border: "1px solid #CCCEB0", borderRadius: 999, padding: "4px 10px", cursor: "pointer", color: "#2F3A2C", fontSize: 12 }}>
              {soundOn ? ui.soundOn : ui.soundOff}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
