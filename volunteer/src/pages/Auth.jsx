import { useState } from "react";
import { api } from "../api.js";
import PublicSide from "../components/PublicSide.jsx";

const MAIN_SITE = "https://emovra.pages.dev";

export default function Auth({ onSignedIn }) {
  const [mode, setMode] = useState("signin");
  const [f, setF] = useState({ name: "", email: "", password: "", age: "", phone: "", countryCode: "+91", agree: false });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  async function submit(e) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      let data;
      if (mode === "signin") {
        data = await api("/auth/login", { method: "POST", body: { email: f.email, password: f.password } });
      } else {
        if (!f.agree) throw new Error("Please accept the Privacy Policy and Terms to continue.");
        data = await api("/auth/signup", {
          method: "POST",
          body: {
            name: f.name,
            email: f.email,
            password: f.password,
            age: f.age,
            emergencyName: "",
            emergencyPhone: f.phone,
            countryCode: f.countryCode,
            legalConsent: { given: true, type: "all", consentText: "Accepted Privacy Policy and Terms on the volunteer website" },
          },
        });
      }
      onSignedIn(data.token, data.user);
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="public">
      <PublicSide title={<h1>Be the voice that <em>listens.</em></h1>}>
        <p>Emovra volunteers help students who asked to talk, and send them the right support when the app notices they are struggling.</p>
        <div className="steps">
          <div className="step"><b>1</b><span>Make an account or sign in with your Emovra login.</span></div>
          <div className="step"><b>2</b><span>Tell us your background and upload one certificate in psychology or counselling.</span></div>
          <div className="step"><b>3</b><span>The Emovra team checks it. Once approved, your volunteer space opens here.</span></div>
        </div>
      </PublicSide>

      <main className="public-main">
        <form className="card" onSubmit={submit}>
          <h2 className="section-title">{mode === "signin" ? "Welcome back" : "Create your account"}</h2>
          <p className="muted small" style={{ marginTop: 0, marginBottom: 18 }}>
            {mode === "signin" ? "Use the same email and password as emovra.pages.dev." : "You'll apply to volunteer on the next screen."}
          </p>
          {err && <div className="alert err" role="alert">{err}</div>}

          {mode === "signup" && (
            <div className="field">
              <label htmlFor="name">Full name</label>
              <input id="name" className="input" value={f.name} onChange={set("name")} required autoComplete="name" />
            </div>
          )}
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" type="email" className="input" value={f.email} onChange={set("email")} required autoComplete="email" />
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <input id="password" type="password" className="input" value={f.password} onChange={set("password")} required minLength={mode === "signup" ? 6 : undefined} autoComplete={mode === "signin" ? "current-password" : "new-password"} />
          </div>

          {mode === "signup" && (
            <>
              <div className="row">
                <div className="field">
                  <label htmlFor="age">Age</label>
                  <input id="age" type="number" min="13" max="100" className="input" value={f.age} onChange={set("age")} required />
                </div>
                <div className="field">
                  <label htmlFor="phone">Phone number</label>
                  <div style={{ display: "flex", gap: 6 }}>
                    <select className="select" style={{ width: 92 }} value={f.countryCode} onChange={set("countryCode")} aria-label="Country code">
                      <option>+91</option><option>+1</option><option>+44</option><option>+971</option><option>+61</option><option>+65</option>
                    </select>
                    <input id="phone" type="tel" className="input" value={f.phone} onChange={set("phone")} required autoComplete="tel-national" />
                  </div>
                </div>
              </div>
              <label className="small" style={{ display: "flex", gap: 8, alignItems: "flex-start", marginBottom: 16 }}>
                <input type="checkbox" checked={f.agree} onChange={set("agree")} style={{ marginTop: 3 }} />
                <span>
                  I accept Emovra's <a href={`${MAIN_SITE}/privacy-policy`} target="_blank" rel="noreferrer">Privacy Policy</a> and{" "}
                  <a href={`${MAIN_SITE}/terms-of-service`} target="_blank" rel="noreferrer">Terms</a>.
                </span>
              </label>
            </>
          )}

          <button className="btn block" disabled={busy}>
            {busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}
          </button>
          <p className="small muted" style={{ textAlign: "center", marginTop: 16, marginBottom: 0 }}>
            {mode === "signin" ? "New here? " : "Already have an account? "}
            <button type="button" className="linkish" onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setErr(""); }}>
              {mode === "signin" ? "Create an account" : "Sign in"}
            </button>
          </p>
        </form>
      </main>
    </div>
  );
}
