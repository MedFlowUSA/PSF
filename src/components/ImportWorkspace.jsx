import { useState } from "react";
import { parseCSV, classifyRow } from "../lib/review.js";
import { statusLabel } from "../App.jsx";
const fields = {
  full_name: "Client name (required)",
  primary_email: "Email",
  primary_phone: "Phone",
  carrier: "Carrier",
  policy_number: "Policy number",
  product_name: "Product",
  owner_name: "Owner (unconfirmed)",
  insured_name: "Insured (unconfirmed)",
};
export default function ImportWorkspace({ data, save, demo, actor }) {
  const [parsed, setParsed] = useState(null),
    [mapping, setMapping] = useState({}),
    [source, setSource] = useState(""),
    [tab, setTab] = useState(""),
    [offset, setOffset] = useState(1);
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [batchId, setBatchId] = useState(null),
    [message, setMessage] = useState("");
  async function fileChanged(e) {
    setError("");
    setParsed(null);
    setBatchId(null);
    const file = e.target.files[0];
    if (!file) return;
    try {
      if (file.size > 2 * 1024 * 1024)
        throw new Error("Use a CSV smaller than 2 MB.");
      const p = parseCSV(await file.text());
      if (p.rows.length > 1000)
        throw new Error("Use a batch of at most 1,000 rows.");
      setParsed(p);
      setSource(file.name);
      setMapping(
        Object.fromEntries(
          Object.keys(fields).map((f) => [f, p.headers.includes(f) ? f : ""]),
        ),
      );
    } catch (e) {
      setError(e.message);
    }
  }
  const candidates = [];
  const preview =
    parsed?.rows.map((row) => {
      const mapped = Object.fromEntries(
        Object.entries(mapping)
          .filter(([, column]) => column)
          .map(([field, column]) => [
            field,
            row.cells[parsed.headers.indexOf(column)]?.trim() || "",
          ]),
      );
      const result = classifyRow(mapped, data, candidates);
      candidates.push(mapped);
      return { ...row, mapped, ...result };
    }) || [];
  const used = Object.values(mapping).filter(Boolean),
    mappingValid = !!mapping.full_name && new Set(used).size === used.length;
  async function stage(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      // Each row has a stable ID for retry after partial network failures.
      const id = batchId || crypto.randomUUID();
      if (!batchId) {
        await save("import_batches", {
          id,
          source_name: source,
          source_type: "csv",
          source_tab: tab.trim(),
          header_row: Number(offset),
          import_status: "staged",
          rows_seen: preview.length,
          rows_needing_review: preview.length,
          started_by: actor || null,
        });
        setBatchId(id);
      }
      for (let i = 0; i < preview.length; i++) {
        const r = preview[i],
          rowId = `${id.slice(0, 24)}${(i + 1).toString(16).padStart(12, "0")}`;
        if (data.import_rows.some((x) => x.id === rowId)) continue;
        await save("import_rows", {
          id: rowId,
          batch_id: id,
          source_tab: tab.trim(),
          source_row: r.row + Number(offset) - 1,
          raw_data: Object.fromEntries(
            parsed.headers.map((h, j) => [h, r.cells[j]]),
          ),
          mapped_data: r.mapped,
          match_status: r.status,
          match_reason: r.reason,
        });
      }
      setMessage(
        "Rows staged for manual review. No client or policy records were created.",
      );
      setParsed(null);
      setBatchId(null);
    } catch (e) {
      setError(
        `${e.message} Any saved rows remain staged. Retry to save remaining rows.`,
      );
    } finally {
      setBusy(false);
    }
  }
  async function resolve(row, status) {
    setBusy(true);
    setError("");
    try {
      await save(
        "import_rows",
        {
          id: row.id,
          match_status: status,
          resolved_by: actor || null,
          resolved_at: new Date().toISOString(),
        },
        true,
      );
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <p className="eyebrow">DATA INTAKE</p>
      <h1>Import with a clear paper trail.</h1>
      <p className="subheading">
        Preview, map, then stage for review. People and policies remain
        separate.
      </p>
      <section className="panel">
        <h2>1. Select a spreadsheet export</h2>
        <p>
          Export one source tab as UTF-8 CSV. XLSX workbooks are not supported
          in this first version. Keep the original tab name and header row
          number.{" "}
          {demo
            ? "Use synthetic files only; staged rows reset on refresh."
            : "Only owners and admins can stage rows."}
        </p>
        <fieldset disabled={busy || !!batchId}>
          <label>
            CSV file
            <input type="file" accept=".csv,text/csv" onChange={fileChanged} />
          </label>
        </fieldset>
        {parsed && (
          <form onSubmit={stage}>
            <fieldset disabled={busy || !!batchId}>
              <div className="filters">
                <label>
                  Original source filename
                  <input
                    required
                    value={source}
                    onChange={(e) => setSource(e.target.value)}
                  />
                </label>
                <label>
                  Original tab name
                  <input
                    required
                    value={tab}
                    onChange={(e) => setTab(e.target.value)}
                  />
                </label>
                <label>
                  Original header row
                  <input
                    required
                    type="number"
                    min="1"
                    max="1000000"
                    value={offset}
                    onChange={(e) => setOffset(e.target.value)}
                  />
                </label>
              </div>
              <h2>2. Map fields</h2>
              <div className="mapping-grid">
                {Object.entries(fields).map(([field, label]) => (
                  <label key={field}>
                    {label}
                    <select
                      value={mapping[field]}
                      onChange={(e) =>
                        setMapping({ ...mapping, [field]: e.target.value })
                      }
                    >
                      <option value="">Do not map</option>
                      {parsed.headers.map((h) => (
                        <option key={h}>{h}</option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
            </fieldset>
            <h2>3. Preview & stage</h2>
            <p>
              All {preview.length} rows require manual identity review. Possible
              duplicates are flagged against saved records and this batch.
              Nothing is matched or merged automatically.
            </p>
            {!mappingValid && (
              <p className="error">
                Map the client name and use each source column at most once.
              </p>
            )}
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Source row</th>
                    <th>Name / contact</th>
                    <th>Policy</th>
                    <th>Result</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.slice(0, 50).map((r) => (
                    <tr key={r.row}>
                      <td>
                        {tab || "Tab required"}!{r.row + Number(offset) - 1}
                      </td>
                      <td>
                        {r.mapped.full_name || "Missing name"}
                        <small>{r.mapped.primary_email}</small>
                      </td>
                      <td>
                        {r.mapped.carrier} {r.mapped.policy_number}
                      </td>
                      <td>
                        <span className={`badge ${r.status}`}>
                          {statusLabel(r.status)}
                        </span>
                        <small>{r.reason}</small>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>
              Showing the first {Math.min(50, preview.length)} rows. Every raw
              row and mapped field is retained during staging.
            </p>
            <button
              className="primary-button"
              disabled={busy || !mappingValid || !tab.trim() || !source.trim()}
            >
              {busy
                ? "Staging…"
                : batchId
                  ? "Retry remaining rows"
                  : "Stage rows for manual review"}
            </button>
          </form>
        )}
      </section>
      <section className="panel">
        <h2>Manual review queue</h2>
        <p>
          Compare the original sheet with authoritative policy and contact
          information. Rejected rows remain traceable. Confirmed candidates
          remain staged; promotion into people and policies requires a reviewed
          transactional import and is not enabled here.
        </p>
        {data.import_rows.map((row) => (
          <article className="history" key={row.id}>
            <strong>{row.mapped_data?.full_name || "Missing name"}</strong>
            <small>
              {
                data.import_batches.find((b) => b.id === row.batch_id)
                  ?.source_name
              }{" "}
              · {row.source_tab}!{row.source_row} · {row.match_status}
            </small>
            <p>{row.match_reason}</p>
            <details>
              <summary>Original fields & mapping</summary>
              <pre>
                {JSON.stringify(
                  { raw: row.raw_data, mapped: row.mapped_data },
                  null,
                  2,
                )}
              </pre>
            </details>
            {["manual_review", "invalid"].includes(row.match_status) && (
              <div className="button-row">
                <button
                  disabled={busy}
                  onClick={() => resolve(row, "rejected")}
                >
                  Reject row
                </button>
                <button
                  disabled={busy || row.match_status === "invalid"}
                  onClick={() => resolve(row, "confirmed_candidate")}
                >
                  Confirm candidate for later import
                </button>
              </div>
            )}
          </article>
        ))}
        {!data.import_rows.length && <p>No staged rows yet.</p>}
      </section>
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
