import { useRef, useState } from "react";
import { api } from "../api.js";
import { useLang, LangToggle } from "../i18n.jsx";

const KINDS = [
  { id: "degree", label: "Degree or diploma in psychology" },
  { id: "course", label: "Psychology course certificate" },
  { id: "counselling", label: "Counselling / listening training" },
  { id: "first-aid", label: "Mental health first aid" },
  { id: "other", label: "Something else" },
];
const LANGS = [
  { id: "en", label: "English" },
  { id: "hi", label: "Hindi" },
  { id: "hinglish", label: "Hinglish" },
];
const MAX = 5 * 1024 * 1024;
const TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];

export default function Apply({ user, previous, onSubmitted, onSignOut }) {
  const [f, setF] = useState({
    name: previous?.name || user?.name || "",
    phone: previous?.phone || "",
    city: previous?.city || "",
    qualification: previous?.qualification || "",
    qualificationTitle: previous?.qualificationTitle || "",
    issuedBy: previous?.issuedBy || "",
    about: previous?.about || "",
    whyJoin: previous?.whyJoin || "",
    languages: previous?.languages?.length ? previous.languages : ["en"],
    hoursPerWeek: previous?.hoursPerWeek || 3,
    honest: false,
  });
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const fileInput = useRef(null);
  const { t } = useLang();
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const toggleLang = (id) =>
    setF({ ...f, languages: f.languages.includes(id) ? f.languages.filter((l) => l !== id) : [...f.languages, id] });

  function pick(e) {
    const chosen = e.target.files?.[0];
    setErr("");
    if (!chosen) return;
    if (!TYPES.includes(chosen.type)) { setErr(t("Upload a PDF, JPG or PNG.")); return; }
    if (chosen.size > MAX) { setErr(t("That file is over 5 MB. Try a smaller scan or a photo.")); return; }
    setFile(chosen);
  }

  async function submit(e) {
    e.preventDefault();
    setErr("");
    if (!f.qualification) return setErr(t("Pick what kind of certificate you're uploading."));
    if (!file) return setErr(t("Upload your certificate."));
    if (!f.languages.length) return setErr(t("Pick at least one language you can chat in."));
    if (!f.honest) return setErr(t("Please confirm the certificate is yours and real."));
    const form = new FormData();
    ["name", "phone", "city", "qualification", "qualificationTitle", "issuedBy", "about", "whyJoin", "hoursPerWeek"].forEach((k) =>
      form.append(k, f[k])
    );
    form.append("languages", f.languages.join(","));
    form.append("certificate", file);
    setBusy(true);
    try {
      const data = await api("/volunteer-apply", { method: "POST", form });
      onSubmitted(data.application);
    } catch (e2) {
      setErr(e2.message);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <header className="topbar">
        <div className="brand" style={{ color: "var(--deep)" }}>EMOVRA <small>{t("Volunteers")}</small></div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <LangToggle />
          <button className="btn ghost small" onClick={onSignOut}>{t("Sign out")}</button>
        </div>
      </header>
      <form className="wide" onSubmit={submit}>
        <h1 className="section-title">{t("Apply to volunteer")}</h1>
        <p className="muted" style={{ marginTop: 0 }}>
          {t("Volunteers talk with students who are having a hard time, so we check that everyone has some training in psychology or counselling first.")}{" "}
          <b>{t("Volunteering with Emovra is unpaid.")}</b>
          {previous?.status === "REJECTED" && t(" Your last application wasn't approved — fix what the note asked for and send it again.")}
        </p>
        {previous?.status === "REJECTED" && previous.reviewNote && (
          <div className="alert info"><b>{t("Note from the Emovra team:")}</b> {previous.reviewNote}</div>
        )}
        {err && <div className="alert err" role="alert">{err}</div>}

        <div className="card">
          <div className="form-block" style={{ borderTop: 0, paddingTop: 0, marginTop: 0 }}>
            <h3>{t("About you")}</h3>
            <div className="row">
              <div className="field"><label htmlFor="n">{t("Full name")}</label><input id="n" className="input" value={f.name} onChange={set("name")} required /></div>
              <div className="field"><label htmlFor="c">{t("City")}</label><input id="c" className="input" value={f.city} onChange={set("city")} /></div>
            </div>
            <div className="row">
              <div className="field">
                <label htmlFor="p">{t("Phone (for the team to reach you)")}</label>
                <input id="p" type="tel" className="input" value={f.phone} onChange={set("phone")} />
              </div>
              <div className="field">
                <label htmlFor="h">{t("Hours you can give each week")}</label>
                <input id="h" type="number" min="1" max="40" className="input" value={f.hoursPerWeek} onChange={set("hoursPerWeek")} />
              </div>
            </div>
            <div className="field">
              <label>{t("Languages you can chat in")}</label>
              <div className="chips">
                {LANGS.map((l) => (
                  <button type="button" key={l.id} className={`chip ${f.languages.includes(l.id) ? "on" : ""}`} onClick={() => toggleLang(l.id)}>{t(l.label)}</button>
                ))}
              </div>
            </div>
          </div>

          <div className="form-block">
            <h3>{t("Your certificate")}</h3>
            <div className="field">
              <label htmlFor="k">{t("What kind is it?")}</label>
              <select id="k" className="select" value={f.qualification} onChange={set("qualification")} required>
                <option value="">{t("Choose one…")}</option>
                {KINDS.map((k) => <option key={k.id} value={k.id}>{t(k.label)}</option>)}
              </select>
            </div>
            <div className="row">
              <div className="field">
                <label htmlFor="t">{t("Name of the course or degree")}</label>
                <input id="t" className="input" placeholder={t("e.g. B.A. Psychology, Coursera: Psychological First Aid")} value={f.qualificationTitle} onChange={set("qualificationTitle")} required />
              </div>
              <div className="field">
                <label htmlFor="i">{t("Given by")}</label>
                <input id="i" className="input" placeholder={t("University, platform or organisation")} value={f.issuedBy} onChange={set("issuedBy")} />
              </div>
            </div>
            <div className="field">
              <label>{t("Upload it")}</label>
              <div
                className={`drop ${file ? "has" : ""}`}
                role="button"
                tabIndex={0}
                onClick={() => fileInput.current?.click()}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && fileInput.current?.click()}
              >
                {file ? (
                  <><b>{file.name}</b><div className="small muted">{(file.size / 1024 / 1024).toFixed(2)} MB · {t("tap to change")}</div></>
                ) : (
                  <><b>{t("Tap to choose a file")}</b><div className="small muted">{t("PDF, JPG or PNG · up to 5 MB")}</div></>
                )}
              </div>
              <input ref={fileInput} type="file" accept=".pdf,image/jpeg,image/png,image/webp" onChange={pick} hidden />
              <span className="hint">{t("Only the Emovra team sees this file. It is used to check your training and nothing else.")}</span>
            </div>
          </div>

          <div className="form-block">
            <h3>{t("A little more")}</h3>
            <div className="field">
              <label htmlFor="a">{t("Any experience listening to or supporting people?")}</label>
              <textarea id="a" className="textarea" maxLength={1500} value={f.about} onChange={set("about")} placeholder={t("Peer support, helplines, school counselling club, anything counts.")} />
            </div>
            <div className="field">
              <label htmlFor="w">{t("Why do you want to volunteer with Emovra?")}</label>
              <textarea id="w" className="textarea" maxLength={1500} value={f.whyJoin} onChange={set("whyJoin")} />
            </div>
            <label className="small" style={{ display: "flex", gap: 8, alignItems: "flex-start", marginBottom: 18 }}>
              <input type="checkbox" checked={f.honest} onChange={set("honest")} style={{ marginTop: 3 }} />
              <span>{t("This certificate is mine and real. I understand Emovra may contact the issuer to check it.")}</span>
            </label>
            <button className="btn block" disabled={busy}>{busy ? t("Sending…") : t("Send application")}</button>
          </div>
        </div>
      </form>
    </>
  );
}
