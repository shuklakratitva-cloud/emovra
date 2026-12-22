import { useEffect } from "react";
import LegalCookieBanner from "../components/LegalCookieBanner";
import LanguageToggle from "../components/LanguageToggle";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import { SUPPORT_EMAIL } from "../config/contact.js";
import { getAppLook } from "../utils/appLook.js";

const EMOVRA_LOGO = "/emovra-logo.png";

// Emovra palette (Sage, Moss, Pistachio, Butter, Peach) plus a deep sage
// for buttons/headings and a dark ink for text, so everything stays readable.
// Brand colours. Each one is a CSS variable with the brand value as fallback,
// so a logged-out visitor sees the normal Emovra look, and a logged-in student
// sees their own theme (the variables are filled in below from --bg, --accent...).
const C = {
  paper: "var(--lp-paper, #F6F3E1)",
  butter: "var(--lp-butter, #E9E4BF)",
  sage: "var(--lp-sage, #9EB294)",
  moss: "var(--lp-moss, #B5C0A2)",
  pistachio: "var(--lp-pistachio, #CCCEB0)",
  peach: "var(--lp-peach, #E7CFB8)",
  peachBright: "var(--lp-peach-bright, #F2B48C)",
  onPeach: "var(--lp-on-peach, #2F3A2C)",
  deep: "var(--lp-deep, #4F6B45)",
  onDeep: "var(--lp-on-deep, #fff)",
  ink: "var(--lp-ink, #2F3A2C)",
  inkBg: "var(--lp-ink-bg, #2F3A2C)",
  inkSoft: "var(--lp-ink-soft, #5B6656)",
  card: "var(--lp-card, #FFFFFF)",
  header: "var(--lp-header, rgba(246,243,225,0.92))",
  line: "var(--lp-line, rgba(47,58,44,0.12))",
};

// Maps the student's saved theme (set on <html> by initTheme) onto the
// landing page's colours. Only used when someone is logged in and has picked
// a theme other than the default, so the default keeps the exact brand look.
const THEMED_VARS = {
  "--lp-paper": "var(--bg)",
  "--lp-card": "var(--card-bg)",
  "--lp-header": "color-mix(in srgb, var(--bg) 92%, transparent)",
  "--lp-deep": "var(--accent-ink)",
  "--lp-ink": "var(--text)",
  "--lp-ink-soft": "var(--muted)",
  "--lp-ink-bg": "color-mix(in srgb, var(--accent-ink) 55%, #000)",
  "--lp-line": "var(--border)",
  "--lp-pistachio": "var(--border)",
  "--lp-peach-bright": "var(--accent)",
  "--lp-on-peach": "var(--on-accent)",
  "--lp-peach": "color-mix(in srgb, var(--accent) 40%, var(--card-bg))",
  "--lp-butter": "color-mix(in srgb, var(--accent) 22%, var(--card-bg))",
  "--lp-moss": "color-mix(in srgb, var(--accent-ink) 25%, var(--card-bg))",
  "--lp-sage": "color-mix(in srgb, var(--accent-ink) 45%, var(--card-bg))",
};

// 3D stickers from Microsoft's Fluent Emoji (MIT licence, see
// /public/stickers/emoji/LICENSE-fluent-emoji.txt). Files live in /public/stickers/emoji.
const E = (name) => `/stickers/emoji/${name}.webp`;
const CAT = (name) => `/stickers/cats/${name}.webp`;
const MIX = (name) => `/stickers/mix/${name}.webp`;

// Real objects (pins, clips, tape) get a plain shadow, not a white sticker edge.
function Deco({ src, style, rot = 0 }) {
  return (
    <img src={src} alt="" aria-hidden="true" style={{ position: "absolute", pointerEvents: "none", zIndex: 3, transform: `rotate(${rot}deg)`, filter: "drop-shadow(0 4px 5px rgba(47,58,44,0.28))", ...style }} />
  );
}

const HERO_STICKERS = [
  { src: MIX("blue-hibiscus"),   left: "18%", top: "2%",  w: "22%", rot: -12, delay: ".2s"  },
  { src: MIX("pink-hibiscus"),   left: "70%", top: "40%", w: "24%", rot: 14,  delay: ".9s"  },
  { src: MIX("yellow-hibiscus"), left: "56%", top: "74%", w: "18%", rot: 8,   delay: ".5s"  },
  { src: MIX("memories-plate"),  left: "27%", top: "26%", w: "46%", rot: -5,  delay: "0s"   },
  { src: MIX("pink-bow"),        left: "2%",  top: "4%",  w: "20%", rot: -9,  delay: ".7s"  },
  { src: MIX("watercolor-butterfly"), left: "72%", top: "2%",  w: "24%", rot: 8,   delay: "1.3s" },
  { src: MIX("snoopy-hearts"),   left: "3%",  top: "40%", w: "25%", rot: -6,  delay: ".4s"  },
  { src: MIX("smiley-star"),     left: "38%", top: "70%", w: "14%", rot: -10, delay: "1.1s" },
  { src: MIX("blue-heart"),      left: "88%", top: "26%", w: "11%", rot: 12,  delay: "1.7s" },
];

// White die-cut outline plus a soft shadow, so each emoji reads as a sticker.
const STICKER_FILTER = "drop-shadow(0 0 0 #fff) drop-shadow(2px 0 0 #fff) drop-shadow(-2px 0 0 #fff) drop-shadow(0 2px 0 #fff) drop-shadow(0 -2px 0 #fff) drop-shadow(0 6px 10px rgba(47,58,44,0.22))";

function Sticker({ name, src, style, rot = 0, delay = "0s" }) {
  return (
    <div className="em-float" style={{ position: "absolute", animationDelay: delay, ...style }}>
      <img src={src || E(name)} alt="" style={{ width: "100%", height: "auto", display: "block", transform: `rotate(${rot}deg)`, filter: STICKER_FILTER }} />
    </div>
  );
}

const THEMED_CSS = Object.entries(THEMED_VARS).map(([k, v]) => `${k}:${v}`).join(";");

// The "Look" chosen in Settings (Journal, Cozy, Pinboard) also dresses the
// homepage for a logged-in student, the same way it dresses the dashboard.
const A = 'html[data-lp-auth="1"]';
const SERIF_TITLE = "font-family:'Instrument Serif',Georgia,serif;font-style:italic;font-weight:400";
const LOOK_CSS = `
  ${A}[data-lp-look="journal"]{--lp-paper:#3A5230;--lp-header:rgba(58,82,48,.94);--lp-ink:#FFFDF6;--lp-ink-soft:#E9E4BF;--lp-deep:#F2B48C;--lp-on-deep:#2F3A2C;--lp-line:rgba(233,228,191,.25);--lp-butter:#324828;--lp-pistachio:transparent;--lp-peach:rgba(242,180,140,.35);--lp-peach-bright:#F2B48C;--lp-on-peach:#2F3A2C;--lp-card:#FFFDF6;--lp-ink-bg:#24331E}
  ${A}[data-lp-look="journal"] .lp-root{background-image:radial-gradient(rgba(255,255,255,.07) 1px,transparent 1.2px)!important;background-size:18px 18px!important}
  ${A}[data-lp-look="journal"] :is(.landing-card,.lp-tile,.lp-band){--lp-ink:#2F3A2C;--lp-ink-soft:#5B6656;--lp-deep:#3A5230;--lp-on-deep:#fff;--lp-ink-bg:#2F3A2C}
  ${A}[data-lp-look="journal"] .landing-card{border:none!important;border-radius:6px 18px 18px 6px!important;box-shadow:0 14px 28px rgba(0,0,0,.28)!important;background-image:linear-gradient(90deg,rgba(242,180,140,.5) 0 3px,transparent 3px)!important}
  ${A}[data-lp-look="journal"] .lp-band{--lp-sage:#E9E4BF}
  ${A}[data-lp-look="journal"] .lp-tile{--lp-peach:#E7CFB8;--lp-butter:#E9E4BF;--lp-pistachio:#CCCEB0}
  ${A}[data-lp-look="pinboard"] .lp-tile{--lp-butter:#FBF3D5;--lp-pistachio:#FBF3D5}
  ${A}[data-lp-look="journal"] .lp-title{${SERIF_TITLE};font-size:1.3em}
  ${A}[data-lp-look="cozy"]{--lp-paper:#E9E4BF;--lp-header:rgba(233,228,191,.94);--lp-butter:#F6F3E1;--lp-card:#FFFFFF;--lp-deep:#3A5230;--lp-pistachio:transparent}
  ${A}[data-lp-look="cozy"] .landing-card{border:none!important;border-radius:28px!important;box-shadow:0 8px 0 #B5C0A2!important;transform:none!important}
  ${A}[data-lp-look="cozy"] .lp-tile{border-radius:22px!important;box-shadow:0 5px 0 rgba(58,82,48,.18)}
  ${A}[data-lp-look="cozy"] .lp-title{font-family:'Instrument Serif',Georgia,serif;font-weight:400;font-size:1.35em}
  ${A}[data-lp-look="pinboard"]{--lp-paper:#C9A77C;--lp-header:rgba(185,150,105,.95);--lp-butter:transparent;--lp-card:#FBF3D5;--lp-ink:#2F3A2C;--lp-ink-soft:#3d4a38;--lp-deep:#3A5230;--lp-line:rgba(47,58,44,.2);--lp-pistachio:transparent}
  ${A}[data-lp-look="pinboard"] .lp-root{background-image:radial-gradient(rgba(90,60,30,.25) 1px,transparent 1.5px),radial-gradient(rgba(255,240,210,.25) 1px,transparent 1.5px)!important;background-size:9px 9px,13px 13px!important}
  ${A}[data-lp-look="pinboard"] .landing-card{border:none!important;border-radius:3px!important;box-shadow:3px 8px 16px rgba(0,0,0,.25)!important}
  ${A}[data-lp-look="pinboard"] .lp-tile{border-radius:3px!important;box-shadow:2px 5px 10px rgba(0,0,0,.2)}
  ${A}[data-lp-look="pinboard"] .lp-title{${SERIF_TITLE};font-size:1.3em}
`;

// The volunteer website (its own Cloudflare Pages site, repo shuklakratitva-cloud/emovra-volunteers).
const VOLUNTEER_SITE = "https://emovravolunteers.pages.dev";

export default function LandingPage() {
  const { t, lang } = useLanguage();
  const goApp = () => (window.location.href = "/app");
  const goTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });
  const scrollTo = (id) => {
    const el = document.getElementById(id);
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 75, behavior: 'smooth' });
  };

  useEffect(() => {
    const root = document.documentElement;
    if (localStorage.getItem("token")) {
      root.dataset.lpAuth = "1";
      root.dataset.lpLook = getAppLook();
    }
    document.body.style.background = C.paper;
    return () => { delete root.dataset.lpAuth; delete root.dataset.lpLook; };
  }, []);

  const card = { background: C.card, color: C.ink, border: `1px solid ${C.pistachio}`, borderRadius: 18, padding: 22, position: "relative" };
  const tag = { color: C.deep, fontWeight: 600 };

  return (
    <div className="lp-root" style={{ minHeight:'100vh', background: C.paper, color: C.ink, fontFamily:'Inter, sans-serif' }}>
      <style dangerouslySetInnerHTML={{ __html: `
        html[data-lp-auth="1"]:not([data-theme-id="emovra-garden"]){${THEMED_CSS}}${LOOK_CSS}
        .serif{font-family:'Instrument Serif',serif}
        .tracking-mini{letter-spacing:0.18em;text-transform:uppercase;font-size:10px}
        html{scroll-behavior:smooth}
        .em-float{animation:emFloat 4.5s ease-in-out infinite}
        @keyframes emFloat{0%,100%{translate:0 0}50%{translate:0 -10px}}
        .em-btn{transition:transform .15s, box-shadow .15s}
        .em-btn:hover{transform:translateY(-2px);box-shadow:0 6px 0 rgba(47,58,44,0.18)}
        .em-card{transition:transform .2s}
        .em-card:hover{transform:rotate(-1deg) translateY(-3px)}
        .em-nav span:hover{color:${C.deep}}
        @media(prefers-reduced-motion:reduce){.em-float{animation:none}.em-btn,.em-card{transition:none}}
        @media(max-width:600px){.em-tagline{display:none} .em-header{padding:0 16px !important}} @media(max-width:900px){.landing-nav{display:none !important} .hero-grid{grid-template-columns:1fr !important} .features-grid{grid-template-columns:1fr !important} .hero-collage{height:360px !important;max-width:420px;margin:0 auto;width:100%}}
      `}} />

      <a href="#main-content" style={{ position:'absolute', left:'-9999px', top:0, background: C.deep, color: C.onDeep, padding:'8px 16px', zIndex:9999 }} onFocus={e=>e.target.style.left='10px'} onBlur={e=>e.target.style.left='-9999px'}>{lang === "hi" ? "मुख्य सामग्री पर जाएं" : "Skip to main content"}</a>

      <header className="em-header" style={{ height:72, borderBottom:`1px solid ${C.line}`, display:'flex', alignItems:'center', justifyContent:'space-between', padding:'0 32px', position:'sticky', top:0, background: C.header, backdropFilter:'blur(20px)', zIndex:100 }}>
        <div style={{ display:'flex', alignItems:'center', gap:12, cursor:'pointer' }} onClick={goTop}>
          <img src={EMOVRA_LOGO} alt="EMOVRA" style={{ height:52, width:'auto', objectFit:'contain' }} />
          <div style={{ display:'flex', flexDirection:'column', lineHeight:1.1 }}>
            <span className="serif" style={{ fontSize:20, fontWeight:600, letterSpacing:'0.12em', color: C.ink }}>EMOVRA</span>
            <span className="em-tagline" style={{ fontSize:9, letterSpacing:'0.18em', textTransform:'uppercase', color: C.inkSoft, marginTop:2 }}>
              {t("brand.tagline")}
            </span>
          </div>
        </div>

        <nav aria-label="Main navigation" className="landing-nav em-nav" style={{ display:'flex', gap:28, fontSize:14, color: C.inkSoft }}>
          <span onClick={goTop} style={{ color: C.deep, fontWeight:600, borderBottom:`2px solid ${C.peachBright}`, cursor:'pointer' }}>{t("nav.home")}</span>
          <span onClick={()=>scrollTo('about')} style={{cursor:'pointer'}}>{t("nav.about")}</span>
          <span onClick={()=>scrollTo('features')} style={{cursor:'pointer'}}>{t("nav.features")}</span>
          <span onClick={()=>scrollTo('science')} style={{cursor:'pointer'}}>{t("nav.science")}</span>
          <span onClick={()=>scrollTo('journal')} style={{cursor:'pointer'}}>{t("nav.journal")}</span>
          <span onClick={()=>scrollTo('support')} style={{cursor:'pointer'}}>{t("nav.contact")}</span>
        </nav>
        <div style={{ display:'flex', alignItems:'center', gap:12 }}>
          <LanguageToggle style={{ border:`1px solid ${C.deep}`, color: C.deep }} />
          <button className="em-btn" onClick={goApp} style={{ border:0, background: C.deep, color: C.onDeep, padding:'9px 20px', borderRadius:999, fontSize:13, fontWeight:600, cursor:'pointer', whiteSpace:'nowrap' }}>{t("nav.getStarted")}</button>
        </div>
      </header>

      <main id="main-content">
        <div style={{ maxWidth:1280, margin:'0 auto', padding:'56px 32px', display:'grid', gridTemplateColumns:'1.05fr 0.95fr', gap:48, alignItems:'center' }} className="hero-grid">
          <div>
            <h1 className="serif" style={{ fontSize:'60px', lineHeight:1.02, fontWeight:400, color: C.ink, margin:0 }}>{t("hero.title1")}<br/><span style={{ color: C.deep, fontStyle:'italic', background:`linear-gradient(transparent 62%, ${C.peach} 62%)` }}>{t("hero.title2")}</span></h1>
            <p style={{ marginTop:20, color: C.inkSoft, fontSize:16, lineHeight:1.65, maxWidth:500 }}>
              {t("hero.subtitle")}
            </p>
            <div style={{ marginTop:28, display:'flex', gap:14, flexWrap:'wrap' }}>
              <button className="em-btn" onClick={goApp} style={{ background: C.peachBright, color: C.onPeach, border:`2px solid ${C.ink}`, padding:'13px 28px', borderRadius:14, fontSize:14, fontWeight:700, cursor:'pointer' }}>{t("hero.begin")}</button>
              <button className="em-btn" onClick={()=>scrollTo('features')} style={{ background:'transparent', border:`2px solid ${C.deep}`, color: C.deep, padding:'13px 28px', borderRadius:14, fontSize:14, fontWeight:600, cursor:'pointer' }}>{t("hero.learnMore")}</button>
            </div>

            <div style={{ marginTop:36, display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:12 }}>
              {[
                ["🛡", "feature.private.title", "feature.private.desc", C.moss],
                ["🤝", "feature.therapist.title", "feature.therapist.desc", C.peach],
                ["🍃", "feature.daily.title", "feature.daily.desc", C.pistachio],
              ].map(([icon, title, desc, bg]) => (
                <div key={title} className="lp-tile" style={{ color: C.ink, background: bg, borderRadius:14, padding:'12px 12px' }}>
                  <div style={{ fontSize:18 }}>{icon}</div>
                  <div style={{ fontSize:13, fontWeight:600, marginTop:4 }}>{t(title)}</div>
                  <div style={{ fontSize:12, color: C.ink, opacity:0.8, marginTop:2 }}>{t(desc)}</div>
                </div>
              ))}
            </div>

          </div>

          <div>
            <div className="hero-collage" style={{ position:'relative', height:470 }}>
              <div aria-hidden="true" style={{ position:'absolute', inset:'8% 6%', background: C.butter, borderRadius:'42% 58% 55% 45% / 48% 40% 60% 52%' }} />
              {HERO_STICKERS.map((s) => (
                <Sticker key={s.src} src={s.src} rot={s.rot} delay={s.delay} style={{ left: s.left, top: s.top, width: s.w }} />
              ))}
              <Deco src={MIX("red-pin")} rot={-25} style={{ width: "6%", left: "28%", top: "20%" }} />
            </div>
            <div className="landing-card" style={{ ...card, overflow:"visible", marginTop:8, display:'flex', alignItems:'center', gap:14, padding:'14px 18px', transform:'rotate(-1deg)', boxShadow:`4px 4px 0 ${C.sage}` }}>
              <Deco src={MIX("pink-tape")} rot={-14} style={{ width: 84, left: -46, top: -40 }} />
              <div style={{ flex:1 }}>
                <div className="tracking-mini" style={tag}>{t("session.tag")}</div>
                <div style={{ marginTop:4, fontSize:13, color: C.inkSoft }}>{t("session.sub")}</div>
              </div>
              <button className="em-btn" onClick={goApp} style={{ background: C.deep, border:0, color: C.onDeep, fontSize:13, fontWeight:600, padding:'10px 16px', borderRadius:12, cursor:'pointer', whiteSpace:'nowrap' }}>{t("session.start")}</button>
            </div>
          </div>
        </div>

        <div id="features" style={{ background: C.butter }}>
          <div style={{ maxWidth:1280, margin:'0 auto', padding:'80px 32px' }}>
            <div className="tracking-mini" style={tag}>{t("features.tag")}</div>
            <h2 className="serif" style={{ fontSize:42, marginTop:10, fontWeight:400 }}>{t("features.title")}</h2>
            <div style={{ marginTop:32, display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:22 }} className="features-grid">
              {[
                ["features.emotion.title", "features.emotion.desc", MIX("pink-hibiscus"), C.peach, -2, "red-clip", "smiley-star"],
                ["features.private2.title", "features.private2.desc", MIX("pearl-shell"), C.moss, 1.5, "gold-clip", "blue-heart"],
                ["features.sos.title", "features.sos.desc", MIX("snoopy-hearts"), C.sage, -1, "pink-clip", "pink-hearts"],
              ].map(([title, desc, img, bg, rot, clip, flower]) => (
                <div key={title} className="landing-card em-card" style={{ ...card, paddingRight:96, minHeight:150, transform:`rotate(${rot}deg)`, boxShadow:`5px 5px 0 ${bg}` }}>
                  <Deco src={MIX(clip)} rot={rot * 3} style={{ width: 44, left: "38%", top: -34 }} />
                  <Deco src={MIX(flower)} rot={-rot * 6} style={{ width: 62, right: 58, top: -34, zIndex: 2, filter: STICKER_FILTER }} />
                  <div className="lp-title" style={{ fontWeight:700, fontSize:17 }}>{t(title)}</div>
                  <p style={{ fontSize:14, color: C.inkSoft, marginTop:8, lineHeight:1.55 }}>{t(desc)}</p>
                  <div aria-hidden="true" style={{ position:'absolute', right:-14, top:-22, width:96, background: bg, border:'4px solid #fff', borderRadius:'50%', overflow:'hidden', aspectRatio:'1', boxShadow:'0 6px 14px rgba(47,58,44,0.15)' }}>
                    <img src={img} alt="" style={{ width:'86%', margin:'7%' }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div id="science" style={{ maxWidth:1280, margin:'0 auto', padding:'80px 32px', display:'flex', gap:32, alignItems:'center', flexWrap:'wrap' }}>
          <div style={{ flex:'1 1 420px' }}>
            <div className="tracking-mini" style={tag}>{t("science.tag")}</div>
            <h2 className="serif" style={{ fontSize:38, marginTop:10, fontWeight:400 }}>{t("science.title")}</h2>
            <p style={{ color: C.inkSoft, fontSize:15, maxWidth:520, marginTop:12, lineHeight:1.65 }}>{t("science.desc")}</p>
          </div>
          <div aria-hidden="true" style={{ position:'relative', width:220, height:200, flex:'0 0 auto' }}>
            <Sticker src={MIX("blue-butterfly")} rot={-8} delay=".5s" style={{ width:100, left:110, top:90 }} />
            <Sticker src={MIX("yellow-hibiscus")} rot={6} style={{ width:110, left:40, top:10 }} />
            <Deco src={MIX("teal-pin")} rot={20} style={{ width:34, left:86, top:-6 }} />
            <Sticker name="sparkles" delay=".8s" style={{ width:56, left:0, top:0 }} />
          </div>
        </div>

        <div id="journal" style={{ maxWidth:1280, margin:'0 auto', padding:'0 32px 80px' }}>
          <div className="lp-band" style={{ color: C.ink, background: C.sage, borderRadius:28, padding:'48px 40px', display:'flex', alignItems:'center', justifyContent:'space-between', gap:24, flexWrap:'wrap', position:'relative', overflow:'visible' }}>
            <Deco src={MIX("clothespin")} rot={-20} style={{ width: 120, left: 30, top: -30 }} />
            <Deco src={MIX("red-bow")} rot={15} style={{ width: 70, right: 24, top: -30, filter: STICKER_FILTER }} />
            <div>
              <div className="tracking-mini" style={{ color: C.ink, fontWeight:600 }}>{t("journal.tag")}</div>
              <h2 className="serif" style={{ fontSize:38, marginTop:10, fontWeight:400, color: C.ink }}>{t("journal.title")}</h2>
              <button className="em-btn" onClick={goApp} style={{ marginTop:18, background: C.inkBg, color:'#fff', border:0, padding:'12px 24px', borderRadius:999, fontSize:14, fontWeight:600, cursor:'pointer' }}>{t("journal.open")}</button>
            </div>
            <div aria-hidden="true" style={{ display:'flex', gap:12 }}>
              <div style={{ width:110, background: C.butter, border:'5px solid #fff', borderRadius:'50%', overflow:'hidden', aspectRatio:'1', transform:'rotate(-6deg)' }}>
                <img src={MIX("wax-seal")} alt="" style={{ width:'86%', margin:'7%' }} />
              </div>
              <div style={{ width:110, background: C.peach, border:'5px solid #fff', borderRadius:'50%', overflow:'hidden', aspectRatio:'1', transform:'rotate(8deg)' }}>
                <img src={CAT("bouquet")} alt="" style={{ width:'86%', margin:'7%' }} />
              </div>
            </div>
          </div>
        </div>

        <div id="about" style={{ maxWidth:1280, margin:'0 auto', padding:'40px 32px 80px', textAlign:'center' }}>
          <div style={{ display:'flex', justifyContent:'center', marginBottom:16 }}>
            <img src={EMOVRA_LOGO} alt="EMOVRA" style={{ height:68, width:'auto', objectFit:'contain' }} />
          </div>
          <div className="tracking-mini" style={tag}>{t("about.tag")}</div>
          <h2 className="serif" style={{ fontSize:42, marginTop:10, fontWeight:400 }}>{t("about.title")}</h2>
          <p style={{ color: C.inkSoft, maxWidth:560, margin:'12px auto', fontSize:15, lineHeight:1.65 }}>{t("about.desc")}</p>
        </div>

        <div id="support" style={{ background: C.inkBg, color:'#fff' }}>
          <div style={{ maxWidth:1280, margin:'0 auto', padding:'56px 32px 32px', textAlign:'center' }}>
            <div className="tracking-mini" style={{ color: C.peachBright, fontWeight:600 }}>{t("support.tag")}</div>
            <h2 className="serif" style={{ fontSize:38, marginTop:10, fontWeight:400, color:'#fff' }}>{t("support.title")}</h2>
            <div style={{ display:'flex', justifyContent:'center', gap:16, marginTop:24, flexWrap:'wrap' }}>
              <a className="em-btn" href="tel:9999773355" style={{ background: C.peachBright, color: C.onPeach, padding:'13px 22px', borderRadius:999, textDecoration:'none', fontWeight:700, fontSize:14 }}>📞 9999773355</a>
              <a className="em-btn" href={`mailto:${SUPPORT_EMAIL}`} style={{ border:`2px solid ${C.sage}`, color:'#fff', padding:'12px 22px', borderRadius:999, textDecoration:'none', fontWeight:600, fontSize:14 }}>✉ {SUPPORT_EMAIL}</a>
            </div>
            <div style={{ marginTop:40, display:'flex', justifyContent:'space-between', alignItems:'center', gap:16, flexWrap:'wrap', borderTop:'1px solid rgba(255,255,255,0.12)', paddingTop:20 }} className="tracking-mini">
              <span style={{ color:'rgba(255,255,255,0.7)', display:'flex', alignItems:'center', gap:8 }}><img src={EMOVRA_LOGO} alt="logo" style={{ height:24, width:'auto' }} /> © 2026 EMOVRA</span>
              <span style={{ display:'flex', gap:18, flexWrap:'wrap' }}>
                <a href={VOLUNTEER_SITE} target="_blank" rel="noreferrer" style={{ color: C.peachBright, textDecoration:'none' }}>🤝 {t("footer.volunteer")}</a>
                <a href={`${VOLUNTEER_SITE}/verify`} target="_blank" rel="noreferrer" style={{ color: C.peachBright, textDecoration:'none' }}>🎓 {t("footer.checkCert")}</a>
              </span>
              <span onClick={goApp} style={{ cursor:'pointer', color: C.sage }}>{t("footer.launch")}</span>
            </div>
          </div>
        </div>
      </main>

      <LegalCookieBanner />
    </div>
  );
}
