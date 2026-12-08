import { getCallStatus } from '../../utils/dateUtils.js';
import Icon from '../common/Icon.jsx';
import StudentActions from './StudentActions.jsx';

export default function StudentTable({ students, onLogCall, ...actions }) {
  return <div className="table-panel"><div className="table-scroll"><table><thead><tr><th>الطالب والمرحلة / المجموعة</th><th>أرقام التواصل</th><th>آخر تواصل</th><th>المحاضرات وملاحظات المتابعة</th><th>إجراءات</th></tr></thead><tbody>{students.map((student) => <StudentRow key={student.id} student={student} onLogCall={onLogCall} {...actions} />)}</tbody></table></div></div>;
}

function StudentRow({ student, onLogCall, ...actions }) {
  const call = getCallStatus(student.lastCall);
  return <tr><td><strong>{student.name}</strong><div className="badges"><span className="badge badge--stage">{student.stage}</span><span className="badge badge--group">{student.group}</span></div>{student.notes && <small className="muted table-note">{student.notes}</small>}</td><td><div className="contact-line"><span>الطالب:</span><b dir="ltr">{student.studentPhone || '—'}</b>{student.studentPhone && <a href={`tel:${student.studentPhone}`}><Icon name="phone" size={14} /></a>}</div><div className="contact-line"><span>ولي الأمر:</span><b dir="ltr">{student.parentPhone || '—'}</b></div></td><td><span className={`inline-status inline-status--${call.tone}`}><i />{call.label}</span><small className="muted block">{student.lastCall || 'لا يوجد'}</small>{onLogCall && <button className="text-button" onClick={() => onLogCall(student.id)}>تحديث لليوم ✓</button>}</td><td><div className="table-lectures">{student.lectures?.length ? student.lectures.slice(0, 3).map((lecture) => <span key={lecture.id}>{lecture.title}<small>{lecture.comments?.length || 0} تعليق</small></span>) : <small className="muted">لا توجد</small>}</div>{actions.onLectures && <button className="text-button" onClick={() => actions.onLectures(student.id)}>عرض كافة المحاضرات وإضافة تعليق ←</button>}</td><td><StudentActions compact student={student} {...actions} /></td></tr>;
}
