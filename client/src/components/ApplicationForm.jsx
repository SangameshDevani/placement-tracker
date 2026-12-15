










import { useEffect, useRef, useState } from 'react';
import { STATUSES, fieldErrors, toDateInput } from '../utils.js';

const EMPTY = {
  company: '', role: '', status: 'Wishlist', location: '', ctc: '',
  jobLink: '', deadline: '', appliedDate: '', notes: '',
};

// Defined at module level on purpose: a component declared inside another component gets a new
// identity every render, which would remount the inputs and drop focus on each keystroke.
function Field({ label, error, children }) {
  return (
    <label>
      {label}
      {children}
      {error && <span className="field-error">{error}</span>}
    </label>
  );
}

// Modal form used for both "add" (application = null) and "edit".
export default function ApplicationForm({ application, onSubmit, onClose }) {
  const isEdit = Boolean(application);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const firstField = useRef(null);

  useEffect(() => {
    setForm(
      application
        ? {
            ...EMPTY,
            ...Object.fromEntries(
              Object.keys(EMPTY).map((k) => [k, application[k] ?? ''])
            ),
            deadline: toDateInput(application.deadline),
            appliedDate: toDateInput(application.appliedDate),
          }
        : EMPTY
    );
    firstField.current?.focus();
  }, [application]);

  // Close on Escape
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const onChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setError('');
    setErrors({});
    // Client-side check for the two required fields; the server validates everything else.
    const missing = {};
    if (!form.company.trim()) missing.company = 'Company is required';
    if (!form.role.trim()) missing.role = 'Role is required';
    if (Object.keys(missing).length) return setErrors(missing);

    setSaving(true);
    try {
      await onSubmit(form);
    } catch (err) {
      setError(err.message);
      setErrors(fieldErrors(err));
      setSaving(false);
    }
  }

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="card modal" onSubmit={submit} noValidate role="dialog" aria-modal="true" aria-label={isEdit ? 'Edit application' : 'Add application'}>
        <h2>{isEdit ? 'Edit application' : 'Add application'}</h2>
        {error && <div className="alert" role="alert">{error}</div>}

        <div className="grid">
          <Field error={errors.company} label="Company *">
            <input ref={firstField} name="company" value={form.company} onChange={onChange} maxLength={100} />
          </Field>
          <Field error={errors.role} label="Role *">
            <input name="role" value={form.role} onChange={onChange} maxLength={100} />
          </Field>
          <Field error={errors.status} label="Status">
            <select name="status" value={form.status} onChange={onChange}>
              {STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </Field>
          <Field error={errors.location} label="Location">
            <input name="location" value={form.location} onChange={onChange} maxLength={100} />
          </Field>
          <Field error={errors.ctc} label="CTC (LPA)">
            <input name="ctc" type="number" min="0" step="0.1" value={form.ctc} onChange={onChange} />
          </Field>
          <Field error={errors.deadline} label="Deadline">
            <input name="deadline" type="date" value={form.deadline} onChange={onChange} />
          </Field>
          <Field error={errors.appliedDate} label="Applied on">
            <input name="appliedDate" type="date" value={form.appliedDate} onChange={onChange} />
          </Field>
          <Field error={errors.jobLink} label="Job link">
            <input name="jobLink" type="url" placeholder="https://…" value={form.jobLink} onChange={onChange} />
          </Field>
        </div>

        <Field error={errors.notes} label="Notes">
          <textarea name="notes" rows={3} value={form.notes} onChange={onChange} maxLength={2000} />
        </Field>

        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button className="btn primary" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
        </div>
      </form>
    </div>
  );
}
