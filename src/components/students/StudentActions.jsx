import { t } from '../../i18n/language.js';
import Icon from '../common/Icon.jsx';

export default function StudentActions({ student, compact = false, onLectures, onPayments, onReport, onEdit, onDelete }) {
  return <div className={`student-actions ${compact ? 'student-actions--compact' : ''}`}>
    {onLectures && <button onClick={() => onLectures(student.id)} title={t("التعليقات والمحاضرات")}><Icon name="message" />{!compact && <span>{t("المحاضرات")}</span>}</button>}
    {onPayments && <button onClick={() => onPayments(student.id)} title={t("الدفعات")} aria-label={t("الدفعات")}><Icon name="archive" />{!compact && <span>{t("الدفعات")}</span>}</button>}
    {onReport && <button className="success" onClick={() => onReport(student.id)} title={t("تقرير واتساب لولي الأمر")}><span className="whatsapp-mark">W</span>{!compact && <span>{t("تقرير واتساب")}</span>}</button>}
    {onEdit && <button onClick={() => onEdit(student.id)} title={t("تعديل")}><Icon name="edit" />{!compact && <span>{t("تعديل")}</span>}</button>}
    {onDelete && <button className="danger" onClick={() => onDelete(student)} title={t("حذف")}><Icon name="trash" />{!compact && <span>{t("حذف")}</span>}</button>}
  </div>;
}
