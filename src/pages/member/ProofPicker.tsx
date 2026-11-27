import { useEffect, useId, useState } from 'react';
import { FileText, UploadCloud, X } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { PROOF_ACCEPT, validateProof } from '@/pages/member/proof';

export function ProofPicker({ file, onChange }: { file: File | null; onChange: (file: File | null) => void }) {
  const { t } = useLang();
  const id = useId();
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!file || !file.type.startsWith('image/')) {
      setPreview(null);
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const pick = (next: File | undefined) => {
    if (!next) return;
    const problem = validateProof(next);
    if (problem) {
      setError(t(problem.ar, problem.en));
      onChange(null);
      return;
    }
    setError(null);
    onChange(next);
  };

  return (
    <div>
      <span className="label">{t('إثبات التحويل (اختياري)', 'Transfer proof (optional)')}</span>
      {file ? (
        <div className="flex items-center gap-3 rounded-xl border hairline bg-ink/50 p-3">
          {preview ? (
            <img src={preview} alt="" className="h-14 w-14 rounded-lg object-cover" />
          ) : (
            <span className="flex h-14 w-14 items-center justify-center rounded-lg bg-indigo-900/60 text-indigo-300"><FileText className="h-6 w-6" /></span>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm text-snow" dir="ltr">{file.name}</p>
            <p className="text-[11px] text-silver-500" dir="ltr">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
          </div>
          <button type="button" onClick={() => onChange(null)} className="rounded-full p-2 text-silver-400 hover:bg-white/5 hover:text-snow" aria-label={t('إزالة الملف', 'Remove file')}>
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <label htmlFor={id} className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-white/15 bg-ink/40 px-4 py-6 text-center transition hover:border-indigo-400/50 hover:bg-indigo-950/40">
          <UploadCloud className="h-6 w-6 text-indigo-300" />
          <span className="text-sm text-silver-200">{t('اختر صورة أو ملف PDF', 'Choose an image or PDF')}</span>
          <span className="text-[11px] text-silver-500">JPG · PNG · WEBP · PDF — {t('حتى 5 ميغابايت', 'up to 5 MB')}</span>
        </label>
      )}
      <input id={id} type="file" accept={PROOF_ACCEPT} className="sr-only" onChange={(event) => { pick(event.target.files?.[0]); event.target.value = ''; }} />
      {error && <p className="mt-2 text-xs text-danger-300" role="alert">{error}</p>}
    </div>
  );
}
