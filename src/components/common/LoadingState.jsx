import { t } from '../../i18n/language.js';
export default function LoadingState() {
  return <div className="loading-state" role="status"><span className="spinner" /><p>{t("جارٍ تحميل بيانات الطلاب...")}</p></div>;
}
