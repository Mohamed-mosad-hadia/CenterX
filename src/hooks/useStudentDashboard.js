import { useEffect, useState } from 'react';
import { getStudentDashboardData } from '../services/studentDashboardService.js';

export function useStudentDashboard(session) {
  const [state, setState] = useState({ data: null, loading: true, error: '' });
  useEffect(() => {
    let active = true;
    setState({ data: null, loading: true, error: '' });
    getStudentDashboardData(session).then((data) => {
      if (active) setState({ data, loading: false, error: '' });
    }).catch((error) => {
      if (active) setState({ data: null, loading: false, error: error.message || 'تعذر تحميل لوحة الطالب' });
    });
    return () => { active = false; };
  }, [session]);
  return state;
}
