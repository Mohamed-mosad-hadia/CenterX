import { t } from '../../i18n/language.js';
import { getCallStatus } from '../../utils/dateUtils.js';
import { getWhatsAppUrl } from '../../utils/phoneUtils.js';
import Icon from '../common/Icon.jsx';
import StudentActions from './StudentActions.jsx';

export default function StudentCard({ student, onLogCall, ...actions }) {
  const call = getCallStatus(student.lastCall);
  const lectures = student.lectures || [];
  return (
    <article className="student-card">
      <div className="student-card__head"><div><h3>{student.name}</h3><div className="badges"><span className="badge badge--stage">{t(student.stage)}</span><span className="badge badge--group">{student.group}</span></div></div><span className={`status-badge status-badge--${call.tone}`}><i />{t(call.label)}</span></div>
      {student.notes && <p className="student-card__notes">{student.notes}</p>}
      <div className="student-card__contact">
        <Contact label={t("الطالب")} phone={student.studentPhone} />
        <Contact label={t("ولي الأمر")} phone={student.parentPhone} reportUrl={getWhatsAppUrl(student.parentPhone)} />
      </div>
      <div className="student-card__followup"><div><span>{t("آخر متابعة هاتفية")}</span><strong>{student.lastCall || t("لا يوجد")}</strong></div>{onLogCall && <button onClick={() => onLogCall(student.id)}>{t("تحديث لليوم")}<Icon name="check" size={14} /></button>}</div>
      <div className="lecture-preview"><div className="section-title"><span>{t("المحاضرات المذاكرة")}</span><strong>{lectures.length}</strong></div>{lectures.length ? lectures.slice(0, 2).map((lecture) => <div className="lecture-preview__item" key={lecture.id}><span>{lecture.title}</span><small>{lecture.comments?.length || 0}{t("تعليق")}</small></div>) : <p className="muted">{t("لا توجد محاضرات مسجلة")}</p>}{lectures.length > 2 && <small className="muted">+ {lectures.length - 2}{t("محاضرات إضافية")}</small>}</div>
      <StudentActions student={student} {...actions} />
    </article>
  );
}

function Contact({ label, phone, reportUrl }) {
  return <div><span>{label}:</span><b dir="ltr">{phone || t("غير مسجل")}</b>{phone && <><a href={`tel:${phone}`} title={t("اتصال")}><Icon name="phone" size={14} /></a><a href={reportUrl || getWhatsAppUrl(phone)} target="_blank" rel="noreferrer" title={t("واتساب")}><span className="whatsapp-mark">W</span></a></>}</div>;
}
