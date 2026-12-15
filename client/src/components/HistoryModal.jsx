import { useEffect } from 'react';

export default function HistoryModal({ application, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <section className="card modal history-modal" role="dialog" aria-modal="true" aria-label={`${application.company} status history`}>
        <h2>{application.company} history</h2>
        {application.statusHistory?.length ? (
          <ol className="history-list">
            {application.statusHistory.map((entry, index) => (
              <li className="history-entry" key={`${entry.status}-${entry.changedAt || index}`}>
                <strong>{entry.status}</strong>
                <time className="muted small" dateTime={entry.changedAt || undefined}>
                  {entry.changedAt ? new Date(entry.changedAt).toLocaleString('en-IN') : 'Date unavailable'}
                </time>
              </li>
            ))}
          </ol>
        ) : (
          <p className="muted">No status history available.</p>
        )}
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose}>Close</button>
        </div>
      </section>
    </div>
  );
}
