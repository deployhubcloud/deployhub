import { useState } from "react";
import RecordExplorer from "../components/RecordExplorer";
import { ErrorState, Panel } from "../components/ui";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { message } from "../utils";

export default function ProjectsPage() {
  const { can } = useAuth();
  const [percent, setPercent] = useState("");
  const [generated, setGenerated] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function generate(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { data } = await api.post("/projects/redeem-codes", { percent: Number(percent) });
      setGenerated(data);
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {can("projects:write") && (
        <Panel title="Paid project redeem codes" subtitle="Each code can be reused for 30 days.">
          <form className="form-stack panel-body" onSubmit={generate}>
            <label className="field">
              Discount percentage (1–100)
              <input type="number" className="input" min="1" max="100" step="1" required
                value={percent} onChange={(event) => setPercent(event.target.value)} />
            </label>
            <div className="form-actions">
              <button className="btn btn-primary" disabled={busy}>
                {busy ? "Generating…" : "Generate code"}
              </button>
            </div>
            <ErrorState error={error} />
            {generated && <div className="notice success" role="status">
              <code>{generated.code}</code> · {generated.percent}% off · Expires {new Date(generated.expiresAt).toLocaleString()}
            </div>}
          </form>
        </Panel>
      )}
      <RecordExplorer type="projects" />
    </>
  );
}
