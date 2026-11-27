import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';

type ModalProps = { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean };

export function Modal({ open, onClose, title, children, wide = false }: ModalProps) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-ink/80 p-0 backdrop-blur-sm animate-fade-in sm:items-center sm:p-6"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title}
        className={`glass-strong gradient-border relative max-h-[92vh] w-full overflow-y-auto rounded-t-3xl p-6 shadow-luxe animate-fade-up sm:rounded-3xl sm:p-8 ${wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'}`}>
        <div className="mb-6 flex items-start justify-between gap-4">
          <h2 className="text-xl font-semibold text-snow">{title}</h2>
          <button onClick={onClose} className="rounded-full p-2 text-silver-400 transition hover:bg-white/5 hover:text-snow" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
