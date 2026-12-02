import { isSupabaseConfigured } from "./lib/supabase.js";

const navItems = [
  { label: "Review queue", icon: "▦", active: true },
  { label: "All clients", icon: "♙" },
  { label: "Follow-ups", icon: "◷" },
];

function App() {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="/" aria-label="PSF Client Review home">
          <span className="brand-mark">P</span>
          <span>
            <strong>PSF</strong>
            <small>CLIENT REVIEW</small>
          </span>
        </a>

        <div className="workspace-label">WORKSPACE</div>
        <nav className="main-nav" aria-label="Main navigation">
          {navItems.map((item) => (
            <button
              className={item.active ? "nav-item active" : "nav-item"}
              key={item.label}
              type="button"
            >
              <span className="nav-icon" aria-hidden="true">{item.icon}</span>
              {item.label}
              {item.active && <span className="nav-count">—</span>}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="secure-note">
            <span className="secure-icon" aria-hidden="true">✓</span>
            <div>
              <strong>Private workspace</strong>
              <small>Access-controlled client records</small>
            </div>
          </div>
          <div className="profile-row">
            <span className="avatar">PS</span>
            <span><strong>PSF Team</strong><small>Workspace</small></span>
            <span className="profile-menu" aria-hidden="true">···</span>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb"><span>Workspace</span><b>/</b><strong>Review queue</strong></div>
          <div className="topbar-actions">
            <span className={isSupabaseConfigured ? "connection-pill connected" : "connection-pill"}>
              <span className="connection-dot" />
              {isSupabaseConfigured ? "Supabase configured" : "Setup needed"}
            </span>
            <button className="help-button" type="button" aria-label="Help">?</button>
          </div>
        </header>

        <section className="page-content">
          <div className="page-heading">
            <div>
              <p className="eyebrow">CLIENT SERVICES</p>
              <h1>Good morning.</h1>
              <p className="subheading">Your client review workspace is ready to set up.</p>
            </div>
            <button className="primary-button" type="button" disabled>
              <span aria-hidden="true">＋</span> Add client
            </button>
          </div>

          <section className="stat-grid" aria-label="Client overview">
            <article className="stat-card">
              <div className="stat-top"><span>Review queue</span><span className="stat-icon lavender">▦</span></div>
              <strong className="stat-value">—</strong>
              <span className="stat-foot">Connect your client records to begin</span>
            </article>
            <article className="stat-card">
              <div className="stat-top"><span>Active policies</span><span className="stat-icon mint">◈</span></div>
              <strong className="stat-value">—</strong>
              <span className="stat-foot">Policy totals will appear here</span>
            </article>
            <article className="stat-card">
              <div className="stat-top"><span>Follow-ups due</span><span className="stat-icon amber">◷</span></div>
              <strong className="stat-value">—</strong>
              <span className="stat-foot">Tasks will be organized by due date</span>
            </article>
          </section>

          <section className="queue-panel">
            <div className="queue-header">
              <div>
                <h2>Clients to review</h2>
                <p>Search and work through your client list one record at a time.</p>
              </div>
              <div className="queue-tools">
                <label className="search-box">
                  <span aria-hidden="true">⌕</span>
                  <input type="search" placeholder="Search clients" disabled />
                  <kbd>⌘ K</kbd>
                </label>
                <button className="filter-button" type="button" disabled>Filter <span aria-hidden="true">☷</span></button>
              </div>
            </div>
            <div className="empty-state">
              <div className="empty-icon" aria-hidden="true">♙</div>
              <h3>No client records connected yet</h3>
              <p>
                This starter contains no client data. Configure a dedicated Supabase project,
                review the draft schema, then import a small staging batch.
              </p>
              <a href="https://github.com/MedFlowUSA/PSF/blob/main/docs/PROJECT_HANDOFF.md">
                Read the setup guide <span aria-hidden="true">↗</span>
              </a>
            </div>
          </section>

          <div className="bottom-note">
            <span className="note-check" aria-hidden="true">✓</span>
            <span>Designed for focused reviews: client details, policies, documents, notes, and next steps in one place.</span>
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;
