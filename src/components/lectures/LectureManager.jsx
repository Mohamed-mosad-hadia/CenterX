import { t } from '../../i18n/language.js';
import { useEffect, useState } from 'react';
import { getLocalDateIso } from '../../utils/dateUtils.js';
import Button from '../common/Button.jsx';
import Icon from '../common/Icon.jsx';
import Modal from '../common/Modal.jsx';

export default function LectureManager({ student, onClose, actions, confirm, notify }) {
  const [lecture, setLecture] = useState({ title: '', dateStudied: '', initialComment: '', attendance: null, grade: '' });
  const [comments, setComments] = useState({});
  useEffect(() => {
    if (student) {
      setLecture({ title: '', dateStudied: getLocalDateIso(), initialComment: '', attendance: null, grade: '' });
      setComments({});
    }
  }, [student?.id]);

  async function addLecture() {
    if (!lecture.title.trim()) return notify(t("يرجى إدخال اسم أو عنوان المحاضرة"), 'error');
    if (!validGrade(lecture.grade)) return notify(t("اكتب درجة صحيحة من 0 إلى 100."), 'error');
    if (!await actions.addLecture(student.id, { ...lecture, grade: gradeValue(lecture.grade) })) return;
    setLecture({ title: '', dateStudied: getLocalDateIso(), initialComment: '', attendance: null, grade: '' });
  }

  async function addComment(lectureId) {
    const text = comments[lectureId]?.trim();
    if (!text) return notify(t("يرجى كتابة نص التعليق أولاً"), 'error');
    if (!await actions.addComment(student.id, lectureId, text)) return;
    setComments((current) => ({ ...current, [lectureId]: '' }));
  }

  return (
    <Modal open={Boolean(student)} onClose={onClose} title={t("محاضرات وملاحظات الطالب: {}", student?.name || '')} subtitle={student ? `${student.stage} • ${student.group || 'مجموعة عامة'}` : ''} tone="indigo" size="xl" footer={<><span className="modal-hint">{t("يتم حفظ جميع التعليقات والمحاضرات تلقائياً فور إضافتها.")}</span><Button variant="primary" onClick={onClose}>{t("تم والانتهاء")}</Button></>}>
      {student && <div className="lecture-manager">
        <section className="add-lecture-box"><h3><Icon name="plus" size={16} />{t("تسجيل حصة جديدة")}</h3><div className="add-lecture-grid"><input value={lecture.title} onChange={(event) => setLecture({ ...lecture, title: event.target.value })} placeholder={t("اسم / رقم المحاضرة")} /><input type="date" value={lecture.dateStudied} onChange={(event) => setLecture({ ...lecture, dateStudied: event.target.value })} /><input value={lecture.initialComment} onChange={(event) => setLecture({ ...lecture, initialComment: event.target.value })} placeholder={t("تعليق أولي (اختياري)")} /><Attendance value={lecture.attendance} onChange={attendance => setLecture({ ...lecture, attendance })} /><GradeInput value={lecture.grade} onChange={grade => setLecture({ ...lecture, grade })} /><Button variant="primary" onClick={addLecture}>{t("إضافة المحاضرة")}</Button></div></section>
        <div className="section-title"><span>{t("المحاضرات المسجلة وسجل التعليقات المنفصلة")}</span><strong>{student.lectures.length}{t("محاضرات")}</strong></div>
        {!student.lectures.length && <div className="inline-empty"><p>{t("لم يتم تسجيل أي محاضرات لهذا الطالب حتى الآن.")}</p><small>{t("استخدم النموذج أعلاه لإضافة المحاضرة الأولى.")}</small></div>}
        <div className="lecture-list">{student.lectures.map((item) => <article className="lecture-item" key={item.id}>
          <header><div><h4><i />{item.title}</h4><small>{t("تاريخ المذاكرة / المتابعة:")}{item.dateStudied || t("غير محدد")}</small></div><button className="icon-button danger" onClick={() => confirm(t("حذف المحاضرة"), t("هل أنت متأكد من حذف \"{}\" وكافة تعليقاتها؟", item.title), () => actions.deleteLecture(student.id, item.id))}><Icon name="trash" size={16} /></button></header>
          <Attendance value={item.attendance} onChange={attendance => actions.setAttendance(item.id, attendance)} />
          <SavedGrade grade={item.grade} onSave={grade => actions.setGrade(item.id, grade)} />
          <div className="comments"><b>{t("سجل التعليقات المنفصلة: (")}{item.comments?.length || 0})</b>{item.comments?.length ? item.comments.map((comment, index) => <div className="comment" key={comment.id}><div><span>{t("تعليق #")}{index + 1}</span><small>{comment.date}</small><p>{comment.text}</p></div><button className="icon-button danger" onClick={() => confirm(t("حذف التعليق"), t("هل أنت متأكد من حذف هذا التعليق المنفصل؟"), () => actions.deleteComment(student.id, item.id, comment.id))}><Icon name="close" size={15} /></button></div>) : <p className="muted">{t("لا توجد تعليقات مسجلة بعد لهذه المحاضرة.")}</p>}</div>
          <div className="add-comment"><input value={comments[item.id] || ''} onChange={(event) => setComments({ ...comments, [item.id]: event.target.value })} onKeyDown={(event) => event.key === 'Enter' && addComment(item.id)} placeholder={t("أضف تعليقاً جديداً منفصلاً يخص هذه المحاضرة...")} /><Button variant="dark" size="sm" onClick={() => addComment(item.id)}>{t("إضافة تعليق")}</Button></div>
        </article>)}</div>
      </div>}
    </Modal>
  );
}

function Attendance({ value, onChange }) {
  return <label>{t("حالة الحضور")}<select value={value == null ? '' : String(value)}
    onChange={event => onChange(event.target.value === '' ? null : event.target.value === 'true')}>
    <option value="">{t("غير مسجل")}</option>
    <option value="true">{t("حضر")}</option>
    <option value="false">{t("غاب")}</option>
  </select></label>;
}

function validGrade(value) {
  return value === '' || (/^[0-9]+$/.test(value) && Number(value) <= 100);
}

function gradeValue(value) {
  return value === '' ? null : Number(value);
}

function GradeInput({ value, onChange }) {
  return <label>{t("درجة الحصة (من 100)")}<input type="number" min="0" max="100" step="1" value={value} onChange={event => onChange(event.target.value)} />
  </label>;
}

function SavedGrade({ grade, onSave }) {
  const saved = grade == null ? '' : String(grade);
  const [value, setValue] = useState(saved);
  const [saving, setSaving] = useState(false);
  useEffect(() => { setValue(saved); }, [saved]);

  async function save() {
    setSaving(true);
    try { await onSave(gradeValue(value)); }
    finally { setSaving(false); }
  }

  return <div className="inline-field">
    <GradeInput value={value} onChange={setValue} />
    <Button size="sm" onClick={save} disabled={saving || saved === value || !validGrade(value)}>{t("حفظ الدرجة")}</Button>
    {!validGrade(value) && <small role="alert">{t("اكتب درجة صحيحة من 0 إلى 100.")}</small>}
  </div>;
}
