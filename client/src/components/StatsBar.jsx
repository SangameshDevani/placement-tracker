import { STATUSES, formatDate, daysUntil } from '../utils.js';

export default function StatsBar({ stats, activeStatus, onSelectStatus }) {
  if (!stats) return null;

  return (
    <section aria-label="Summary">
      <div className="stats">
        <button
          className={`stat ${activeStatus === '' ? 'selected' : ''}`}
          onClick={() => onSelectStatus('')}
        >
          <span className="stat-num">{stats.total}</span>
          <span className="stat-label">All</span>
        </button>
        {STATUSES.map((s) => (
          <button
            key={s}
            className={`stat ${activeStatus === s ? 'selected' : ''}`}
            onClick={() => onSelectStatus(activeStatus === s ? '' : s)}
          >
            <span className="stat-num">{stats.byStatus[s]}</span>
            <span className="stat-label">{s}</span>
          </button>
        ))}
      </div>

      {(stats.overdue > 0 || stats.upcoming.length > 0) && (
        <div className="reminders">
          {stats.overdue > 0 && (
            <p className="reminder danger">
              {stats.overdue} overdue deadline{stats.overdue > 1 ? 's' : ''}
            </p>
          )}
          {stats.upcoming.map((u) => {
            const d = daysUntil(u.deadline);
            return (
              <p key={u._id} className="reminder">
                <strong>{u.company}</strong> ({u.status}) due {formatDate(u.deadline)}
                {d === 0 ? ' — today' : d === 1 ? ' — tomorrow' : ` — in ${d} days`}
              </p>
            );
          })}
        </div>
      )}
    </section>
  );
}
