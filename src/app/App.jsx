import { useEffect,useState } from 'react';
import LoginPage from '../pages/LoginPage.jsx';
import StudentsPage from '../pages/StudentsPage.jsx';
import StudentDashboardPage from '../pages/StudentDashboardPage.jsx';
import { authenticateUser,getSession,clearSession } from '../services/authService.js';

export default function App() {
  const [session,setSession] = useState(undefined);
  const [error,setError] = useState('');
  useEffect(() => {
    let active = true;
    const ended = () => setSession(null);
    window.addEventListener('session-ended',ended);
    getSession().then(value => active && setSession(value)).catch(e => {
      if (active && e.status !== 401) setError('تعذر الاتصال بالخادم');
    });
    return () => {active=false; window.removeEventListener('session-ended',ended);};
  },[]);
  async function logout() {
    try { await clearSession(); setSession(null); } catch { setError('تعذر تسجيل الخروج'); }
  }
  if (error) return <main role="alert">{error} <button onClick={() => location.reload()}>إعادة المحاولة</button></main>;
  if (session === undefined) return <main>جارٍ التحقق من الجلسة…</main>;
  if (!session) return <LoginPage onLogin={async data => setSession(await authenticateUser(data))}/>;
  return session.role === 'student' ? <StudentDashboardPage session={session} onLogout={logout}/> : <StudentsPage session={session} onLogout={logout}/>;
}
