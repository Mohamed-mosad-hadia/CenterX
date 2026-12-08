import Button from './Button.jsx';
import Icon from './Icon.jsx';

export default function EmptyState({ onReset }) {
  return (
    <div className="empty-state">
      <Icon name="search" size={36} />
      <h3>لا توجد نتائج مطابقة</h3>
      <p>جرّب تغيير كلمات البحث أو إعادة تعيين عوامل التصفية.</p>
      <Button onClick={onReset}>إعادة تعيين الفلاتر</Button>
    </div>
  );
}
