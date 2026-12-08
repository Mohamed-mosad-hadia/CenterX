import { useEffect, useMemo, useRef, useState } from 'react';
import { QUICK_LECTURES, STAGES } from '../../constants/appConstants.js';
import { getLocalDateIso } from '../../utils/dateUtils.js';
import { hasErrors, normalizePhoneInput, validateStudent } from '../../utils/validationUtils.js';
import Button from '../common/Button.jsx';
import Modal from '../common/Modal.jsx';

const emptyForm = {
  id: '', name: '', username: '', password: '', stage: 'الصف الأول الثانوي', group: '', studentPhone: '', parentPhone: '', lastCall: '', lectureTitles: '', notes: '',
};

export default function StudentForm({ open, student, stageGroups, students, onClose, onSave, onAddGroup, notify }) {
  const errorSummary = useRef(null);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [customOpen, setCustomOpen] = useState(false);
  const [customGroup, setCustomGroup] = useState('');
  const [saving, setSaving] = useState(false);
  const groups = useMemo(() => {
    const values = new Set(stageGroups[form.stage] || []);
    students.filter((item) => item.stage === form.stage).forEach((item) => item.group && values.add(item.group));
    if (!values.size) values.add('مجموعة عامة');
    return [...values];
  }, [form.stage, stageGroups, students]);

  useEffect(() => {
    if (!open) return;
    const next = student ? {
      id: student.id, name: student.name || '', username: student.credentials?.username || '', password: '', stage: student.stage || STAGES[0], group: student.group || '', studentPhone: student.studentPhone || '', parentPhone: student.parentPhone || '', lastCall: student.lastCall || '', lectureTitles: (student.lectures || []).map((lecture) => lecture.title).join('، '), notes: student.notes || '',
    } : { ...emptyForm, lastCall: getLocalDateIso() };
    setForm(next);
    setErrors({});
    setCustomOpen(false);
    setCustomGroup('');
    setSaving(false);
  }, [open, student]);

  useEffect(() => {
    if (open && !groups.includes(form.group)) setForm((current) => ({ ...current, group: groups[0] || 'مجموعة عامة' }));
  }, [form.group, groups, open]);

  function change(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
    if (errors[name]) setErrors((current) => ({ ...current, [name]: '' }));
  }

  function showErrors(next) {
    setErrors(next);
    requestAnimationFrame(() => errorSummary.current?.focus());
  }

  const nameAlreadyExists = form.name.trim() && students.some(item =>
    item.id !== form.id && item.name.trim() === form.name.trim());

  async function submit(event) {
    event.preventDefault();
    const validation = validateStudent(form, {
      students,
      currentStudentId: student?.id || '',
      hasCredentials: Boolean(student?.credentials),
    });
    if (hasErrors(validation)) return showErrors(validation);
    setErrors({});
    setSaving(true);
    try {
      await onSave({ ...form, studentPhone: normalizePhoneInput(form.studentPhone), parentPhone: normalizePhoneInput(form.parentPhone) });
      onClose();
    } catch (error) {
      showErrors(error.fieldErrors && Object.keys(error.fieldErrors).length ? error.fieldErrors : { form: error.message || 'تعذر حفظ بيانات الطالب' });
    } finally {
      setSaving(false);
    }
  }

  async function addCustomGroup() {
    if (!customGroup.trim()) return notify('يرجى كتابة اسم المجموعة', 'error');
    if (!await onAddGroup(form.stage, customGroup)) return;
    change('group', customGroup.trim());
    setCustomGroup('');
    setCustomOpen(false);
  }

  return (
    <Modal open={open} onClose={onClose} title={student ? 'تعديل بيانات الطالب' : 'إضافة طالب جديد'} subtitle="أدخل البيانات الأساسية والمحاضرات، وسيتم الحفظ تلقائياً" size="lg">
      <form className="form-grid" onSubmit={submit} noValidate>
        {hasErrors(errors) && <div ref={errorSummary} className="form-error span-2" role="alert" tabIndex={-1}>{errors.form || "لم يتم الحفظ. راجع الحقول الموضحة أدناه."}</div>}
        <Field className="span-2" label="اسم الطالب بالكامل" error={errors.name}><input autoFocus value={form.name} onChange={(event) => change('name', event.target.value)} placeholder="مثال: أحمد محمد علي" />{nameAlreadyExists && <small>فيه طالب بنفس الاسم. تأكد من البيانات واختر اسم مستخدم مختلف.</small>}</Field>
        <Field label="اسم المستخدم" error={errors.username}><input dir="ltr" autoComplete="username" value={form.username} onChange={(event) => change('username', event.target.value)} placeholder="مثال: ahmed.ali" /></Field>
        <Field label={student?.credentials ? 'كلمة المرور الجديدة (اختياري)' : 'كلمة المرور الأولية'} error={errors.password}><input dir="ltr" type="password" autoComplete="new-password" value={form.password} onChange={(event) => change('password', event.target.value)} placeholder={student?.credentials ? 'اتركها فارغة للاحتفاظ بالحالية' : '8 أحرف على الأقل، منها حرف ورقم'} /></Field>
        <Field label="المرحلة التعليمية" error={errors.stage}><select value={form.stage} onChange={(event) => { change('stage', event.target.value); change('group', ''); }}>{STAGES.map((stage) => <option key={stage}>{stage}</option>)}</select></Field>
        <Field label="المجموعة" error={errors.group}><div className="inline-field"><select value={form.group} onChange={(event) => change('group', event.target.value)}>{groups.map((group) => <option key={group}>{group}</option>)}</select>{onAddGroup && <Button size="sm" onClick={() => setCustomOpen((value) => !value)}>جديدة</Button>}</div></Field>
        {customOpen && <div className="custom-group-row span-2"><input value={customGroup} onChange={(event) => setCustomGroup(event.target.value)} placeholder="اسم المجموعة الجديدة" /><Button variant="primary" size="sm" onClick={addCustomGroup}>حفظ المجموعة</Button></div>}
        <Field label="رقم هاتف الطالب" error={errors.studentPhone}><input dir="ltr" value={form.studentPhone} onChange={(event) => change('studentPhone', event.target.value)} placeholder="01012345678" /></Field>
        <Field label="رقم هاتف ولي الأمر" error={errors.parentPhone}><input dir="ltr" value={form.parentPhone} onChange={(event) => change('parentPhone', event.target.value)} placeholder="01012345678" /></Field>
        <Field className="span-2" label="آخر تاريخ اتصال" error={errors.lastCall}><div className="inline-field"><input type="date" value={form.lastCall} onChange={(event) => change('lastCall', event.target.value)} /><Button size="sm" onClick={() => change('lastCall', getLocalDateIso())}>اليوم</Button></div></Field>
        <Field className="span-2" label="المحاضرات المذاكرة" error={errors.lectureTitles}><textarea rows="3" value={form.lectureTitles} onChange={(event) => change('lectureTitles', event.target.value)} placeholder="افصل بين المحاضرات بفاصلة عربية أو سطر جديد" /><div className="quick-presets">{QUICK_LECTURES.map((title) => <button type="button" key={title} onClick={() => change('lectureTitles', form.lectureTitles ? `${form.lectureTitles}، ${title}` : title)}>{title}</button>)}</div><small>يمكن إدارة التعليقات والتواريخ التفصيلية من نافذة المحاضرات.</small></Field>
        <Field className="span-2" label="ملاحظات عامة عن الطالب" error={errors.notes}><input value={form.notes} onChange={(event) => change('notes', event.target.value)} placeholder="مثال: طالب مجتهد، يحتاج تشجيع في حل المسائل" /></Field>
        <p className="credential-hint span-2">تُحفظ كلمة المرور كمشتق مشفّر مع قيمة salt عشوائية، ولا يتم حفظ النص الأصلي.</p>
        <div className="form-actions span-2"><Button onClick={onClose} disabled={saving}>إلغاء</Button><Button variant="primary" type="submit" disabled={saving}>{saving ? 'جارٍ الحفظ…' : 'حفظ البيانات'}</Button></div>
      </form>
    </Modal>
  );
}

function Field({ label, error, className = '', children }) {
  return <label className={`field ${className}`}><span>{label}</span>{children}{error && <em>{error}</em>}</label>;
}
