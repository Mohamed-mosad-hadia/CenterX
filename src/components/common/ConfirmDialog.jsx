import { t } from '../../i18n/language.js';
import Button from './Button.jsx';
import Icon from './Icon.jsx';
import Modal from './Modal.jsx';

export default function ConfirmDialog({ confirmation, onCancel }) {
  return (
    <Modal open={Boolean(confirmation)} onClose={onCancel} title={confirmation?.title || t("تأكيد الإجراء")} size="sm">
      <div className="confirm-dialog">
        <div className="confirm-dialog__icon"><Icon name="trash" size={24} /></div>
        <p>{confirmation?.message}</p>
        <div className="confirm-dialog__actions">
          <Button onClick={onCancel}>{t("إلغاء")}</Button>
          <Button variant="danger" onClick={() => { confirmation?.onConfirm(); onCancel(); }}>{t("نعم، تأكيد")}</Button>
        </div>
      </div>
    </Modal>
  );
}
