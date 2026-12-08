import { t } from '../../i18n/language.js';
import { useState } from 'react';
import { STAGES } from '../../constants/appConstants.js';
import Button from '../common/Button.jsx';
import Icon from '../common/Icon.jsx';
import Modal from '../common/Modal.jsx';

export default function GroupManager({ open, onClose, stageGroups, groupPlans = {}, actions, confirm, notify }) {
  const [stage, setStage] = useState(STAGES[0]);
  const [name, setName] = useState('');
  const [planned, setPlanned] = useState('');
  const [editing, setEditing] = useState(null);

  async function addGroup() {
    if (!name.trim()) return notify(t("يرجى كتابة اسم المجموعة"), 'error');
    if (!validPlan(planned)) return notify(t('اكتب عدد حصص صحيحًا من 1 إلى 1000.'), 'error');
    if (!await actions.addGroup(stage, name, planValue(planned))) return;
    setName('');
    setPlanned('');
  }

  async function saveRename() {
    if (!editing.value.trim()) return notify(t("يرجى كتابة اسم المجموعة"), 'error');
    if (!validPlan(editing.planned)) return notify(t('اكتب عدد حصص صحيحًا من 1 إلى 1000.'), 'error');
    if (!await actions.renameGroup(editing.stage, editing.original, editing.value, planValue(editing.planned))) return;
    setEditing(null);
  }

  return <Modal open={open} onClose={onClose} title={t("إدارة مجموعات المراحل التعليمية")} size="lg" footer={<Button variant="dark" onClick={onClose}>{t("إغلاق")}</Button>}>
    <div className="group-manager">
      <form className="group-add" onSubmit={(event) => { event.preventDefault(); void addGroup(); }}>
        <h3>{t('إضافة مجموعة جديدة')}</h3>
        <label><span>{t('اختر المرحلة')}</span>
          <select value={stage} onChange={(event) => setStage(event.target.value)}>
            {STAGES.map(item => <option key={item} value={item}>{t(item)}</option>)}
          </select>
        </label>
        <label><span>{t('اسم المجموعة')}</span>
          <input value={name} onChange={(event) => setName(event.target.value)}
            placeholder={t('مثال: مجموعة السبت والأربعاء 6 مساءً')} />
        </label>
        <PlanInput value={planned} onChange={setPlanned} />
        <Button variant="primary" type="submit">{t('إضافة')}</Button>
      </form>
      <h3 className="group-list-title">{t('قائمة المجموعات الحالية مصنفة حسب المرحلة')}</h3>
      <div className="stage-groups">
        {Object.entries(stageGroups).map(([stageName, groups]) => <section key={stageName}>
          <header><strong>{t(stageName)}</strong><span>{groups.length} {t('مجموعات')}</span></header>
          <div>{groups.map(group => {
            const plan = groupPlans[stageName]?.[group];
            if (editing?.stage === stageName && editing.original === group) {
              return <form className="group-edit" key={group} onSubmit={(event) => { event.preventDefault(); void saveRename(); }}>
                <label><span>{t('اسم المجموعة')}</span>
                  <input autoFocus value={editing.value} onChange={event => setEditing({ ...editing, value: event.target.value })} />
                </label>
                <PlanInput value={editing.planned} onChange={value => setEditing({ ...editing, planned: value })} />
                <Button variant="primary" size="sm" type="submit">{t('حفظ')}</Button>
                <Button size="sm" onClick={() => setEditing(null)}>{t('إلغاء')}</Button>
              </form>;
            }
            return <span className="group-chip" key={group}>
              {group}{plan != null && <small> · {t('{} حصة متوقعة', plan)}</small>}
              <button title={t('تعديل المجموعة')} onClick={() => setEditing({
                stage: stageName, original: group, value: group, planned: plan == null ? '' : String(plan),
              })}><Icon name="edit" size={13} /></button>
              <button title={t('حذف المجموعة')} onClick={() => confirm(t('حذف المجموعة'),
                t('هل أنت متأكد من حذف مجموعة "{}" من مرحلة "{}"؟ لن يؤثر ذلك على بيانات الطلاب المسجلين بها مسبقاً.', group, stageName),
                () => actions.deleteGroup(stageName, group))}><Icon name="close" size={13} /></button>
            </span>;
          })}{!groups.length && <small className="muted">{t('لا توجد مجموعات')}</small>}</div>
        </section>)}
      </div>
    </div>
  </Modal>;
}


function validPlan(value) {
  return value === '' || (/^[0-9]+$/.test(value) && Number(value) >= 1 && Number(value) <= 1000);
}

function planValue(value) {
  return value === '' ? null : Number(value);
}

function PlanInput({ value, onChange }) {
  return <label><span>{t('عدد الحصص المتوقعة (اختياري)')}</span>
    <input type="number" min="1" max="1000" step="1" value={value} placeholder={t('مثال: 12')}
      onChange={(event) => onChange(event.target.value)} />
  </label>;
}
