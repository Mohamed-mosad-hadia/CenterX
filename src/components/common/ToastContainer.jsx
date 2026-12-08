import { t } from '../../i18n/language.js';
import Icon from './Icon.jsx';

export default function ToastContainer({ toasts }) {
  return <div className="toast-container" aria-live="polite">{toasts.map((toast) => <div key={toast.id} className={`toast toast--${toast.type}`}><Icon name={toast.type === 'error' ? 'alert' : 'check'} />{t(toast.message)}</div>)}</div>;
}
