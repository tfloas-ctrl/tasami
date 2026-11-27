import { useEffect, useState, type ReactNode } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { useLang } from '@/lib/i18n';

type ConfirmActionProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  body?: ReactNode;
  confirmLabel: string;
  variant?: 'primary' | 'danger' | 'success';
  note?: 'none' | 'optional' | 'required';
  noteLabel?: string;
  checkboxLabel?: string;
  children?: ReactNode;
  onConfirm: (note: string) => Promise<boolean>;
};

export function ConfirmAction({ open, onClose, title, body, confirmLabel, variant = 'primary', note = 'optional', noteLabel, checkboxLabel, children, onConfirm }: ConfirmActionProps) {
  const { t } = useLang();
  const [text, setText] = useState('');
  const [checked, setChecked] = useState(false);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (open) {
      setText('');
      setChecked(false);
      setPending(false);
    }
  }, [open]);

  const blocked = (note === 'required' && text.trim().length < 3) || (!!checkboxLabel && !checked);

  const submit = async () => {
    if (blocked || pending) return;
    setPending(true);
    const ok = await onConfirm(text.trim());
    setPending(false);
    if (ok) onClose();
  };

  return (
    <Modal open={open} onClose={pending ? () => undefined : onClose} title={title}>
      <div className="space-y-5">
        {body && <div className="text-sm leading-relaxed text-silver-300">{body}</div>}
        {children}
        {note !== 'none' && (
          <label className="block">
            <span className="label">
              {noteLabel ?? t('ملاحظة', 'Note')} {note === 'required' ? <span className="text-burgundy-300">*</span> : <span className="font-normal text-silver-500">({t('اختياري', 'optional')})</span>}
            </span>
            <textarea value={text} onChange={(event) => setText(event.target.value)} rows={3} maxLength={500} className="field resize-none"
              placeholder={t('تظهر الملاحظة للعضو في إشعاره.', 'The note is shown to the member in their notification.')} />
            {note === 'required' && <p className="mt-1.5 text-xs text-silver-500">{t('مطلوبة لهذا الإجراء.', 'Required for this action.')}</p>}
          </label>
        )}
        {checkboxLabel && (
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-warning-500/25 bg-warning-900/20 p-3.5 text-sm text-warning-300">
            <input type="checkbox" checked={checked} onChange={(event) => setChecked(event.target.checked)} className="mt-0.5 h-4 w-4 accent-burgundy-500" />
            {checkboxLabel}
          </label>
        )}
        <div className="flex flex-col-reverse gap-2 border-t hairline pt-5 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onClose} disabled={pending}>{t('إلغاء', 'Cancel')}</Button>
          <Button variant={variant} onClick={submit} loading={pending} disabled={blocked}>{confirmLabel}</Button>
        </div>
      </div>
    </Modal>
  );
}
