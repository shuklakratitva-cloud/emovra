import { useEffect } from "react";
import LegalCookieBanner from "../components/LegalCookieBanner";
import LanguageToggle from "../components/LanguageToggle";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import { SUPPORT_EMAIL } from "../config/contact.js";

const EMOVRA_LOGO = "/emovra-logo.png";

// Emovra palette (Sage, Moss, Pistachio, Butter, Peach) plus a deep sage
// for buttons/headings and a dark ink for text, so everything stays readable.
const C = {
  paper: "#F6F3E1",
  butter: "#E9E4BF",
  sage: "#9EB294",
  moss: "#B5C0A2",
  pistachio: "#CCCEB0",
  peach: "#E7CFB8",
  peachBright: "#F2B48C",
  deep: "#4F6B45",
  ink: "#2F3A2C",
  inkSoft: "#5B6656",
  line: "rgba(47,58,44,0.12)",
};

// Hand-drawn people from Open Peeps by Pablo Stanley (CC0, free for any use),
// coloured in the Emovra palette. Files live in /public/stickers/peeps.
const HERO_STICKERS = [
  { src: "/stickers/peeps/raise-hand.svg", bg: C.sage,      left: "30%", top: "2%",  w: "40%", rot: -4, delay: "0s"   },
  { src: "/stickers/peeps/happy.svg",      bg: C.peach,     left: "0%",  top: "22%", w: "33%", rot: -10, delay: ".7s" },
  { src: "/stickers/peeps/calm.svg",       bg: C.moss,      left: "68%", top: "18%", w: "32%", rot: 9,  delay: "1.3s" },
  { src: "/stickers/peeps/anxious.svg",    bg: C.pistachio, left: "8%",  top: "60%", w: "30%", rot: 7,  delay: ".4s"  },
  { src: "/stickers/peeps/tired.svg",      bg: C.peach,     left: "62%", top: "60%", w: "30%", rot: -7, delay: "1s"   },
];

function Sparkle({ style, color = C.peachBright }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" style={{ position: "absolute", ...style }}>
      <path d="M20 4 C21 14 26 19 36 20 C26 21 21 26 20 36 C19 26 14 21 4 20 C14 19 19 14 20 4 Z" fill={color} stroke={C.ink} strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

function Sticker({ src, bg, style, rot = 0, delay = "0s", float = true }) {
  return (
    <div className={float ? "em-float" : undefined} style={{ position: "absolute", animationDelay: delay, ...style }}>
      <div style={{ background: bg, border: "6px solid #fff", borderRadius: "46% 54% 44% 56% / 52% 46% 54% 48%", boxShadow: "0 10px 24px rgba(47,58,44,0.18)", overflow: "hidden", aspectRatio: "7 / 8", transform: `rotate(${rot}deg)`, display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
        <img src={src} alt="" style={{ width: "92%", height: "auto", display: "block" }} />
      </div>
    </div>
  );
}

export default function LandingPage() {
  const { t, lang } = useLanguage();
  const goApp = () => (window.location.href = "/app");
  const goTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });
  const scrollTo = (id) => {
    const el = document.getElementById(id);
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 75, behavior: 'smooth' });
  };

  useEffect(() => {
    document.body.style.background = C.paper;
  }, []);

  const card = { background: "#fff", border: `1px solid ${C.pistachio}`, borderRadius: 18, padding: 22, position: "relative" };
  const tag = { color: C.deep, fontWeight: 600 };

  return (
    <div style={{ minHeight:'100vh', background: C.paper, color: C.ink, fontFamily:'Inter, sans-serif' }}>
      <style dangerouslySetInnerHTML={{ __html: `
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

      <a href="#main-content" style={{ position:'absolute', left:'-9999px', top:0, background: C.deep, color:'#fff', padding:'8px 16px', zIndex:9999 }} onFocus={e=>e.target.style.left='10px'} onBlur={e=>e.target.style.left='-9999px'}>{lang === "hi" ? "मुख्य सामग्री पर जाएं" : "Skip to main content"}</a>

      <header className="em-header" style={{ height:72, borderBottom:`1px solid ${C.line}`, display:'flex', alignItems:'center', justifyContent:'space-between', padding:'0 32px', position:'sticky', top:0, background:'rgba(246,243,225,0.92)', backdropFilter:'blur(20px)', zIndex:100 }}>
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
          <button className="em-btn" onClick={goApp} style={{ border:0, background: C.deep, color:'#fff', padding:'9px 20px', borderRadius:999, fontSize:13, fontWeight:600, cursor:'pointer', whiteSpace:'nowrap' }}>{t("nav.getStarted")}</button>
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
              <button className="em-btn" onClick={goApp} style={{ background: C.peachBright, color: C.ink, border:`2px solid ${C.ink}`, padding:'13px 28px', borderRadius:14, fontSize:14, fontWeight:700, cursor:'pointer' }}>{t("hero.begin")}</button>
              <button className="em-btn" onClick={()=>scrollTo('features')} style={{ background:'transparent', border:`2px solid ${C.deep}`, color: C.deep, padding:'13px 28px', borderRadius:14, fontSize:14, fontWeight:600, cursor:'pointer' }}>{t("hero.learnMore")}</button>
            </div>

            <div style={{ marginTop:36, display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:12 }}>
              {[
                ["🛡", "feature.private.title", "feature.private.desc", C.moss],
                ["🧠", "feature.therapist.title", "feature.therapist.desc", C.peach],
                ["🍃", "feature.daily.title", "feature.daily.desc", C.pistachio],
              ].map(([icon, title, desc, bg]) => (
                <div key={title} style={{ background: bg, borderRadius:14, padding:'12px 12px' }}>
                  <div style={{ fontSize:18 }}>{icon}</div>
                  <div style={{ fontSize:13, fontWeight:600, marginTop:4 }}>{t(title)}</div>
                  <div style={{ fontSize:12, color: C.ink, opacity:0.8, marginTop:2 }}>{t(desc)}</div>
                </div>
              ))}
            </div>

            <div style={{ marginTop:24, display:'flex', gap:40, borderTop:`1px solid ${C.line}`, paddingTop:16 }}>
              <div><div style={{ fontSize:18, fontWeight:700, color: C.deep }}>98%</div><div style={{ fontSize:12, color: C.inkSoft }}>{t("stats.stress")}</div></div>
              <div><div style={{ fontSize:18, fontWeight:700, color: C.deep }}>4.9/5</div><div style={{ fontSize:12, color: C.inkSoft }}>{t("stats.rating")}</div></div>
            </div>
          </div>

          <div>
            <div className="hero-collage" style={{ position:'relative', height:470 }}>
              <div aria-hidden="true" style={{ position:'absolute', inset:'8% 6%', background: C.butter, borderRadius:'42% 58% 55% 45% / 48% 40% 60% 52%' }} />
              {HERO_STICKERS.map((s) => (
                <Sticker key={s.src} src={s.src} bg={s.bg} rot={s.rot} delay={s.delay} style={{ left: s.left, top: s.top, width: s.w }} />
              ))}
              <Sparkle style={{ width:34, left:'26%', top:'4%' }} />
              <Sparkle style={{ width:24, right:'2%', top:'6%' }} color={C.sage} />
              <Sparkle style={{ width:28, left:'46%', bottom:'4%' }} color={C.butter} />
            </div>
            <div className="landing-card" style={{ ...card, marginTop:8, display:'flex', alignItems:'center', gap:14, padding:'14px 18px', transform:'rotate(-1deg)', boxShadow:`4px 4px 0 ${C.sage}` }}>
              <div style={{ flex:1 }}>
                <div className="tracking-mini" style={tag}>{t("session.tag")}</div>
                <div style={{ marginTop:4, fontSize:13, color: C.inkSoft }}>{t("session.sub")}</div>
              </div>
              <button className="em-btn" onClick={goApp} style={{ background: C.deep, border:0, color:'#fff', fontSize:13, fontWeight:600, padding:'10px 16px', borderRadius:12, cursor:'pointer', whiteSpace:'nowrap' }}>{t("session.start")}</button>
            </div>
          </div>
        </div>

        <div id="features" style={{ background: C.butter }}>
          <div style={{ maxWidth:1280, margin:'0 auto', padding:'80px 32px' }}>
            <div className="tracking-mini" style={tag}>{t("features.tag")}</div>
            <h2 className="serif" style={{ fontSize:42, marginTop:10, fontWeight:400 }}>{t("features.title")}</h2>
            <div style={{ marginTop:32, display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:22 }} className="features-grid">
              {[
                ["features.emotion.title", "features.emotion.desc", "/stickers/peeps/happy.svg", C.peach, -2],
                ["features.private2.title", "features.private2.desc", "/stickers/peeps/calm.svg", C.moss, 1.5],
                ["features.sos.title", "features.sos.desc", "/stickers/peeps/raise-hand.svg", C.sage, -1],
              ].map(([title, desc, img, bg, rot]) => (
                <div key={title} className="landing-card em-card" style={{ ...card, paddingRight:96, minHeight:150, transform:`rotate(${rot}deg)`, boxShadow:`5px 5px 0 ${bg}` }}>
                  <div style={{ fontWeight:700, fontSize:17 }}>{t(title)}</div>
                  <p style={{ fontSize:14, color: C.inkSoft, marginTop:8, lineHeight:1.55 }}>{t(desc)}</p>
                  <div aria-hidden="true" style={{ position:'absolute', right:-14, top:-22, width:96, background: bg, border:'4px solid #fff', borderRadius:'50%', overflow:'hidden', aspectRatio:'1', boxShadow:'0 6px 14px rgba(47,58,44,0.15)' }}>
                    <img src={img} alt="" style={{ width:'100%', marginTop:8 }} />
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
            <Sticker src="/stickers/peeps/overwhelmed.svg" bg={C.pistachio} rot={6} style={{ width:150, left:40, top:10 }} />
            <Sparkle style={{ width:30, left:10, top:0 }} />
          </div>
        </div>

        <div id="journal" style={{ maxWidth:1280, margin:'0 auto', padding:'0 32px 80px' }}>
          <div style={{ background: C.sage, borderRadius:28, padding:'48px 40px', display:'flex', alignItems:'center', justifyContent:'space-between', gap:24, flexWrap:'wrap', position:'relative', overflow:'hidden' }}>
            <div>
              <div className="tracking-mini" style={{ color: C.ink, fontWeight:600 }}>{t("journal.tag")}</div>
              <h2 className="serif" style={{ fontSize:38, marginTop:10, fontWeight:400, color: C.ink }}>{t("journal.title")}</h2>
              <button className="em-btn" onClick={goApp} style={{ marginTop:18, background: C.ink, color:'#fff', border:0, padding:'12px 24px', borderRadius:999, fontSize:14, fontWeight:600, cursor:'pointer' }}>{t("journal.open")}</button>
            </div>
            <div aria-hidden="true" style={{ display:'flex', gap:12 }}>
              {["/stickers/peeps/calm.svg", "/stickers/peeps/happy.svg"].map((src, i) => (
                <div key={src} style={{ width:110, background: i ? C.peach : C.butter, border:'5px solid #fff', borderRadius:'50%', overflow:'hidden', aspectRatio:'1', transform:`rotate(${i ? 8 : -6}deg)` }}>
                  <img src={src} alt="" style={{ width:'100%', marginTop:10 }} />
                </div>
              ))}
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

        <div id="support" style={{ background: C.ink, color:'#fff' }}>
          <div style={{ maxWidth:1280, margin:'0 auto', padding:'56px 32px 32px', textAlign:'center' }}>
            <div className="tracking-mini" style={{ color: C.peachBright, fontWeight:600 }}>{t("support.tag")}</div>
            <h2 className="serif" style={{ fontSize:38, marginTop:10, fontWeight:400, color:'#fff' }}>{t("support.title")}</h2>
            <div style={{ display:'flex', justifyContent:'center', gap:16, marginTop:24, flexWrap:'wrap' }}>
              <a className="em-btn" href="tel:9999773355" style={{ background: C.peachBright, color: C.ink, padding:'13px 22px', borderRadius:999, textDecoration:'none', fontWeight:700, fontSize:14 }}>📞 9999773355</a>
              <a className="em-btn" href={`mailto:${SUPPORT_EMAIL}`} style={{ border:`2px solid ${C.sage}`, color:'#fff', padding:'12px 22px', borderRadius:999, textDecoration:'none', fontWeight:600, fontSize:14 }}>✉ {SUPPORT_EMAIL}</a>
            </div>
            <div style={{ marginTop:40, display:'flex', justifyContent:'space-between', borderTop:'1px solid rgba(255,255,255,0.12)', paddingTop:20 }} className="tracking-mini">
              <span style={{ color:'rgba(255,255,255,0.7)', display:'flex', alignItems:'center', gap:8 }}><img src={EMOVRA_LOGO} alt="logo" style={{ height:24, width:'auto' }} /> © 2026 EMOVRA</span>
              <span onClick={goApp} style={{ cursor:'pointer', color: C.sage }}>{t("footer.launch")}</span>
            </div>
          </div>
        </div>
      </main>

      <LegalCookieBanner />
    </div>
  );
}
