import Icon from '../common/Icon.jsx';

export default function StatCard({ label, value, tone, icon }) {
  return <article className="stat-card"><div className={`stat-card__icon stat-card__icon--${tone}`}><Icon name={icon} size={24} /></div><div><span>{label}</span><strong className={`text-${tone}`}>{value}</strong></div></article>;
}
