import { locale, t } from '../i18n/language.js';
import { useMemo, useState } from 'react';
import Icon from '../components/common/Icon.jsx';
import { useStudentDashboard } from '../hooks/useStudentDashboard.js';
import { getWhatsAppUrl } from '../utils/phoneUtils.js';

export default function StudentDashboardPage({ session, onLogout, languageToggle, data: providedData }) {
  const dashboard = useStudentDashboard(session);
  if (!providedData && dashboard.loading) return <StudentPortalState text={t("جارٍ تحميل لوحة الطالب…")} />;
  if (!providedData && !dashboard.data) return <StudentPortalState text={dashboard.error || t("تعذر التحميل")} tone="error" />;
  return <Dashboard data={providedData || dashboard.data} session={session} onLogout={onLogout} languageToggle={languageToggle}/>;
}

function Dashboard({data,session,onLogout,languageToggle}) {
  const { student, summary, progress, teacher, records, payments } = data;
  // Restore this line with the quick cards below.
  // const { nextSession, announcement } = data;
  const [recordFilter, setRecordFilter] = useState('all');
  const visibleRecords = useMemo(() => records.filter((record) => (
    recordFilter === 'all' || (record.attendance === (recordFilter === 'present'))
  )), [recordFilter, records]);
  const progressPercent = progress.totalLessons ? Math.min(100, Math.round(progress.completedLessons * 100 / progress.totalLessons)) : null;
  const teacherMessage = `السلام عليكم ${teacher.name}، أنا الطالب ${student.name} وأرغب في الاستفسار عن المتابعة الدراسية.`;
  const teacherWhatsAppUrl = getWhatsAppUrl(teacher.whatsappNumber, teacherMessage);
  return <div className="student-portal">
    <header className="student-portal__header"><div className="student-portal__header-inner">
      <div className="student-portal__brand"><span><Icon name="book" size={24} /></span><div><b>{t("مركز د/ الجرايحي التعليمي")}</b><small>{t("لوحة متابعة الطالب")}</small></div></div>
      <nav className="student-portal__nav" aria-label={t("التنقل السريع")}><a href="#overview">{t("نظرة عامة")}</a><a href="#performance">{t("الأداء")}</a><a href="#payments">{t("الدفعات")}</a></nav>
      <div className="student-portal__account"><span className="online-dot">{t("متصل")}</span><div><b>{session.displayName || student.name}</b><small>{t("حساب طالب")}</small></div>{languageToggle}<button className="student-portal__logout" type="button" onClick={onLogout}><Icon name="logOut" size={17} />{t("تسجيل الخروج")}</button></div>
    </div></header>

    <main className="student-portal__main" id="overview">
      <section className="student-welcome student-reveal">
        <div className="student-welcome__copy"><span className="student-welcome__eyebrow">{t("مرحباً بعودتك 👋")}</span><h1>{student.name}</h1><p>{t("كل ما تحتاجه لمتابعة تقدمك الدراسي موجود هنا، بخطوات واضحة ومحدثة.")}</p><div className="student-welcome__chips"><span><Icon name="users" size={14} />{student.group?.name || t("غير محددة")}</span><span><Icon name="phone" size={14} /><bdi>{student.phone}</bdi></span></div></div>
        <div className="student-progress-ring" style={{ '--progress': `${progressPercent * 3.6}deg` }}><div><strong>{progressPercent == null ? '—' : progressPercent + '%'}</strong><small>{t("تقدم الخطة")}</small></div></div>
        <dl><div><dt>{t("المحاضرات المكتملة")}</dt><dd>{formatNumber(progress.completedLessons)}{progress.totalLessons ? ` / ${formatNumber(progress.totalLessons)}` : ''}</dd></div><div><dt>{t("أيام الالتزام")}</dt><dd>{progress.streakDays ?? '—'}</dd></div><div><dt>{t("تاريخ التسجيل")}</dt><dd>{formatDate(student.registrationDate)}</dd></div></dl>
      </section>

      {/* Quick cards temporarily hidden.
      <section className="student-quick-grid student-reveal" aria-label="المواعيد والتنبيهات">
        <article className="next-session-card"><span className="quick-card__icon"><Icon name="book" /></span><div><small>الحصة القادمة</small><h2>{nextSession?.title || 'لم يُحدد موعد'}</h2><p>{nextSession && formatDate(nextSession.date)} {nextSession?.time}</p><b>{nextSession?.location}</b></div></article>
        <article className="announcement-card"><span className="quick-card__icon"><Icon name="alert" /></span><div><small>إعلان المدرس</small><h2>{announcement?.title || 'لا توجد إعلانات'}</h2><p>{announcement?.text}</p></div></article>
        <article className="teacher-contact-card"><span className="quick-card__icon"><Icon name="message" /></span><div><small>هل لديك سؤال؟</small><h2>تواصل مع {teacher.name}</h2><p>{teacher.whatsappNumber ? 'أرسل استفسارك مباشرة عبر واتساب.' : 'رقم التواصل غير مسجل.'}</p></div>{teacher.whatsappNumber && <a href={teacherWhatsAppUrl} target="_blank" rel="noreferrer"><span className="whatsapp-mark">W</span>فتح واتساب</a>}</article>
      </section>
      */}

      <section className="student-summary student-reveal" aria-label={t("ملخص أداء الطالب")}>
        <SummaryCard label={t("متوسط الدرجات")} value={summary.averageGrade == null ? '—' : `${formatNumber(summary.averageGrade)}%`} tone="indigo" icon="check" />
        <SummaryCard label={t("نسبة الحضور")} value={summary.attendanceRate == null ? '—' : `${formatNumber(summary.attendanceRate)}%`} tone="success" icon="users" />
        <SummaryCard label={t("الدفعات المدفوعة")} value={`${summary.paidCount} / ${summary.totalPayments}`} tone="warning" icon="archive" />
        <SummaryCard label={t("سلسلة الالتزام")} value={progress.streakDays ?? "—"} tone="purple" icon="book" />
      </section>

      <div className="student-portal__content-grid student-reveal" id="performance">
        <DashboardSection title={t("سجل الحضور والدرجات")} count={t("{} سجلات", visibleRecords.length)} actions={<div className="record-filters" aria-label={t("تصفية السجل")}>{[['all', t("الكل")], ['present', t("حضور")], ['absent', t("غياب")]].map(([value, label]) => <button className={recordFilter === value ? 'active' : ''} type="button" key={value} onClick={() => setRecordFilter(value)}>{label}</button>)}</div>}>
          <div className="student-table-scroll"><table className="student-data-table"><thead><tr><th>{t("التاريخ")}</th><th>{t("الدرجة")}</th><th>{t("الحالة")}</th><th>{t("الملاحظات")}</th></tr></thead><tbody>{visibleRecords.length ? visibleRecords.map((record) => <tr key={record.id}><td>{record.title}<br />{formatDate(record.date)}</td><td><div className="grade-cell"><b>{record.grade == null ? '—' : formatNumber(record.grade)}</b>{record.grade != null && <span><i style={{ width: `${record.grade}%` }} /></span>}</div></td><td>{record.attendance == null ? t("غير مسجل") : <StatusBadge success={record.attendance} successText={t("حضر")} dangerText={t("غاب")} />}</td><td style={{whiteSpace:'pre-line'}}>{record.notes || t("بدون ملاحظات")}</td></tr>) : <tr><td colSpan="4" className="student-table-empty">{t("لا توجد نتائج مطابقة لهذا الفلتر.")}</td></tr>}</tbody></table></div>
        </DashboardSection>
        <DashboardSection title={t("سجل الدفعات الشهرية")} count={t("{} مدفوعة", summary.paidCount)} id="payments">
          <div className="student-payments">{payments.length ? payments.map((payment) => <div key={payment.id}><span><Icon name="archive" size={17} />{formatDate(payment.date)} · {formatNumber(payment.amount_minor / 100)}{t("ج.م.")}</span>{payment.notes && <span>{payment.notes}</span>}<StatusBadge success successText={t("مدفوع")} /></div>) : <p className="student-table-empty">{t("لا توجد دفعات حالياً.")}</p>}</div>
        </DashboardSection>
      </div>
    </main>
    <footer className="student-portal__footer"><div><span className="student-portal__footer-mark"><Icon name="book" size={20} /></span><div><b>{t("مركز د/ الجرايحي التعليمي")}</b><small>{t("نتابع تقدمك خطوة بخطوة نحو أفضل نتيجة.")}</small></div></div>{teacher.whatsappNumber && <a href={teacherWhatsAppUrl} target="_blank" rel="noreferrer"><span className="whatsapp-mark">W</span>{t("تواصل مع المدرس")}</a>}</footer>
    {teacher.whatsappNumber && <a className="student-whatsapp-fab" href={teacherWhatsAppUrl} target="_blank" rel="noreferrer" aria-label={t("تواصل مع المدرس عبر واتساب")}><span>W</span><b>{t("تواصل مع المدرس")}</b></a>}
  </div>;
}

function StudentPortalState({ text, tone = 'loading' }) {
  return <main className={`student-portal-state student-portal-state--${tone}`}><div>{tone === 'loading' && <span className="spinner" />}<h1>{t(text)}</h1></div></main>;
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
function formatDate(value) { if (!value || Number.isNaN(asDate(value).getTime())) return '—'; return new Intl.DateTimeFormat(locale(), { year: 'numeric', month: 'short', day: 'numeric' }).format(asDate(value)); }
function formatNumber(value) { return new Intl.NumberFormat(locale(), { maximumFractionDigits: 1 }).format(value); }
