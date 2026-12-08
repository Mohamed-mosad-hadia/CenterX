import { t } from '../../i18n/language.js';
import { useRef, useState } from 'react';
import { api } from '../../services/api.js';
import { downloadText } from '../../services/exportService.js';
import Button from '../common/Button.jsx';
import Icon from '../common/Icon.jsx';
import Modal from '../common/Modal.jsx';

export default function BackupManager({ open, onClose, students, stageGroups, onImportFile, onReset, onManualSave, confirm, notify }) {
  const inputRef = useRef(null);
  const [reading, setReading] = useState(false);

  async function handleFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setReading(true);
    try {
      if (!window.confirm(t("استعادة الملف ستستبدل جميع الطلاب وحساباتهم. هل تريد المتابعة؟"))) return;
      await onImportFile(await file.text());
      onClose();
    } catch (error) {
      notify(error.message || t("فشل قراءة الملف، تأكد من اختيار ملف JSON صالح"), 'error');
    } finally {
      setReading(false);
      event.target.value = '';
    }
  }

  return <Modal open={open} onClose={onClose} title={t("حفظ واستعادة البيانات")} subtitle={t("النسخ الاحتياطي متوافق مع ملفات التطبيق الأصلية")} size="md" footer={<Button onClick={onClose}>{t("إغلاق")}</Button>}>
    <div className="backup-grid">
      <button className="backup-option" onClick={async () => { try { downloadText(JSON.stringify(await api('/backup')), 'students.json', 'application/json'); } catch(e) { return notify(e.message,'error'); } notify(t("تم تنزيل ملف النسخة الاحتياطية بنجاح!"), 'success'); }}><Icon name="download" /><div><strong>{t("تنزيل نسخة JSON")}</strong><span>{t("يشمل الطلاب والمجموعات والمحاضرات والتعليقات")}</span></div></button>
      <button className="backup-option" onClick={() => inputRef.current?.click()} disabled={reading}><Icon name="archive" /><div><strong>{reading ? t("جارٍ قراءة الملف...") : t("استعادة نسخة احتياطية")}</strong><span>{t("يقبل إصدار v3 أو مصفوفة الطلاب القديمة")}</span></div></button>
      <input ref={inputRef} className="visually-hidden" type="file" accept="application/json,.json" onChange={handleFile} />
      <button className="backup-option" onClick={onManualSave}><Icon name="check" /><div><strong>{t("تحديث البيانات")}</strong><span>{t("تحميل أحدث نسخة من الخادم")}</span></div></button>
      <button className="backup-option backup-option--danger" onClick={() => confirm(t("إعادة تعيين البيانات"), t("سيتم مسح التعديلات وإزالة جميع الطلاب والمجموعات وحسابات الطلاب. هل تريد المتابعة؟"), () => { onReset(); onClose(); })}><Icon name="trash" /><div><strong>{t("مسح الطلاب والمجموعات")}</strong><span>{t("هذا الإجراء يستبدل البيانات الحالية")}</span></div></button>
    </div>
  </Modal>;
}
