import { t } from '../i18n/language.js';
import { useEffect,useState } from 'react';
import LoginPage from '../pages/LoginPage.jsx';
import StudentsPage from '../pages/StudentsPage.jsx';
import StudentDashboardPage from '../pages/StudentDashboardPage.jsx';
import { authenticateUser,getSession,clearSession } from '../services/authService.js';

export default function App() {
  const [lang, setLang] = useState(() => {
    try { return localStorage.getItem('centerx-language') === 'en' ? 'en' : 'ar'; }
    catch { return 'ar'; }
  });
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';
  document.title = lang === 'en' ? 'CenterX | Student Tracking' : 'نظام متابعة الطلاب والمجموعات والمحاضرات';

  function changeLanguage(event) {
    const choice = event.target.value;
    setLang(choice);
    try { localStorage.setItem('centerx-language', choice); } catch { /* Session preference still works. */ }
  }

  const [session,setSession] = useState(undefined);
  const [error,setError] = useState('');
  useEffect(() => {
    let active = true;
    const ended = () => setSession(null);
    window.addEventListener('session-ended',ended);
    getSession().then(value => active && setSession(value)).catch(e => {
      if (active && e.status !== 401) setError("تعذر الاتصال بالخادم");
    });
    return () => {active=false; window.removeEventListener('session-ended',ended);};
  },[]);
  async function logout() {
    try { await clearSession(); setSession(null); } catch { setError("تعذر تسجيل الخروج"); }
  }
  let screen;
  if (error) {
    screen = <main role="alert">{t(error)} <button onClick={() => location.reload()}>{t("إعادة المحاولة")}</button></main>;
  } else if (session === undefined) {
    screen = <main>{t("جارٍ التحقق من الجلسة…")}</main>;
  } else if (!session) {
    screen = <LoginPage onLogin={async data => setSession(await authenticateUser(data))} />;
  } else if (session.role === 'student') {
    screen = <StudentDashboardPage session={session} onLogout={logout} />;
  } else {
    screen = <StudentsPage session={session} onLogout={logout} />;
  }

  return <>
    <div className="language-bar">
      <label><span>{lang === 'en' ? 'Language' : 'اللغة'}</span>
        <select value={lang} onChange={changeLanguage}>
          <option value="ar" lang="ar">العربية</option>
          <option value="en" lang="en">English</option>
        </select>
      </label>
    </div>
    {screen}
  </>;

}
