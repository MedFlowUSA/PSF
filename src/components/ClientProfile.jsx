import { useState } from "react";
import { checklistItems, privateFolder } from "../lib/review.js";
import { dateLabel, statusLabel, TaskList } from "../App.jsx";
const money = (v) =>
  v == null
    ? "Not recorded"
    : new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0,
      }).format(v);
export default function ClientProfile({
  client,
  data,
  policies,
  save,
  writable,
  actor,
}) {
  const [checklist, setChecklist] = useState({}),
    [notes, setNotes] = useState(""),
    [next, setNext] = useState(""),
    [policy, setPolicy] = useState("");
  const [title, setTitle] = useState(""),
    [due, setDue] = useState(""),
    [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const [folder, setFolder] = useState(""),
    [docName, setDocName] = useState("");
  const person = (id, legacy) =>
    data.clients.find((c) => c.id === id)?.full_name ||
    `${legacy || "Not linked"} (identity unconfirmed)`;
  const reviews = data.policy_reviews
    .filter((r) => r.client_id === client.id)
    .sort((a, b) => b.reviewed_at.localeCompare(a.reviewed_at));
  const documents = data.client_documents.filter(
    (d) =>
      d.client_id === client.id || policies.some((p) => p.id === d.policy_id),
  );
  async function act(fn) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await fn();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  function record(status) {
    act(async () => {
      await save("policy_reviews", {
        client_id: client.id,
        policy_id: policy || null,
        reviewed_by: actor || null,
        reviewed_at: new Date().toISOString(),
        review_status: status,
        checklist,
        notes: notes.trim(),
        next_review_date: next || null,
      });
      setChecklist({});
      setNotes("");
      setNext("");
      setMessage("Review saved to history.");
    });
  }
  return (
    <>
      <a className="back-link" href="#/queue">
        ← Back to review queue
      </a>
      <div className="page-heading">
        <div>
          <p className="eyebrow">CLIENT PROFILE</p>
          <h1>{client.full_name}</h1>
          <p className="subheading">
            {policies.length} related policies · {reviews.length} recorded
            reviews
          </p>
        </div>
      </div>
      <div className="detail-grid">
        <section className="panel">
          <h2>Contact & provenance</h2>
          <dl>
            <dt>Email</dt>
            <dd>{client.primary_email || "Not recorded"}</dd>
            <dt>Phone</dt>
            <dd>{client.primary_phone || "Not recorded"}</dd>
            <dt>Alternate phone</dt>
            <dd>{client.alternate_phone || "Not recorded"}</dd>
            <dt>Mailing address</dt>
            <dd>{client.mailing_address || "Not recorded"}</dd>
            <dt>Date of birth</dt>
            <dd>{dateLabel(client.date_of_birth)}</dd>
            <dt>Original source</dt>
            <dd>
              {client.source_label || "Not recorded"} ·{" "}
              {client.source_row_reference || "No row reference"}
            </dd>
          </dl>
          {client.review_notes && <p>{client.review_notes}</p>}
        </section>
        <section className="panel">
          <h2>Follow-up tasks</h2>
          <TaskList
            tasks={data.follow_up_tasks.filter(
              (t) => t.client_id === client.id,
            )}
            clients={data.clients}
            save={save}
            writable={writable && !busy}
          />
          {writable && (
            <form
              className="inline-form"
              onSubmit={(e) => {
                e.preventDefault();
                act(async () => {
                  await save("follow_up_tasks", {
                    client_id: client.id,
                    title: title.trim(),
                    due_at: due
                      ? new Date(`${due}T12:00:00`).toISOString()
                      : null,
                    task_status: "open",
                    created_by: actor || null,
                  });
                  setTitle("");
                  setDue("");
                  setMessage("Follow-up task created.");
                });
              }}
            >
              <label>
                Next action
                <input
                  required
                  maxLength={300}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </label>
              <label>
                Due date
                <input
                  required
                  type="date"
                  value={due}
                  onChange={(e) => setDue(e.target.value)}
                />
              </label>
              <button
                disabled={busy || !title.trim()}
                className="primary-button"
              >
                Add task
              </button>
            </form>
          )}
        </section>
      </div>
      <section className="panel">
        <h2>Policies & relationships</h2>
        <div className="policy-grid">
          {policies.map((p) => (
            <article className="policy-card" key={p.id}>
              <span className="badge completed">
                {p.policy_status || "Status unknown"}
              </span>
              <h3>{p.product_name || "Unnamed policy"}</h3>
              <p>
                {p.carrier} · {p.policy_number || "No policy number"}
              </p>
              <dl>
                <dt>Owner</dt>
                <dd>{person(p.owner_client_id, p.owner_name)}</dd>
                <dt>Insured / annuitant</dt>
                <dd>{person(p.insured_client_id, p.insured_name)}</dd>
                <dt>Annual premium</dt>
                <dd>{money(p.annual_premium)}</dd>
                <dt>Face amount</dt>
                <dd>{money(p.face_amount)}</dd>
                <dt>Issued</dt>
                <dd>{dateLabel(p.issue_date)}</dd>
                <dt>Effective</dt>
                <dd>{dateLabel(p.effective_date)}</dd>
                <dt>Conversion deadline</dt>
                <dd>{dateLabel(p.term_conversion_ending)}</dd>
                <dt>Level period ends</dt>
                <dd>{dateLabel(p.end_of_level_period)}</dd>
                <dt>Source</dt>
                <dd>
                  {p.source_tab || "Unknown tab"} · row{" "}
                  {p.source_row_reference || "unknown"}
                </dd>
              </dl>
            </article>
          ))}
        </div>
        {!policies.length && <p>No policies linked to this person.</p>}
      </section>
      <section className="panel">
        <h2>Private document references</h2>
        <p className="muted">
          Open your own TeraBox account and navigate to the folder path below.
          References do not grant access. No public sharing links are stored or
          opened.
        </p>
        {documents.map((d) => (
          <article className="document" key={d.id}>
            <strong>{d.file_name}</strong>
            <small>
              {d.document_type || "Document"} · {dateLabel(d.document_date)} ·{" "}
              {data.policies.find((p) => p.id === d.policy_id)?.policy_number ||
                "Client record"}
            </small>
            <code>
              {privateFolder(d.source_folder)
                ? d.source_folder
                : "No verified private folder path — confirm manually"}
            </code>
          </article>
        ))}
        {!documents.length && <p>No document references recorded.</p>}
        {writable && (
          <form
            className="inline-form"
            onSubmit={(e) => {
              e.preventDefault();
              act(async () => {
                if (!privateFolder(folder))
                  throw new Error(
                    "Enter a folder path starting with /, not a public sharing URL.",
                  );
                await save("client_documents", {
                  client_id: client.id,
                  file_name: docName.trim(),
                  source_system: "TeraBox",
                  source_folder: folder.trim(),
                });
                setFolder("");
                setDocName("");
                setMessage("Private folder reference saved.");
              });
            }}
          >
            <label>
              Reference label
              <input
                required
                value={docName}
                onChange={(e) => setDocName(e.target.value)}
                maxLength={200}
              />
            </label>
            <label>
              Private folder path
              <input
                required
                placeholder="/PremierSynergy/Client folder"
                value={folder}
                onChange={(e) => setFolder(e.target.value)}
                maxLength={1000}
              />
            </label>
            <button disabled={busy || !docName.trim()}>Save reference</button>
          </form>
        )}
      </section>
      <div className="detail-grid">
        <section className="panel">
          <h2>Record a review</h2>
          {!writable && (
            <p>Read-only access. Contact an owner to request changes.</p>
          )}
          <fieldset disabled={!writable || busy}>
            <label>
              Review scope
              <select
                value={policy}
                onChange={(e) => setPolicy(e.target.value)}
              >
                <option value="">Entire client relationship</option>
                {policies.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.carrier} · {p.policy_number}
                  </option>
                ))}
              </select>
            </label>
            <div className="checklist">
              {checklistItems.map((item) => (
                <label key={item}>
                  <input
                    type="checkbox"
                    checked={!!checklist[item]}
                    onChange={(e) =>
                      setChecklist({ ...checklist, [item]: e.target.checked })
                    }
                  />
                  {item}
                </label>
              ))}
            </div>
            <label>
              Findings / review notes
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={4}
                maxLength={10000}
                placeholder="Record what you reviewed and anything that needs attention."
              />
            </label>
            <label>
              Next review date
              <input
                type="date"
                value={next}
                onChange={(e) => setNext(e.target.value)}
              />
            </label>
            <div className="button-row">
              <button
                disabled={!notes.trim()}
                onClick={() => record("in_progress")}
              >
                Save in progress
              </button>
              <button
                className="primary-button"
                disabled={
                  !notes.trim() || !checklistItems.every((i) => checklist[i])
                }
                onClick={() => record("completed")}
              >
                Complete review
              </button>
            </div>
            <small>
              Completion requires all checklist items and a review note. Next
              review date is recorded in history; create a task for an
              actionable reminder.
            </small>
          </fieldset>
        </section>
        <section className="panel">
          <h2>Review history & notes</h2>
          {reviews.map((r) => (
            <article className="history" key={r.id}>
              <span className={`badge ${r.review_status}`}>
                {statusLabel(r.review_status)}
              </span>
              <small>
                {dateLabel(r.reviewed_at)} ·{" "}
                {r.policy_id
                  ? data.policies.find((p) => p.id === r.policy_id)
                      ?.policy_number
                  : "Client relationship"}{" "}
                · Reviewer {r.reviewed_by || "Demo staff"}
              </small>
              <p className="preserve-lines">{r.notes || "No notes"}</p>
              <small>
                {Object.entries(r.checklist || {})
                  .filter(([, v]) => v)
                  .map(([k]) => k)
                  .join(" · ")}
              </small>
              {r.next_review_date && (
                <small>Next review: {dateLabel(r.next_review_date)}</small>
              )}
            </article>
          ))}
          {!reviews.length && <p>No reviews recorded yet.</p>}
        </section>
      </div>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="success">
          {message}
        </p>
      )}
    </>
  );
}
