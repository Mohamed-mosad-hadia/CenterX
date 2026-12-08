import { useMemo, useState } from 'react';
import Icon from '../components/common/Icon.jsx';
import { useStudentDashboard } from '../hooks/useStudentDashboard.js';
import { getWhatsAppUrl } from '../utils/phoneUtils.js';

export default function StudentDashboardPage({ session, onLogout, data: providedData }) {
  const dashboard = useStudentDashboard(session);
  if (!providedData && dashboard.loading) return <StudentPortalState text="جارٍ تحميل لوحة الطالب…" />;
  if (!providedData && !dashboard.data) return <StudentPortalState text={dashboard.error || 'تعذر التحميل'} tone="error" />;
  return <Dashboard data={providedData || dashboard.data} session={session} onLogout={onLogout}/>;
}

function Dashboard({data,session,onLogout}) {
  const { student, summary, progress, nextSession, announcement, teacher, records, payments } = data;
  const [recordFilter, setRecordFilter] = useState('all');
  const visibleRecords = useMemo(() => records.filter((record) => (
    recordFilter === 'all' || (record.attendance === (recordFilter === 'present'))
  )), [recordFilter, records]);
  const progressPercent = progress.totalLessons ? Math.round(progress.completedLessons * 100 / progress.totalLessons) : null;
  const teacherMessage = `السلام عليكم ${teacher.name}، أنا الطالب ${student.name} وأرغب في الاستفسار عن المتابعة الدراسية.`;
  const teacherWhatsAppUrl = getWhatsAppUrl(teacher.whatsappNumber, teacherMessage);
  return <div className="student-portal" dir="rtl">
    <header className="student-portal__header"><div className="student-portal__header-inner">
      <div className="student-portal__brand"><span><Icon name="book" size={24} /></span><div><b>مركز د/ الجرايحي التعليمي</b><small>لوحة متابعة الطالب</small></div></div>
      <nav className="student-portal__nav" aria-label="التنقل السريع"><a href="#overview">نظرة عامة</a><a href="#performance">الأداء</a><a href="#payments">الدفعات</a></nav>
      <div className="student-portal__account"><span className="online-dot">متصل</span><div><b>{session.displayName || student.name}</b><small>حساب طالب</small></div><button type="button" onClick={onLogout}><Icon name="logOut" size={17} />تسجيل الخروج</button></div>
    </div></header>

    <main className="student-portal__main" id="overview">
      <section className="student-welcome student-reveal">
        <div className="student-welcome__copy"><span className="student-welcome__eyebrow">مرحباً بعودتك 👋</span><h1>{student.name}</h1><p>كل ما تحتاجه لمتابعة تقدمك الدراسي موجود هنا، بخطوات واضحة ومحدثة.</p><div className="student-welcome__chips"><span><Icon name="users" size={14} />{student.group?.name || 'غير محددة'}</span><span><Icon name="phone" size={14} /><bdi>{student.phone}</bdi></span></div></div>
        <div className="student-progress-ring" style={{ '--progress': `${progressPercent * 3.6}deg` }}><div><strong>{progressPercent == null ? '—' : progressPercent + '%'}</strong><small>تقدم الخطة</small></div></div>
        <dl><div><dt>المحاضرات المكتملة</dt><dd>{progress.completedLessons}</dd></div><div><dt>أيام الالتزام</dt><dd>{progress.streakDays ?? '—'}</dd></div><div><dt>تاريخ التسجيل</dt><dd>{formatDate(student.registrationDate)}</dd></div></dl>
      </section>

      <section className="student-quick-grid student-reveal" aria-label="المواعيد والتنبيهات">
        <article className="next-session-card"><span className="quick-card__icon"><Icon name="book" /></span><div><small>الحصة القادمة</small><h2>{nextSession?.title || 'لم يُحدد موعد'}</h2><p>{nextSession && formatDate(nextSession.date)} {nextSession?.time}</p><b>{nextSession?.location}</b></div></article>
        <article className="announcement-card"><span className="quick-card__icon"><Icon name="alert" /></span><div><small>إعلان المدرس</small><h2>{announcement?.title || 'لا توجد إعلانات'}</h2><p>{announcement?.text}</p></div></article>
        <article className="teacher-contact-card"><span className="quick-card__icon"><Icon name="message" /></span><div><small>هل لديك سؤال؟</small><h2>تواصل مع {teacher.name}</h2><p>{teacher.whatsappNumber ? 'أرسل استفسارك مباشرة عبر واتساب.' : 'رقم التواصل غير مسجل.'}</p></div>{teacher.whatsappNumber && <a href={teacherWhatsAppUrl} target="_blank" rel="noreferrer"><span className="whatsapp-mark">W</span>فتح واتساب</a>}</article>
      </section>

      <section className="student-summary student-reveal" aria-label="ملخص أداء الطالب">
        <SummaryCard label="متوسط الدرجات" value={summary.averageGrade == null ? '—' : `${formatNumber(summary.averageGrade)}%`} tone="indigo" icon="check" />
        <SummaryCard label="نسبة الحضور" value={summary.attendanceRate == null ? '—' : `${formatNumber(summary.attendanceRate)}%`} tone="success" icon="users" />
        <SummaryCard label="الدفعات المدفوعة" value={`${summary.paidCount} / ${summary.totalPayments}`} tone="warning" icon="archive" />
        <SummaryCard label="سلسلة الالتزام" value={progress.streakDays ?? "—"} tone="purple" icon="book" />
      </section>

      <div className="student-portal__content-grid student-reveal" id="performance">
        <DashboardSection title="سجل الحضور والدرجات" count={`${visibleRecords.length} سجلات`} actions={<div className="record-filters" aria-label="تصفية السجل">{[['all', 'الكل'], ['present', 'حضور'], ['absent', 'غياب']].map(([value, label]) => <button className={recordFilter === value ? 'active' : ''} type="button" key={value} onClick={() => setRecordFilter(value)}>{label}</button>)}</div>}>
          <div className="student-table-scroll"><table className="student-data-table"><thead><tr><th>التاريخ</th><th>الدرجة</th><th>الحالة</th><th>الملاحظات</th></tr></thead><tbody>{visibleRecords.length ? visibleRecords.map((record) => <tr key={record.id}><td>{record.title}<br />{formatDate(record.date)}</td><td><div className="grade-cell"><b>{record.grade == null ? '—' : formatNumber(record.grade)}</b>{record.grade != null && <span><i style={{ width: `${record.grade}%` }} /></span>}</div></td><td>{record.attendance == null ? 'غير مسجل' : <StatusBadge success={record.attendance} successText="حضر" dangerText="غاب" />}</td><td style={{whiteSpace:'pre-line'}}>{record.notes || 'بدون ملاحظات'}</td></tr>) : <tr><td colSpan="4" className="student-table-empty">لا توجد نتائج مطابقة لهذا الفلتر.</td></tr>}</tbody></table></div>
        </DashboardSection>
        <DashboardSection title="سجل الدفعات الشهرية" count={`${summary.paidCount} مدفوعة`} id="payments">
          <div className="student-payments">{payments.length ? payments.map((payment) => <div key={payment.id}><span><Icon name="archive" size={17} />{formatDate(payment.date)} · {formatNumber(payment.amount_minor / 100)} ج.م.</span>{payment.notes && <span>{payment.notes}</span>}<StatusBadge success successText="مدفوع" /></div>) : <p className="student-table-empty">لا توجد دفعات حالياً.</p>}</div>
        </DashboardSection>
      </div>
    </main>
    <footer className="student-portal__footer"><div><span className="student-portal__footer-mark"><Icon name="book" size={20} /></span><div><b>مركز د/ الجرايحي التعليمي</b><small>نتابع تقدمك خطوة بخطوة نحو أفضل نتيجة.</small></div></div>{teacher.whatsappNumber && <a href={teacherWhatsAppUrl} target="_blank" rel="noreferrer"><span className="whatsapp-mark">W</span>تواصل مع المدرس</a>}<p dir="ltr"><a href="https://www.linkedin.com/in/mohamed-mosaad-hydia" target="_blank" rel="noopener noreferrer"><u>made by Mohamed Mosaad Software Engineer</u></a></p></footer>
    {teacher.whatsappNumber && <a className="student-whatsapp-fab" href={teacherWhatsAppUrl} target="_blank" rel="noreferrer" aria-label="تواصل مع المدرس عبر واتساب"><span>W</span><b>تواصل مع المدرس</b></a>}
  </div>;
}

function StudentPortalState({ text, tone = 'loading' }) {
  return <main className={`student-portal-state student-portal-state--${tone}`} dir="rtl"><div>{tone === 'loading' && <span className="spinner" />}<h1>{text}</h1></div></main>;
}

function SummaryCard({ label, value, tone, icon }) {
  return <article className={`student-summary-card student-summary-card--${tone}`}><span><Icon name={icon} /></span><div><small>{label}</small><strong dir="ltr">{value}</strong></div></article>;
}

function DashboardSection({ title, count, actions, children, id }) {
  return <section className="student-dashboard-section" id={id}><header><div><h2>{title}</h2><span>{count}</span></div>{actions}</header>{children}</section>;
}

function StatusBadge({ success, successText, dangerText }) {
  return <span className={`student-status student-status--${success ? 'success' : 'danger'}`}><i />{success ? successText : dangerText}</span>;
}

function asDate(value) { return new Date(`${value}T12:00:00`); }
function formatDate(value) { if (!value || Number.isNaN(asDate(value).getTime())) return '—'; return new Intl.DateTimeFormat('ar-EG', { year: 'numeric', month: 'short', day: 'numeric' }).format(asDate(value)); }
function formatNumber(value) { return new Intl.NumberFormat('ar-EG', { maximumFractionDigits: 1 }).format(value); }
