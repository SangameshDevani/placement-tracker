import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import StatsBar from '../components/StatsBar.jsx';
import Filters from '../components/Filters.jsx';
import ApplicationTable from '../components/ApplicationTable.jsx';
import ApplicationForm from '../components/ApplicationForm.jsx';
import HistoryModal from '../components/HistoryModal.jsx';
import { localDateString } from '../utils.js';

const DEFAULT_FILTERS = { q: '', status: '', sort: 'newest', page: 1 };

// Strip empty strings before sending; the API treats "" and null as "clear this field".
const toPayload = (form) =>
  Object.fromEntries(Object.entries(form).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]));

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [debouncedQ, setDebouncedQ] = useState('');
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null); // null = closed, {} = new, app = edit
  const [historyId, setHistoryId] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const historyApplication = items.find((app) => app._id === historyId);

  // Debounce the search box so we don't fire a request per keystroke.
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(filters.q), 300);
    return () => clearTimeout(t);
  }, [filters.q]);

  const loadStats = useCallback(() => {
    api.stats({ today: localDateString() }).then(({ data }) => setStats(data)).catch(() => {});
  }, []);

  const loadList = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.listApplications({
        q: debouncedQ,
        status: filters.status,
        sort: filters.sort,
        page: filters.page,
        limit: 8,
      });
      setItems(res.data);
      setPagination(res.pagination);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [debouncedQ, filters.status, filters.sort, filters.page]);

  useEffect(() => { loadList(); }, [loadList]);
  useEffect(() => { loadStats(); }, [loadStats]);

  const refresh = () => { loadList(); loadStats(); };

  async function handleSave(form) {
    const payload = toPayload(form);
    if (editing?._id) await api.updateApplication(editing._id, payload);
    else await api.createApplication(payload);
    setEditing(null);
    refresh();
  }

  async function handleStatusChange(app, status) {
    setBusyId(app._id);
    try {
      await api.updateApplication(app._id, { status });
      refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(app) {
    if (!window.confirm(`Delete your ${app.company} application?`)) return;
    try {
      await api.deleteApplication(app._id);
      // If that was the last item on this page, step back one page.
      if (items.length === 1 && filters.page > 1) setFilters((f) => ({ ...f, page: f.page - 1 }));
      else refresh();
    } catch (err) {
      setError(err.message);
    }
  }

  const hasFilters = filters.q || filters.status;

  return (
    <div className="page">
      <header className="topbar">
        <div>
          <h1>Placement Tracker</h1>
          <p className="muted">Hi {user.name.split(' ')[0]}, here is where your applications stand.</p>
        </div>
        <div className="topbar-actions">
          <button className="btn primary" onClick={() => setEditing({})}>+ Add application</button>
          <button className="btn" onClick={logout}>Log out</button>
        </div>
      </header>

      <StatsBar
        stats={stats}
        activeStatus={filters.status}
        onSelectStatus={(status) => setFilters((f) => ({ ...f, status, page: 1 }))}
      />

      <Filters filters={filters} onChange={setFilters} />

      {error && <div className="alert" role="alert">{error}</div>}

      {loading && items.length === 0 ? (
        <p className="center-note">Loading…</p>
      ) : items.length === 0 ? (
        <div className="card empty">
          {hasFilters ? (
            <>
              <p>No applications match your filters.</p>
              <button className="btn" onClick={() => setFilters(DEFAULT_FILTERS)}>Clear filters</button>
            </>
          ) : (
            <>
              <p>No applications yet. Add the first company you are targeting.</p>
              <button className="btn primary" onClick={() => setEditing({})}>+ Add application</button>
            </>
          )}
        </div>
      ) : (
        <div className="card" style={{ opacity: loading ? 0.6 : 1 }}>
          <ApplicationTable
            items={items}
            busyId={busyId}
            onStatusChange={handleStatusChange}
            onEdit={setEditing}
            onDelete={handleDelete}
            onHistory={setHistoryId}
          />
          <div className="pagination">
            <button className="btn small" disabled={pagination.page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>
              ← Prev
            </button>
            <span className="muted small">
              Page {pagination.page} of {pagination.totalPages} · {pagination.total} total
            </span>
            <button className="btn small" disabled={pagination.page >= pagination.totalPages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>
              Next →
            </button>
          </div>
        </div>
      )}

      {editing && (
        <ApplicationForm
          application={editing._id ? editing : null}
          onSubmit={handleSave}
          onClose={() => setEditing(null)}
        />
      )}
      {historyApplication && (
        <HistoryModal application={historyApplication} onClose={() => setHistoryId(null)} />
      )}
    </div>
  );
}
