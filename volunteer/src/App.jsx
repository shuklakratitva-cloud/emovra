import { useCallback, useEffect, useState } from "react";
import { api, getToken, getUser, saveSession, clearSession } from "./api.js";
import Auth from "./pages/Auth.jsx";
import Apply from "./pages/Apply.jsx";
import Status from "./pages/Status.jsx";
import Workspace from "./pages/Workspace.jsx";
import { useLang } from "./i18n.jsx";

/**
 * Signed out           -> Auth
 * Signed in, not yet a volunteer:
 *   no application     -> Apply
 *   PENDING / REJECTED -> Status (rejected can apply again)
 * Volunteer or admin   -> Workspace
 */
export default function App() {
  const [token, setToken] = useState(getToken());
  const [user, setUser] = useState(getUser());
  const [state, setState] = useState({ loading: Boolean(getToken()), role: null, application: null, error: "" });
  const [reapplying, setReapplying] = useState(false);
  const { t } = useLang();

  const refresh = useCallback(async () => {
    if (!getToken()) return;
    try {
      const data = await api("/volunteer-apply/mine");
      if (data.token) {
        // Approved since they last logged in: their old token still said "user".
        const u = { ...(getUser() || {}), role: data.role };
        saveSession(data.token, u);
        setToken(data.token);
        setUser(u);
      }
      setState({ loading: false, role: data.role, application: data.application, error: "" });
    } catch (e) {
      setState((s) => ({ ...s, loading: false, error: e.message }));
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh, token]);

  // While waiting for review, check back every minute so approval shows up on its own.
  useEffect(() => {
    if (state.application?.status !== "PENDING" || state.role === "volunteer") return undefined;
    const id = setInterval(refresh, 60000);
    return () => clearInterval(id);
  }, [state.application?.status, state.role, refresh]);

  const onSignedIn = (t, u) => {
    saveSession(t, u);
    setUser(u);
    setState({ loading: true, role: null, application: null, error: "" });
    setToken(t);
  };
  const signOut = () => {
    clearSession();
    setToken("");
    setUser(null);
    setReapplying(false);
    setState({ loading: false, role: null, application: null, error: "" });
  };

  if (!token) return <Auth onSignedIn={onSignedIn} />;
  if (state.loading) return <div className="empty"><p className="muted">{t("Loading…")}</p></div>;
  if (state.error && !state.role) {
    return (
      <div className="wide">
        <div className="alert err">{state.error}</div>
        <button className="btn" onClick={refresh}>{t("Try again")}</button>{" "}
        <button className="btn ghost" onClick={signOut}>{t("Sign out")}</button>
      </div>
    );
  }

  if (state.role === "volunteer" || state.role === "admin") {
    return <Workspace user={user} role={state.role} onSignOut={signOut} />;
  }

  const app = state.application;
  if (!app || (app.status === "REJECTED" && reapplying)) {
    return (
      <Apply
        user={user}
        previous={app}
        onSignOut={signOut}
        onSubmitted={(a) => { setReapplying(false); setState((s) => ({ ...s, application: a })); }}
      />
    );
  }
  return <Status user={user} application={app} onReapply={() => setReapplying(true)} onRefresh={refresh} onSignOut={signOut} />;
}
