import { useEffect, useState } from 'react';
import { getLocalDateIso } from '../../utils/dateUtils.js';
import Button from '../common/Button.jsx';
import Icon from '../common/Icon.jsx';
import Modal from '../common/Modal.jsx';

export default function LectureManager({ student, onClose, actions, confirm, notify }) {
  const [lecture, setLecture] = useState({ title: '', dateStudied: '', initialComment: '', attendance: null });
  const [comments, setComments] = useState({});
  useEffect(() => {
    if (student) {
      setLecture({ title: '', dateStudied: getLocalDateIso(), initialComment: '', attendance: null });
      setComments({});
    }
  }, [student?.id]);

  async function addLecture() {
    if (!lecture.title.trim()) return notify('يرجى إدخال اسم أو عنوان المحاضرة', 'error');
    if (!await actions.addLecture(student.id, lecture)) return;
    setLecture({ title: '', dateStudied: getLocalDateIso(), initialComment: '', attendance: null });
  }

  async function addComment(lectureId) {
    const text = comments[lectureId]?.trim();
    if (!text) return notify('يرجى كتابة نص التعليق أولاً', 'error');
    if (!await actions.addComment(student.id, lectureId, text)) return;
    setComments((current) => ({ ...current, [lectureId]: '' }));
  }

  return (
    <Modal open={Boolean(student)} onClose={onClose} title={`محاضرات وملاحظات الطالب: ${student?.name || ''}`} subtitle={student ? `${student.stage} • ${student.group || 'مجموعة عامة'}` : ''} tone="indigo" size="xl" footer={<><span className="modal-hint">يتم حفظ جميع التعليقات والمحاضرات تلقائياً فور إضافتها.</span><Button variant="primary" onClick={onClose}>تم والانتهاء</Button></>}>
      {student && <div className="lecture-manager">
        <section className="add-lecture-box"><h3><Icon name="plus" size={16} /> تسجيل حصة جديدة</h3><div className="add-lecture-grid"><input value={lecture.title} onChange={(event) => setLecture({ ...lecture, title: event.target.value })} placeholder="اسم / رقم المحاضرة" /><input type="date" value={lecture.dateStudied} onChange={(event) => setLecture({ ...lecture, dateStudied: event.target.value })} /><input value={lecture.initialComment} onChange={(event) => setLecture({ ...lecture, initialComment: event.target.value })} placeholder="تعليق أولي (اختياري)" /><Attendance value={lecture.attendance} onChange={attendance => setLecture({ ...lecture, attendance })} /><Button variant="primary" onClick={addLecture}>إضافة المحاضرة</Button></div></section>
        <div className="section-title"><span>المحاضرات المسجلة وسجل التعليقات المنفصلة</span><strong>{student.lectures.length} محاضرات</strong></div>
        {!student.lectures.length && <div className="inline-empty"><p>لم يتم تسجيل أي محاضرات لهذا الطالب حتى الآن.</p><small>استخدم النموذج أعلاه لإضافة المحاضرة الأولى.</small></div>}
        <div className="lecture-list">{student.lectures.map((item) => <article className="lecture-item" key={item.id}>
          <header><div><h4><i />{item.title}</h4><small>تاريخ المذاكرة / المتابعة: {item.dateStudied || 'غير محدد'}</small></div><button className="icon-button danger" onClick={() => confirm('حذف المحاضرة', `هل أنت متأكد من حذف "${item.title}" وكافة تعليقاتها؟`, () => actions.deleteLecture(student.id, item.id))}><Icon name="trash" size={16} /></button></header>
          <Attendance value={item.attendance} onChange={attendance => actions.setAttendance(item.id, attendance)} />
          <div className="comments"><b>سجل التعليقات المنفصلة: ({item.comments?.length || 0})</b>{item.comments?.length ? item.comments.map((comment, index) => <div className="comment" key={comment.id}><div><span>تعليق #{index + 1}</span><small>{comment.date}</small><p>{comment.text}</p></div><button className="icon-button danger" onClick={() => confirm('حذف التعليق', 'هل أنت متأكد من حذف هذا التعليق المنفصل؟', () => actions.deleteComment(student.id, item.id, comment.id))}><Icon name="close" size={15} /></button></div>) : <p className="muted">لا توجد تعليقات مسجلة بعد لهذه المحاضرة.</p>}</div>
          <div className="add-comment"><input value={comments[item.id] || ''} onChange={(event) => setComments({ ...comments, [item.id]: event.target.value })} onKeyDown={(event) => event.key === 'Enter' && addComment(item.id)} placeholder="أضف تعليقاً جديداً منفصلاً يخص هذه المحاضرة..." /><Button variant="dark" size="sm" onClick={() => addComment(item.id)}>إضافة تعليق</Button></div>
        </article>)}</div>
      </div>}
    </Modal>
  );
}

function Attendance({ value, onChange }) {
  return <label> حالة الحضور <select value={value == null ? '' : String(value)}
    onChange={event => onChange(event.target.value === '' ? null : event.target.value === 'true')}>
    <option value="">غير مسجل</option>
    <option value="true">حضر</option>
    <option value="false">غاب</option>
  </select></label>;
}
