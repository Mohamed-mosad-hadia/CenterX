import { t } from '../../i18n/language.js';
import { useEffect, useState } from 'react';
import { buildProgressReport, buildReportUrl } from '../../services/whatsappService.js';
import Button from '../common/Button.jsx';
import Modal from '../common/Modal.jsx';

export default function WhatsAppReport({ student, onClose, notify }) {
  const [message, setMessage] = useState('');
  useEffect(() => { setMessage(student ? buildProgressReport(student) : ''); }, [student]);

  function launch() {
    const url = buildReportUrl(student, message);
    if (!url) return notify(t("رقم هاتف ولي الأمر غير متاح أو غير صحيح"), 'error');
    window.open(url, '_blank', 'noopener,noreferrer');
    onClose();
    notify(t("تم فتح واتساب وجاهز للإرسال!"), 'success');
  }

  return <Modal open={Boolean(student)} onClose={onClose} title={t("إرسال تقرير المتابعة لولي الأمر")} tone="success" size="md" footer={<><Button onClick={onClose}>{t("إلغاء")}</Button><Button variant="success" onClick={launch}>{t("فتح واتساب الآن")}</Button></>}>
    <div className="whatsapp-report"><p>{t("يمكنك مراجعة التقرير وتعديله قبل فتح واتساب:")}</p><textarea rows="12" value={message} onChange={(event) => setMessage(event.target.value)} /><span>{t("الرقم المستهدف:")}<b dir="ltr">{student?.parentPhone}</b></span></div>
  </Modal>;
}
