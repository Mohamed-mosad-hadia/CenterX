import { useEffect, useState } from 'react';
import { ASSISTANT_ASSIGNABLE_PERMISSIONS, ROLE_PERMISSIONS, ROLES } from '../../config/staticFrontendData.js';
import { createAssistant, deleteAssistant, listTeamUsers, updateAssistant, updateAssistantPermissions } from '../../services/teamService.js';
import Icon from '../common/Icon.jsx';
import Modal from '../common/Modal.jsx';
import Button from '../common/Button.jsx';

const permissionLabels = {
  'admin.dashboard.view': 'عرض لوحة الإدارة', 'team.manage': 'إدارة الفريق', 'students.create': 'إضافة الطلاب',
  'students.update': 'تعديل الطلاب', 'students.delete': 'حذف الطلاب', 'students.contact.update': 'تحديث التواصل',
  'groups.manage': 'إدارة المجموعات', 'lectures.manage': 'إدارة المحاضرات', 'reports.send': 'تقارير أولياء الأمور',
  'payments.manage': 'تسجيل الدفعات',
  'data.export': 'تصدير البيانات',
};

const initialForm = { name: '', username: '', password: '', permissions: [...ROLE_PERMISSIONS[ROLES.ASSISTANT]] };

export default function TeamManager({ open, onClose, notify }) {
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);

  useEffect(() => { if (open) listTeamUsers().then(setUsers).catch(e => setError(e.message)); }, [open]);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setError('');
  }

  function togglePermission(permission) {
    if (permission === 'admin.dashboard.view') return;
    update('permissions', form.permissions.includes(permission)
      ? form.permissions.filter((item) => item !== permission)
      : [...form.permissions, permission]);
  }

  function editAssistant(user) {
    setEditing(user.id);
    setForm({ name: user.name, username: user.username, password: '', permissions: [...user.permissions] });
    setError('');
    requestAnimationFrame(() => document.getElementById('assistant-name')?.focus());
  }

  function resetForm() {
    setEditing(null);
    setForm(initialForm);
    setError('');
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    try {
      if (editing) await updateAssistant(editing, form);
      else await createAssistant(form);
      setUsers(await listTeamUsers());
      resetForm();
      notify?.(editing ? 'تم تحديث حساب المساعد' : 'تم إنشاء حساب المساعد ويمكنه تسجيل الدخول الآن');
    } catch (submissionError) {
      setError(submissionError.message || 'تعذر حفظ حساب المساعد');
    } finally {
      setSaving(false);
    }
  }

  async function toggleDeletePermission(user, enabled) {
    const current = user.permissions || ROLE_PERMISSIONS[ROLES.ASSISTANT];
    const next = enabled
      ? [...current, 'students.delete']
      : current.filter((permission) => permission !== 'students.delete');
    try {
      await updateAssistantPermissions(user.id, next);
      setUsers(await listTeamUsers());
      notify?.(enabled ? `تم منح ${user.name} صلاحية حذف الطلاب` : `تم إلغاء صلاحية الحذف من ${user.name}`);
    } catch (permissionError) {
      notify?.(permissionError.message || 'تعذر تحديث الصلاحية', 'error');
    }
  }

  async function removeAssistant(user) {
    if (deleting || !window.confirm(`هل تريد حذف حساب المساعد "${user.name}"؟ سيتم إنهاء جلسات دخوله.`)) return;
    setDeleting(user.id);
    try {
      await deleteAssistant(user.id);
      setUsers(current => current.filter(item => item.id !== user.id));
      if (editing === user.id) resetForm();
      notify?.('تم حذف حساب المساعد');
    } catch (error) {
      notify?.(error.message || 'تعذر حذف حساب المساعد', 'error');
    } finally {
      setDeleting(null);
    }
  }

  return <Modal open={open} onClose={onClose} title="إدارة المساعدين والصلاحيات" subtitle="إنشاء حسابات المساعدين وتحديد ما يمكنهم الوصول إليه" size="xl" footer={<Button onClick={onClose}>إغلاق</Button>}>
    <div className="team-manager">
      <form className="assistant-form" onSubmit={submit}>
        <h3><Icon name="plus" size={16} /> {editing ? "تعديل حساب المساعد" : "إضافة مساعد جديد"}</h3>
        {error && <div className="form-error span-2">{error}</div>}
        <label className="field"><span>اسم المساعد *</span><input id="assistant-name" value={form.name} onChange={(event) => update('name', event.target.value)} placeholder="مثال: محمد أحمد" autoComplete="name" /></label>
        <label className="field"><span>اسم المستخدم *</span><input dir="ltr" value={form.username} onChange={(event) => update('username', event.target.value)} placeholder="assistant.name" autoComplete="off" /></label>
        <label className="field span-2"><span>{editing ? "كلمة مرور جديدة (اختياري)" : "كلمة المرور المؤقتة *"}</span><input dir="ltr" type="password" value={form.password} onChange={(event) => update('password', event.target.value)} placeholder={editing ? "اتركها فارغة للاحتفاظ بكلمة المرور الحالية" : "8 أحرف على الأقل"} autoComplete="new-password" /></label>
        <fieldset className="assistant-permissions span-2"><legend>صلاحيات المساعد — حذف الطلاب غير مفعّل افتراضياً</legend>{ASSISTANT_ASSIGNABLE_PERMISSIONS.map((permission) => <label key={permission} className={permission === 'students.delete' ? 'assistant-permission--danger' : ''}><input type="checkbox" checked={form.permissions.includes(permission)} disabled={permission === 'admin.dashboard.view'} onChange={() => togglePermission(permission)} /><span>{permissionLabels[permission] || permission}</span></label>)}</fieldset>
        <div className="form-actions span-2"><Button type="submit" variant="primary" disabled={saving}>{saving ? 'جارٍ الحفظ…' : editing ? 'حفظ التعديلات' : 'إنشاء حساب المساعد'}</Button>{editing && <Button type="button" disabled={saving} onClick={resetForm}>إلغاء التعديل</Button>}</div>
      </form>
      <div className="team-manager__users">{users.map((user) => <article key={user.id}>
        <header><span><Icon name="user" size={19} /></span><div><h3>{user.name}</h3><small dir="ltr">@{user.username}</small></div><b className={`role-chip role-chip--${user.role}`}>{user.role === ROLES.ROOT ? 'المدرس / Root' : 'مساعد'}</b></header>
        <div className="permission-list">{(user.permissions || ROLE_PERMISSIONS[user.role]).map((permission) => <span key={permission}><Icon name="check" size={12} />{permissionLabels[permission] || permission}</span>)}</div>
        {user.role === ROLES.ASSISTANT && <label className="delete-permission-toggle"><input type="checkbox" checked={(user.permissions || []).includes('students.delete')} onChange={(event) => toggleDeletePermission(user, event.target.checked)} /><span><b>السماح بحذف الطلاب</b><small>صلاحية حساسة — تظهر زر الحذف لهذا المساعد فقط</small></span></label>}
        {user.role === ROLES.ASSISTANT && <Button disabled={saving || Boolean(deleting)} onClick={() => editAssistant(user)}>تعديل حساب المساعد</Button>}
        {user.role === ROLES.ASSISTANT && <Button variant="danger" disabled={Boolean(deleting)} onClick={() => removeAssistant(user)}>
          {deleting === user.id ? 'جارٍ الحذف…' : 'حذف حساب المساعد'}
        </Button>}
      </article>)}</div>
    </div>
  </Modal>;
}
