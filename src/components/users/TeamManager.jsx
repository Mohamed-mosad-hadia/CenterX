import { t } from '../../i18n/language.js';
import { useEffect, useState } from 'react';
import { ASSISTANT_ASSIGNABLE_PERMISSIONS, ROLE_PERMISSIONS, ROLES } from '../../config/staticFrontendData.js';
import { createAssistant, deleteAssistant, listTeamUsers, updateAssistant, updateAssistantPermissions } from '../../services/teamService.js';
import Icon from '../common/Icon.jsx';
import Modal from '../common/Modal.jsx';
import Button from '../common/Button.jsx';

const permissionLabels = {
  'admin.dashboard.view': t("عرض لوحة الإدارة"), 'team.manage': t("إدارة الفريق"), 'students.create': t("إضافة الطلاب"),
  'students.update': t("تعديل الطلاب"), 'students.delete': t("حذف الطلاب"), 'students.contact.update': t("تحديث التواصل"),
  'groups.manage': t("إدارة المجموعات"), 'lectures.manage': t("إدارة المحاضرات"), 'reports.send': t("تقارير أولياء الأمور"),
  'payments.manage': t("تسجيل الدفعات"),
  'data.export': t("تصدير البيانات"),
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
      notify?.(editing ? t("تم تحديث حساب المساعد") : t("تم إنشاء حساب المساعد ويمكنه تسجيل الدخول الآن"));
    } catch (submissionError) {
      setError(submissionError.message || t("تعذر حفظ حساب المساعد"));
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
      notify?.(enabled ? t("تم منح {} صلاحية حذف الطلاب", user.name) : t("تم إلغاء صلاحية الحذف من {}", user.name));
    } catch (permissionError) {
      notify?.(permissionError.message || t("تعذر تحديث الصلاحية"), 'error');
    }
  }

  async function removeAssistant(user) {
    if (deleting || !window.confirm(t("هل تريد حذف حساب المساعد \"{}\"؟ سيتم إنهاء جلسات دخوله.", user.name))) return;
    setDeleting(user.id);
    try {
      await deleteAssistant(user.id);
      setUsers(current => current.filter(item => item.id !== user.id));
      if (editing === user.id) resetForm();
      notify?.(t("تم حذف حساب المساعد"));
    } catch (error) {
      notify?.(error.message || t("تعذر حذف حساب المساعد"), 'error');
    } finally {
      setDeleting(null);
    }
  }

  return <Modal open={open} onClose={onClose} title={t("إدارة المساعدين والصلاحيات")} subtitle={t("إنشاء حسابات المساعدين وتحديد ما يمكنهم الوصول إليه")} size="xl" footer={<Button onClick={onClose}>{t("إغلاق")}</Button>}>
    <div className="team-manager">
      <form className="assistant-form" onSubmit={submit}>
        <h3><Icon name="plus" size={16} /> {editing ? t("تعديل حساب المساعد") : t("إضافة مساعد جديد")}</h3>
        {error && <div className="form-error span-2">{t(error)}</div>}
        <label className="field"><span>{t("اسم المساعد *")}</span><input id="assistant-name" value={form.name} onChange={(event) => update('name', event.target.value)} placeholder={t("مثال: محمد أحمد")} autoComplete="name" /></label>
        <label className="field"><span>{t("اسم المستخدم *")}</span><input dir="ltr" value={form.username} onChange={(event) => update('username', event.target.value)} placeholder="assistant.name" autoComplete="off" /></label>
        <label className="field span-2"><span>{editing ? t("كلمة مرور جديدة (اختياري)") : t("كلمة المرور المؤقتة *")}</span><input dir="ltr" type="password" value={form.password} onChange={(event) => update('password', event.target.value)} placeholder={editing ? t("اتركها فارغة للاحتفاظ بكلمة المرور الحالية") : t("8 أحرف على الأقل")} autoComplete="new-password" /></label>
        <fieldset className="assistant-permissions span-2"><legend>{t("صلاحيات المساعد — حذف الطلاب غير مفعّل افتراضياً")}</legend>{ASSISTANT_ASSIGNABLE_PERMISSIONS.map((permission) => <label key={permission} className={permission === 'students.delete' ? 'assistant-permission--danger' : ''}><input type="checkbox" checked={form.permissions.includes(permission)} disabled={permission === 'admin.dashboard.view'} onChange={() => togglePermission(permission)} /><span>{t(permissionLabels[permission] || permission)}</span></label>)}</fieldset>
        <div className="form-actions span-2"><Button type="submit" variant="primary" disabled={saving}>{saving ? t("جارٍ الحفظ…") : editing ? t("حفظ التعديلات") : t("إنشاء حساب المساعد")}</Button>{editing && <Button type="button" disabled={saving} onClick={resetForm}>{t("إلغاء التعديل")}</Button>}</div>
      </form>
      <div className="team-manager__users">{users.map((user) => <article key={user.id}>
        <header><span><Icon name="user" size={19} /></span><div><h3>{user.name}</h3><small dir="ltr">@{user.username}</small></div><b className={`role-chip role-chip--${user.role}`}>{user.role === ROLES.ROOT ? t("المدرس / Root") : t("مساعد")}</b></header>
        <div className="permission-list">{(user.permissions || ROLE_PERMISSIONS[user.role]).map((permission) => <span key={permission}><Icon name="check" size={12} />{t(permissionLabels[permission] || permission)}</span>)}</div>
        {user.role === ROLES.ASSISTANT && <label className="delete-permission-toggle"><input type="checkbox" checked={(user.permissions || []).includes('students.delete')} onChange={(event) => toggleDeletePermission(user, event.target.checked)} /><span><b>{t("السماح بحذف الطلاب")}</b><small>{t("صلاحية حساسة — تظهر زر الحذف لهذا المساعد فقط")}</small></span></label>}
        {user.role === ROLES.ASSISTANT && <Button disabled={saving || Boolean(deleting)} onClick={() => editAssistant(user)}>{t("تعديل حساب المساعد")}</Button>}
        {user.role === ROLES.ASSISTANT && <Button variant="danger" disabled={Boolean(deleting)} onClick={() => removeAssistant(user)}>
          {deleting === user.id ? t("جارٍ الحذف…") : t("حذف حساب المساعد")}
        </Button>}
      </article>)}</div>
    </div>
  </Modal>;
}
