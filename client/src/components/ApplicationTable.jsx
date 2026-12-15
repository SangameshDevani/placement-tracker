import { ACTIVE, STATUSES, daysUntil, formatDate } from '../utils.js';

function DeadlineCell({ app }) {
  if (!app.deadline) return <span className="muted">—</span>;
  const d = daysUntil(app.deadline);
  const active = ACTIVE.includes(app.status);
  let cls = '';
  let hint = '';
  if (active && d < 0) {
    cls = 'danger-text';
    hint = ' (overdue)';
  } else if (active && d <= 3) {
    cls = 'warn-text';
    hint = d === 0 ? ' (today)' : ` (${d}d)`;
  }
  return <span className={cls}>{formatDate(app.deadline)}{hint}</span>;
}

export default function ApplicationTable({ items, onStatusChange, onEdit, onDelete, onHistory, busyId }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Company</th>
            <th>Role</th>
            <th>Status</th>
            <th>Deadline</th>
            <th>CTC (LPA)</th>
            <th aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {items.map((app) => (
            <tr key={app._id}>
              <td>
                <strong>{app.company}</strong>
                {app.location && <div className="muted small">{app.location}</div>}
              </td>
              <td>
                {app.jobLink ? (
                  <a href={app.jobLink} target="_blank" rel="noopener noreferrer">{app.role}</a>
                ) : (
                  app.role
                )}
              </td>
              <td>
                <select
                  className={`status-select s-${app.status.replace(/\s+/g, '-').toLowerCase()}`}
                  value={app.status}
                  disabled={busyId === app._id}
                  onChange={(e) => onStatusChange(app, e.target.value)}
                  aria-label={`Status for ${app.company}`}
                >
                  {STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </td>
              <td><DeadlineCell app={app} /></td>
              <td>{app.ctc ?? '—'}</td>
              <td>
                <div className="actions">
                  <button className="btn small" onClick={() => onHistory(app._id)}>History</button>
                  <button className="btn small" onClick={() => onEdit(app)}>Edit</button>
                  <button className="btn small danger" onClick={() => onDelete(app)}>Delete</button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
