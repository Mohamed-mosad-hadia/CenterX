import { t } from '../i18n/language.js';
import { useCallback, useMemo, useState } from 'react';
import AppHeader from '../components/common/AppHeader.jsx';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import Icon from '../components/common/Icon.jsx';
import LoadingState from '../components/common/LoadingState.jsx';
import ToastContainer from '../components/common/ToastContainer.jsx';
import BackupManager from '../components/data/BackupManager.jsx';
import WhatsAppReport from '../components/data/WhatsAppReport.jsx';
import DashboardStats from '../components/dashboard/DashboardStats.jsx';
import GroupManager from '../components/groups/GroupManager.jsx';
import PaymentManager from '../components/data/PaymentManager.jsx';
import LectureManager from '../components/lectures/LectureManager.jsx';
import StudentCard from '../components/students/StudentCard.jsx';
import StudentFilters from '../components/students/StudentFilters.jsx';
import StudentForm from '../components/students/StudentForm.jsx';
import StudentTable from '../components/students/StudentTable.jsx';
import TeamManager from '../components/users/TeamManager.jsx';
import { PERMISSIONS } from '../config/staticFrontendData.js';
import { useFilters } from '../hooks/useFilters.js';
import { useStudents } from '../hooks/useStudents.js';
import { downloadCsv } from '../services/exportService.js';
import { api } from '../services/api.js';
import { hasPermission } from '../services/authService.js';

export default function StudentsPage({ session, onLogout, languageToggle }) {
  const [toasts, setToasts] = useState([]);
  const notify = useCallback((message, type = 'success') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((current) => [...current, { id, message, type }]);
    window.setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), 3500);
  }, []);
  const { students, stageGroups, groupPlans, loading, storageState, actions } = useStudents({ notify });
  const filtering = useFilters(students, stageGroups);
  const [studentForm, setStudentForm] = useState({ open: false, id: null });
  const [paymentStudent, setPaymentStudent] = useState(null);
  const [lectureStudentId, setLectureStudentId] = useState(null);
  const [reportStudentId, setReportStudentId] = useState(null);
  const [groupsOpen, setGroupsOpen] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);
  const [teamOpen, setTeamOpen] = useState(false);
  const [warningHidden, setWarningHidden] = useState(false);
  const [confirmation, setConfirmation] = useState(null);

  const activeStudent = useMemo(() => students.find((student) => student.id === studentForm.id) || null, [studentForm.id, students]);
  const lectureStudent = useMemo(() => students.find((student) => student.id === lectureStudentId) || null, [lectureStudentId, students]);
  const reportStudent = useMemo(() => students.find((student) => student.id === reportStudentId) || null, [reportStudentId, students]);
  const confirm = useCallback((title, message, onConfirm) => setConfirmation({ title, message, onConfirm }), []);
  const can = useCallback((permission) => hasPermission(session, permission), [session]);

  const studentActions = {
    onPayments: can(PERMISSIONS.MANAGE_PAYMENTS) ? setPaymentStudent : undefined,
    onLectures: can(PERMISSIONS.MANAGE_LECTURES) ? setLectureStudentId : undefined,
    onReport: can(PERMISSIONS.SEND_REPORTS) ? setReportStudentId : undefined,
    onEdit: can(PERMISSIONS.UPDATE_STUDENT) ? (id) => setStudentForm({ open: true, id }) : undefined,
    onDelete: can(PERMISSIONS.DELETE_STUDENT) ? (student) => confirm(t("حذف الطالب"), t("هل أنت متأكد من رغبتك في حذف بيانات الطالب \"{}\" نهائياً من النظام؟", student.name), () => actions.deleteStudent(student.id)) : undefined,
  };

  async function exportCsv() {
    if (!students.length) return notify(t("لا توجد بيانات طلاب لتصديرها"), 'error');
    try { downloadCsv(await api('/export')); } catch(e) { return notify(e.message,'error'); }
    notify(t("تم تصدير ملف الإكسل (CSV) بنجاح!"), 'success');
  }

  async function importBackup(text) {
    await actions.importData(JSON.parse(text));
  }

  return <div className="app-shell">
    <AppHeader languageToggle={languageToggle} storageState={storageState} session={session}
      onAdd={can(PERMISSIONS.CREATE_STUDENT) ? () => setStudentForm({ open: true, id: null }) : undefined}
      onTeam={can(PERMISSIONS.MANAGE_TEAM) ? () => setTeamOpen(true) : undefined}
      onGroups={can(PERMISSIONS.MANAGE_GROUPS) ? () => setGroupsOpen(true) : undefined}
      onBackup={can(PERMISSIONS.MANAGE_BACKUPS) ? () => setBackupOpen(true) : undefined}
      onExport={can(PERMISSIONS.EXPORT_DATA) ? exportCsv : undefined} onLogout={onLogout} />
    {!storageState.persistent && !warningHidden && <div className="storage-warning"><Icon name="alert" /><span><b>{t("تنبيه الحفظ:")}</b> {t(storageState.error)}</span><button onClick={() => setWarningHidden(true)}>{t("إغلاق")}</button></div>}
    <main className="main-content">
      {loading ? <LoadingState /> : <>
        <DashboardStats students={students} />
        <StudentFilters {...filtering} onFilter={filtering.updateFilter} onView={filtering.setView} />
        {!filtering.visibleStudents.length ? <EmptyState onReset={filtering.resetFilters} /> : filtering.view === 'cards'
          ? <section className="students-grid">{filtering.visibleStudents.map((student) => <StudentCard key={student.id} student={student} onLogCall={can(PERMISSIONS.UPDATE_CONTACT) ? actions.logCallToday : undefined} {...studentActions} />)}</section>
          : <StudentTable students={filtering.visibleStudents} onLogCall={can(PERMISSIONS.UPDATE_CONTACT) ? actions.logCallToday : undefined} {...studentActions} />}
      </>}
    </main>
    <footer className="app-footer">{t("نظام متابعة الطلاب — البيانات محفوظة على الخادم.")}</footer>
    <TeamManager open={teamOpen} onClose={() => setTeamOpen(false)} notify={notify} />
    <StudentForm open={studentForm.open} student={activeStudent} students={students} stageGroups={stageGroups} onClose={() => setStudentForm({ open: false, id: null })} onSave={actions.saveStudent} onAddGroup={can(PERMISSIONS.MANAGE_GROUPS) ? actions.addGroup : undefined} notify={notify} />
    {paymentStudent && <PaymentManager student={students.find(item => item.id === paymentStudent)} onClose={() => setPaymentStudent(null)} notify={notify} />}
    <LectureManager student={lectureStudent} onClose={() => setLectureStudentId(null)} actions={actions} confirm={confirm} notify={notify} />
    <GroupManager open={groupsOpen} onClose={() => setGroupsOpen(false)} stageGroups={stageGroups} groupPlans={groupPlans} actions={actions} confirm={confirm} notify={notify} />
    <BackupManager open={backupOpen} onClose={() => setBackupOpen(false)} students={students} stageGroups={stageGroups} onImportFile={importBackup} onReset={actions.resetData} onManualSave={actions.manualSave} confirm={confirm} notify={notify} />
    <WhatsAppReport student={reportStudent} onClose={() => setReportStudentId(null)} notify={notify} />
    <ConfirmDialog confirmation={confirmation} onCancel={() => setConfirmation(null)} />
    <ToastContainer toasts={toasts} />
  </div>;
}
