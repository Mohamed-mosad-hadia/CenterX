import { t } from '../../i18n/language.js';
import Button from './Button.jsx';
import Icon from './Icon.jsx';

export default function EmptyState({ onReset }) {
  return (
    <div className="empty-state">
      <Icon name="search" size={36} />
      <h3>{t("لا توجد نتائج مطابقة")}</h3>
      <p>{t("جرّب تغيير كلمات البحث أو إعادة تعيين عوامل التصفية.")}</p>
      <Button onClick={onReset}>{t("إعادة تعيين الفلاتر")}</Button>
    </div>
  );
}
