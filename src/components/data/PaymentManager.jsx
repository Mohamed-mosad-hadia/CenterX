import { useEffect, useState } from 'react';
import { api } from '../../services/api.js';
import { getLocalDateIso } from '../../utils/dateUtils.js';
import Button from '../common/Button.jsx';
import Modal from '../common/Modal.jsx';

export default function PaymentManager({ student, onClose, notify }) {
  const [rows, setRows] = useState([]);
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getLocalDateIso);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const path = student ? '/students/' + encodeURIComponent(student.id) + '/payments' : null;

  useEffect(() => {
    if (!path) return;
    let active = true;
    api(path).then(items => { if (active) setRows(items); })
      .catch(err => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [path]);

  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError('');
    try {
      await api(path, 'POST', { date, amount, notes });
      setAmount('');
      setNotes('');
      notify('تم تسجيل الدفعة');
      setRows(await api(path));
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (!student) return null;
  return <Modal open onClose={onClose} title={`دفعات الطالب: ${student.name}`} size="md">
    <form className="form-grid" onSubmit={submit}>
      {error && <p role="alert" className="form-error span-2">{error}</p>}
      <label className="field">تاريخ الدفع<input type="date" required value={date} onChange={e => setDate(e.target.value)} /></label>
      <label className="field">المبلغ بالجنيه<input type="number" min="0.01" step="0.01" required value={amount} onChange={e => setAmount(e.target.value)} /></label>
      <label className="field span-2">ملاحظة اختيارية<input maxLength={500} value={notes} onChange={e => setNotes(e.target.value)} /></label>
      <Button type="submit" variant="primary" disabled={saving}>تسجيل الدفعة</Button>
    </form>
    {rows.length ? <ul>{rows.map(row => <li key={row.id}><bdi>{row.date}</bdi> · {row.amount_minor / 100} ج.م. {row.notes}</li>)}</ul> : <p>لا توجد دفعات مسجلة.</p>}
  </Modal>;
}
