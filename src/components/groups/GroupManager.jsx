import { useState } from 'react';
import { STAGES } from '../../constants/appConstants.js';
import Button from '../common/Button.jsx';
import Icon from '../common/Icon.jsx';
import Modal from '../common/Modal.jsx';

export default function GroupManager({ open, onClose, stageGroups, actions, confirm, notify }) {
  const [stage, setStage] = useState(STAGES[0]);
  const [name, setName] = useState('');
  const [editing, setEditing] = useState(null);

  async function addGroup() {
    if (!name.trim()) return notify('يرجى كتابة اسم المجموعة', 'error');
    if (!await actions.addGroup(stage, name)) return notify('هذه المجموعة مسجلة بالفعل لهذه المرحلة', 'error');
    setName('');
  }

  async function saveRename() {
    if (!editing.value.trim()) return notify('يرجى كتابة اسم المجموعة', 'error');
    if (!await actions.renameGroup(editing.stage, editing.original, editing.value)) return notify('اسم المجموعة مستخدم بالفعل أو غير صالح', 'error');
    setEditing(null);
  }

  return <Modal open={open} onClose={onClose} title="إدارة مجموعات المراحل التعليمية" size="lg" footer={<Button variant="dark" onClick={onClose}>إغلاق</Button>}>
    <div className="group-manager">
      <section className="group-add"><h3>إضافة مجموعة جديدة</h3><label><span>اختر المرحلة</span><select value={stage} onChange={(event) => setStage(event.target.value)}>{STAGES.map((item) => <option key={item}>{item}</option>)}</select></label><label><span>اسم المجموعة</span><div className="inline-field"><input value={name} onChange={(event) => setName(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && addGroup()} placeholder="مثال: مجموعة السبت والأربعاء 6 مساءً" /><Button variant="primary" onClick={addGroup}>إضافة</Button></div></label></section>
      <h3 className="group-list-title">قائمة المجموعات الحالية مصنفة حسب المرحلة</h3>
      <div className="stage-groups">{Object.entries(stageGroups).map(([stageName, groups]) => <section key={stageName}><header><strong>{stageName}</strong><span>{groups.length} مجموعات</span></header><div>{groups.length ? groups.map((group) => editing?.stage === stageName && editing?.original === group ? <div className="group-edit" key={group}><input autoFocus value={editing.value} onChange={(event) => setEditing({ ...editing, value: event.target.value })} onKeyDown={(event) => event.key === 'Enter' && saveRename()} /><Button variant="primary" size="sm" onClick={saveRename}>حفظ</Button><Button size="sm" onClick={() => setEditing(null)}>إلغاء</Button></div> : <span className="group-chip" key={group}>{group}<button title="تعديل المجموعة" onClick={() => setEditing({ stage: stageName, original: group, value: group })}><Icon name="edit" size={13} /></button><button title="حذف المجموعة" onClick={() => confirm('حذف المجموعة', `هل أنت متأكد من حذف مجموعة "${group}" من مرحلة "${stageName}"؟ لن يؤثر ذلك على بيانات الطلاب المسجلين بها مسبقاً.`, () => actions.deleteGroup(stageName, group))}><Icon name="close" size={13} /></button></span>) : <small className="muted">لا توجد مجموعات</small>}</div></section>)}</div>
    </div>
  </Modal>;
}
