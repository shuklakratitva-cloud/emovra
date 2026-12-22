import PublicSide from "../components/PublicSide.jsx";

export default function Status({ application, onReapply, onRefresh, onSignOut }) {
  const rejected = application.status === "REJECTED";
  const sent = new Date(application.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

  return (
    <div className="public">
      <PublicSide title={<h1>{rejected ? <>Not quite <em>yet.</em></> : <>Thank you for <em>applying.</em></>}</h1>}>
        <p>{rejected ? "Read the note, fix what it asks for, and send your application again." : "The Emovra team reads every application by hand. This page updates by itself once you're approved."}</p>
      </PublicSide>
      <main className="public-main">
        <div className="card">
          <span className={`tag ${rejected ? "red" : "plain"}`}>{rejected ? "Not approved" : "Waiting for review"}</span>
          <h2 className="section-title" style={{ marginTop: 12 }}>{application.qualificationTitle}</h2>
          <p className="muted small" style={{ marginTop: 0 }}>Sent {sent} · {application.certificate?.fileName}</p>

          {rejected ? (
            <>
              {application.reviewNote && <div className="alert info"><b>Note from the team:</b> {application.reviewNote}</div>}
              <button className="btn block" onClick={onReapply}>Apply again</button>
            </>
          ) : (
            <>
              <ul className="small" style={{ paddingLeft: 18 }}>
                <li>We check your certificate and what you wrote.</li>
                <li>If we need anything else, we'll email {application.email}.</li>
                <li>Once approved, your volunteer space opens on this site.</li>
              </ul>
              <button className="btn ghost block" onClick={onRefresh}>Check again</button>
            </>
          )}
          <p style={{ textAlign: "center", marginBottom: 0 }}>
            <button className="linkish small" onClick={onSignOut}>Sign out</button>
          </p>
        </div>
      </main>
    </div>
  );
}
