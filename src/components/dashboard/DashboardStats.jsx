import { t } from '../../i18n/language.js';
import { useMemo } from 'react';
import { computeStats } from '../../utils/searchUtils.js';
import StatCard from './StatCard.jsx';

export default function DashboardStats({ students }) {
  const stats = useMemo(() => computeStats(students), [students]);
  return <section className="stats-grid" aria-label={t("إحصائيات المتابعة")}>
    <StatCard label={t("إجمالي الطلاب")} value={stats.totalStudents} tone="blue" icon="users" />
    <StatCard label={t("متابعة حديثة (≤ 3 أيام)")} value={stats.recent} tone="success" icon="phone" />
    <StatCard label={t("بحاجة لاتصال عاجل")} value={stats.urgent} tone="danger" icon="alert" />
    <StatCard label={t("إجمالي المحاضرات")} value={stats.uniqueLessons} tone="warning" icon="check" />
  </section>;
}
