import { STATUSES } from '../utils.js';

export default function Filters({ filters, onChange }) {
  const set = (patch) => onChange({ ...filters, ...patch, page: 1 }); // any filter change resets to page 1

  return (
    <div className="filters">
      <input
        type="search"
        placeholder="Search company, role or location…"
        value={filters.q}
        onChange={(e) => set({ q: e.target.value })}
        aria-label="Search applications"
      />
      <select value={filters.status} onChange={(e) => set({ status: e.target.value })} aria-label="Filter by status">
        <option value="">All statuses</option>
        {STATUSES.map((s) => <option key={s}>{s}</option>)}
      </select>
      <select value={filters.sort} onChange={(e) => set({ sort: e.target.value })} aria-label="Sort by">
        <option value="newest">Newest first</option>
        <option value="deadline">Deadline (soonest)</option>
        <option value="company">Company (A–Z)</option>
      </select>
    </div>
  );
}
