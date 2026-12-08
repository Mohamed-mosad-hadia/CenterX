import { useMemo } from 'react';
import { computeStats } from '../../utils/searchUtils.js';
import StatCard from './StatCard.jsx';

export default function DashboardStats({ students }) {
  const stats = useMemo(() => computeStats(students), [students]);
  return <section className="stats-grid" aria-label="إحصائيات المتابعة">
    <StatCard label="إجمالي الطلاب" value={stats.totalStudents} tone="blue" icon="users" />
    <StatCard label="متابعة حديثة (≤ 3 أيام)" value={stats.recent} tone="success" icon="phone" />
    <StatCard label="بحاجة لاتصال عاجل" value={stats.urgent} tone="danger" icon="alert" />
    <StatCard label="إجمالي المحاضرات المذاكرة" value={stats.totalLectures} tone="warning" icon="check" />
  </section>;
}
