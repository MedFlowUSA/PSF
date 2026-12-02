import { useEffect, useState } from "react";
import { supabase, isSupabaseConfigured } from "./lib/supabase.js";
import { demoData } from "./lib/demo.js";
import { emptyData, reviewStatus, today } from "./lib/review.js";
import { loadWorkspace, writeRow } from "./lib/data.js";
import ClientProfile from "./components/ClientProfile.jsx";
import ImportWorkspace from "./components/ImportWorkspace.jsx";

export const statusLabel = (v) =>
  ({
    not_started: "Not started",
    in_progress: "In progress",
    completed: "Reviewed",
    manual_review: "Manual review",
    invalid: "Invalid",
  })[v] || v;
export const dateLabel = (v) =>
  v
    ? new Date(v.length === 10 ? `${v}T12:00:00` : v).toLocaleDateString()
    : "Not recorded";
const route = () => window.location.hash.slice(1) || "/queue";
export default function App() {
  const [path, setPath] = useState(route),
    [session, setSession] = useState(null),
    [profile, setProfile] = useState(null);
  const [demo, setDemo] = useState(!isSupabaseConfigured),
    [data, setData] = useState(emptyData);
  const [loading, setLoading] = useState(isSupabaseConfigured),
    [authChecked, setAuthChecked] = useState(!isSupabaseConfigured),
    [error, setError] = useState("");
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [busy, setBusy] = useState(false);
  const [search, setSearch] = useState(""),
    [status, setStatus] = useState("all"),
    [carrier, setCarrier] = useState("all"),
    [sort, setSort] = useState("name");
  useEffect(() => {
    const change = () => setPath(route());
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  useEffect(() => {
    if (!supabase) return;
    let live = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (live) {
        setSession(data.session);
        setAuthChecked(true);
        if (error) setError("Could not restore session. Please sign in.");
      }
    });
    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, next) => {
        setSession((prev) => (prev?.user.id === next?.user.id ? prev : next));
        setAuthChecked(true);
      },
    );
    return () => {
      live = false;
      listener.subscription.unsubscribe();
    };
  }, []);
  useEffect(() => {
    let live = true;
    setError("");
    setProfile(null);
    setData(emptyData());
    if (demo) {
      setData(demoData());
      setLoading(false);
      return;
    }
    if (!authChecked) return;
    if (!session) {
      setLoading(false);
      return;
    }
    setLoading(true);
    (async () => {
      const { data: staff, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", session.user.id)
        .single();
      if (error || !staff?.is_active)
        throw new Error(
          "Your account needs an active staff profile. Ask the workspace owner for access.",
        );
      const records = await loadWorkspace(
        ["owner", "admin"].includes(staff.role),
      );
      if (live) {
        setProfile(staff);
        setData(records);
      }
    })()
      .catch((e) => {
        if (live) setError(e.message);
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [session, demo, authChecked]);
  async function save(table, row, update = false) {
    const record = demo
      ? { ...row, id: row.id || crypto.randomUUID() }
      : await writeRow(table, row, update);
    setData((prev) => ({
      ...prev,
      [table]: update
        ? prev[table].map((r) => (r.id === record.id ? { ...r, ...record } : r))
        : [...prev[table], record],
    }));
    return record;
  }
  async function signIn(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
      setPassword("");
    } catch {
      setError(
        "Unable to sign in. Check your credentials and Supabase configuration.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      setError("Sign out failed. Please retry.");
      return;
    }
    setData(emptyData());
    setProfile(null);
  }
  const writable = demo || ["owner", "admin", "agent"].includes(profile?.role),
    admin = demo || ["owner", "admin"].includes(profile?.role);
  const selectedId = path.startsWith("/clients/") ? path.slice(9) : null,
    client = data.clients.find((c) => c.id === selectedId);
  const related = (id) =>
    data.policies.filter((p) =>
      [p.client_id, p.owner_client_id, p.insured_client_id].includes(id),
    );
  const due = data.follow_up_tasks.filter(
    (t) =>
      t.task_status !== "completed" &&
      t.due_at &&
      t.due_at.slice(0, 10) <= today(),
  );
  const latest = (id) =>
    data.policy_reviews
      .filter((r) => r.client_id === id)
      .map((r) => r.reviewed_at)
      .sort()
      .at(-1) || "";
  const clients = data.clients
    .filter(
      (c) =>
        [
          c.full_name,
          c.primary_email,
          c.primary_phone,
          ...related(c.id).flatMap((p) => [p.policy_number, p.carrier]),
        ]
          .join(" ")
          .toLowerCase()
          .includes(search.toLowerCase()) &&
        (status === "all" ||
          reviewStatus(c.id, data.policy_reviews) === status) &&
        (carrier === "all" || related(c.id).some((p) => p.carrier === carrier)),
    )
    .sort((a, b) =>
      sort === "name"
        ? a.full_name.localeCompare(b.full_name)
        : sort === "status"
          ? reviewStatus(a.id, data.policy_reviews).localeCompare(
              reviewStatus(b.id, data.policy_reviews),
            )
          : latest(a.id).localeCompare(latest(b.id)),
    );
  if (!authChecked || loading)
    return (
      <main className="auth-panel">
        <h1>PremierSynergy</h1>
        <p role="status">Loading workspace…</p>
      </main>
    );
  if (!demo && (!session || !profile))
    return (
      <main className="auth-panel">
        <span className="brand-mark">P</span>
        <p className="eyebrow">PREMIER SYNERGY FINANCIAL</p>
        <h1>Staff sign in</h1>
        <p>Use your invited staff account to access the review workspace.</p>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        {!session ? (
          <form onSubmit={signIn}>
            <label>
              Email
              <input
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <label>
              Password
              <input
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            <button className="primary-button" disabled={busy}>
              {busy ? "Signing in…" : "Sign in"}
            </button>
          </form>
        ) : (
          <button onClick={signOut}>Sign out</button>
        )}
        <button className="text-button" onClick={() => setDemo(true)}>
          Explore synthetic demo
        </button>
      </main>
    );
  const view = selectedId
    ? "Client profile"
    : path === "/import"
      ? "Spreadsheet import"
      : path === "/tasks"
        ? "Follow-ups"
        : "Review queue";
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#/queue" aria-label="PremierSynergy home">
          <span className="brand-mark">P</span>
          <span>
            <strong>PremierSynergy</strong>
            <small>CLIENT REVIEW</small>
          </span>
        </a>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="main-nav" aria-label="Main navigation">
          {[
            ["/queue", "Review queue", "▦"],
            ["/tasks", "Follow-ups", "◷"],
            ...(admin ? [["/import", "Import workspace", "↥"]] : []),
          ].map(([href, label, icon]) => (
            <a
              key={href}
              aria-label={label}
              aria-current={path === href ? "page" : undefined}
              className={`nav-item ${path === href ? "active" : ""}`}
              href={`#${href}`}
            >
              <span className="nav-icon" aria-hidden="true">
                {icon}
              </span>
              <span>{label}</span>
            </a>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="secure-note">
            <div>
              <strong>{demo ? "Synthetic demo" : "Staff workspace"}</strong>
              <small>
                {demo
                  ? "Changes reset on refresh"
                  : "Access controlled by Supabase RLS"}
              </small>
            </div>
          </div>
          <div className="profile-row">
            <span className="avatar">PS</span>
            <span>
              <strong>
                {demo ? "Demo staff" : profile?.display_name || "Staff member"}
              </strong>
              <small>{demo ? "Sample data only" : profile?.role}</small>
            </span>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            Workspace <b>/</b>
            <strong>{view}</strong>
          </div>
          <div className="topbar-actions">
            <span className="connection-pill">
              {demo ? "DEMO MODE" : "STAGING WORKSPACE"}
            </span>
            {demo && isSupabaseConfigured ? (
              <button onClick={() => setDemo(false)}>Staff sign in</button>
            ) : !demo ? (
              <button onClick={signOut}>Sign out</button>
            ) : null}
          </div>
        </header>
        <div className="mode-banner">
          {demo
            ? "Demo mode · Fictional people and policies. Changes reset on refresh. Use synthetic import files only."
            : "Staging workspace · Use synthetic data until access and security reviews are complete."}
        </div>
        <section className="page-content">
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          {selectedId ? (
            client ? (
              <ClientProfile
                key={client.id}
                client={client}
                data={data}
                policies={related(client.id)}
                save={save}
                writable={writable}
                actor={profile?.id}
                demo={demo}
              />
            ) : (
              <div className="empty-state">
                <h1>Client not found</h1>
                <a href="#/queue">Return to queue</a>
              </div>
            )
          ) : path === "/import" ? (
            admin ? (
              <ImportWorkspace
                data={data}
                save={save}
                demo={demo}
                actor={profile?.id}
              />
            ) : (
              <p role="alert">Imports require owner or admin access.</p>
            )
          ) : path === "/tasks" ? (
            <>
              <p className="eyebrow">NEXT STEPS</p>
              <h1>Follow-ups</h1>
              <TaskList
                tasks={data.follow_up_tasks}
                clients={data.clients}
                save={save}
                writable={writable}
              />
            </>
          ) : (
            <>
              <div className="page-heading">
                <div>
                  <p className="eyebrow">CLIENT SERVICES</p>
                  <h1>A clearer view of every client.</h1>
                  <p className="subheading">
                    Review the details. Record your findings. Keep the next step
                    moving.
                  </p>
                </div>
                {admin && (
                  <a className="primary-button" href="#/import">
                    Import spreadsheet
                  </a>
                )}
              </div>
              <section className="stat-grid" aria-label="Workspace overview">
                {[
                  [
                    "Awaiting review",
                    data.clients.filter(
                      (c) =>
                        reviewStatus(c.id, data.policy_reviews) !== "completed",
                    ).length,
                    "Clients needing your attention",
                  ],
                  [
                    "Active policies",
                    data.policies.filter(
                      (p) => p.policy_status?.toLowerCase() === "active",
                    ).length,
                    "Across client relationships",
                  ],
                  [
                    "Follow-ups due",
                    due.length,
                    "Open tasks due today or earlier",
                  ],
                ].map(([title, n, foot]) => (
                  <article className="stat-card" key={title}>
                    <div className="stat-top">{title}</div>
                    <strong className="stat-value">{n}</strong>
                    <span className="stat-foot">{foot}</span>
                  </article>
                ))}
              </section>
              <section className="queue-panel">
                <div className="queue-header">
                  <div>
                    <h2>Client review queue</h2>
                    <p>
                      {clients.length} of {data.clients.length} clients
                    </p>
                  </div>
                </div>
                <div className="filters">
                  <label>
                    Search
                    <input
                      type="search"
                      placeholder="Name, contact or policy"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </label>
                  <label>
                    Review status
                    <select
                      aria-label="Review status"
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                    >
                      <option value="all">All statuses</option>
                      {["not_started", "in_progress", "completed"].map((s) => (
                        <option key={s} value={s}>
                          {statusLabel(s)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Carrier
                    <select
                      aria-label="Carrier"
                      value={carrier}
                      onChange={(e) => setCarrier(e.target.value)}
                    >
                      <option value="all">All carriers</option>
                      {[
                        ...new Set(
                          data.policies.map((p) => p.carrier).filter(Boolean),
                        ),
                      ].map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Sort by
                    <select
                      aria-label="Sort by"
                      value={sort}
                      onChange={(e) => setSort(e.target.value)}
                    >
                      <option value="name">Client name</option>
                      <option value="status">Review status</option>
                      <option value="review">Oldest review first</option>
                    </select>
                  </label>
                </div>
                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Client / contact</th>
                        <th>Policies</th>
                        <th>Review status</th>
                        <th>Next follow-up</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {clients.map((c) => {
                        const task = data.follow_up_tasks
                            .filter(
                              (t) =>
                                t.client_id === c.id &&
                                t.task_status !== "completed" &&
                                t.due_at,
                            )
                            .sort((a, b) =>
                              a.due_at.localeCompare(b.due_at),
                            )[0],
                          s = reviewStatus(c.id, data.policy_reviews);
                        return (
                          <tr key={c.id}>
                            <td>
                              <a
                                className="client-name"
                                href={`#/clients/${c.id}`}
                              >
                                {c.full_name}
                              </a>
                              <small>
                                {c.primary_email ||
                                  c.primary_phone ||
                                  "Contact needed"}
                              </small>
                            </td>
                            <td>
                              {related(c.id).length}
                              <small>
                                {[
                                  ...new Set(
                                    related(c.id).map((p) => p.carrier),
                                  ),
                                ].join(", ") || "No policies"}
                              </small>
                            </td>
                            <td>
                              <span className={`badge ${s}`}>
                                {statusLabel(s)}
                              </span>
                            </td>
                            <td>
                              {task ? dateLabel(task.due_at) : "—"}
                              <small>{task?.title}</small>
                            </td>
                            <td>
                              <a
                                href={`#/clients/${c.id}`}
                                aria-label={`Review ${c.full_name}`}
                              >
                                Open →
                              </a>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {!clients.length && (
                  <div className="empty-state">
                    <h3>
                      {data.clients.length
                        ? "No matching clients"
                        : "No clients yet"}
                    </h3>
                    <p>
                      {data.clients.length
                        ? "Try another search or filter."
                        : "Stage a synthetic spreadsheet to begin testing."}
                    </p>
                  </div>
                )}
              </section>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
export function TaskList({ tasks, clients, save, writable }) {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(null);
  async function toggle(t) {
    setBusy(t.id);
    setError("");
    try {
      await save(
        "follow_up_tasks",
        {
          id: t.id,
          task_status: t.task_status === "completed" ? "open" : "completed",
          completed_at:
            t.task_status === "completed" ? null : new Date().toISOString(),
        },
        true,
      );
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(null);
    }
  }
  return (
    <div className="task-list">
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {[...tasks]
        .sort((a, b) => (a.due_at || "9999").localeCompare(b.due_at || "9999"))
        .map((t) => (
          <article className="task" key={t.id}>
            <input
              type="checkbox"
              aria-label={`Complete ${t.title}`}
              checked={t.task_status === "completed"}
              disabled={!writable || !!busy}
              onChange={() => toggle(t)}
            />
            <div>
              <strong className={t.task_status === "completed" ? "done" : ""}>
                {t.title}
              </strong>
              <small>
                <a href={`#/clients/${t.client_id}`}>
                  {clients.find((c) => c.id === t.client_id)?.full_name}
                </a>{" "}
                · {dateLabel(t.due_at)} · {t.task_status}
              </small>
            </div>
          </article>
        ))}
      {!tasks.length && <p className="empty-copy">No follow-up tasks yet.</p>}
    </div>
  );
}
