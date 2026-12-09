import { t } from '../../i18n/language.js';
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
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const path = student ? '/students/' + encodeURIComponent(student.id) + '/payments' : null;

  useEffect(() => {
    if (!path) return;
    let active = true;
    api(path).then(items => { if (active) setRows(items); })
      .catch(err => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [path]);

  async function submit(event) {
    event.preventDefault();
    if (loading || saving) return;
    setSaving(true);
    setError('');
    try {
      const { payment } = await api(path, 'POST', { date, amount, notes });
      setRows(current => [payment, ...current].sort((a, b) => b.date.localeCompare(a.date)));
      setAmount('');
      setNotes('');
      notify(t("تم تسجيل الدفعة"));
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (!student) return null;
  return <Modal open onClose={onClose} title={t("دفعات الطالب: {}", student.name)} size="md">
    <form className="form-grid" onSubmit={submit}>
      {error && <p role="alert" className="form-error span-2">{t(error)}</p>}
      <label className="field">{t("تاريخ الدفع")}<input type="date" required value={date} onChange={e => setDate(e.target.value)} /></label>
      <label className="field">{t("المبلغ بالجنيه")}<input type="number" min="0.01" step="0.01" required value={amount} onChange={e => setAmount(e.target.value)} /></label>
      <label className="field span-2">{t("ملاحظة اختيارية")}<input maxLength={500} value={notes} onChange={e => setNotes(e.target.value)} /></label>
      <Button type="submit" variant="primary" disabled={loading || saving}>{t("تسجيل الدفعة")}</Button>
    </form>
    {rows.length ? <ul>{rows.map(row => <li key={row.id}><bdi>{row.date}</bdi> · {row.amount_minor / 100}{t("ج.م.")}{row.notes}</li>)}</ul> : <p>{t("لا توجد دفعات مسجلة.")}</p>}
  </Modal>;
}
