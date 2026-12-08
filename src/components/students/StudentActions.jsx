import Icon from '../common/Icon.jsx';

export default function StudentActions({ student, compact = false, onLectures, onPayments, onReport, onEdit, onDelete }) {
  return <div className={`student-actions ${compact ? 'student-actions--compact' : ''}`}>
    {onLectures && <button onClick={() => onLectures(student.id)} title="التعليقات والمحاضرات"><Icon name="message" />{!compact && <span>المحاضرات</span>}</button>}
    {onPayments && <button onClick={() => onPayments(student.id)} title="الدفعات" aria-label="الدفعات"><Icon name="archive" />{!compact && <span>الدفعات</span>}</button>}
    {onReport && <button className="success" onClick={() => onReport(student.id)} title="تقرير واتساب لولي الأمر"><span className="whatsapp-mark">W</span>{!compact && <span>تقرير واتساب</span>}</button>}
    {onEdit && <button onClick={() => onEdit(student.id)} title="تعديل"><Icon name="edit" />{!compact && <span>تعديل</span>}</button>}
    {onDelete && <button className="danger" onClick={() => onDelete(student)} title="حذف"><Icon name="trash" />{!compact && <span>حذف</span>}</button>}
  </div>;
}
