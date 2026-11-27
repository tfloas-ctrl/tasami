import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Save } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { useSettings } from '@/lib/settings';
import { useToast } from '@/components/ui/Toast';
import { Button } from '@/components/ui/Button';
import type { SiteSettings } from '@/lib/types';

export function useSettingDraft<K extends keyof SiteSettings>(key: K) {
  const { settings } = useSettings();
  const source = JSON.stringify(settings[key] ?? null);
  const [draft, setDraft] = useState<SiteSettings[K]>(() => JSON.parse(source));

  useEffect(() => {
    setDraft(JSON.parse(source));
  }, [source]);

  const dirty = JSON.stringify(draft ?? null) !== source;
  return { draft, setDraft, dirty, key };
}

export function useSettingsSaver() {
  const { save, reload } = useSettings();
  const toast = useToast();
  const { t } = useLang();
  const [pending, setPending] = useState(false);

  const commit = useCallback(
    async (entries: Array<[keyof SiteSettings, unknown]>) => {
      setPending(true);
      let failed = false;
      for (const [key, value] of entries) {
        const error = await save(key, value);
        if (error) {
          failed = true;
          break;
        }
      }
      await reload();
      setPending(false);
      toast(failed ? t('تعذر حفظ التغييرات. حاول مرة أخرى.', 'Could not save changes. Please try again.') : t('تم الحفظ.', 'Saved.'), failed ? 'error' : 'success');
      return !failed;
    },
    [save, reload, toast, t],
  );

  return { commit, pending };
}

type GroupProps = {
  title: string;
  description?: string;
  dirty: boolean;
  pending: boolean;
  onSave: () => void;
  error?: string | null;
  children: ReactNode;
};

export function SettingsGroup({ title, description, dirty, pending, onSave, error, children }: GroupProps) {
  const { t } = useLang();
  return (
    <section className="glass rounded-2xl">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b hairline px-5 py-4 sm:px-6">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-snow">
            {title}
            {dirty && <span className="h-1.5 w-1.5 rounded-full bg-burgundy-400" title={t('تغييرات غير محفوظة', 'Unsaved changes')} />}
          </h2>
          {description && <p className="mt-1 max-w-2xl text-xs leading-relaxed text-silver-400">{description}</p>}
        </div>
      </header>
      <div className="space-y-5 px-5 py-5 sm:px-6">{children}</div>
      <footer className="flex flex-wrap items-center justify-end gap-3 border-t hairline px-5 py-3 sm:px-6">
        {error && <p className="me-auto text-xs text-danger-300">{error}</p>}
        {dirty && !error && <p className="me-auto text-xs text-silver-500">{t('لديك تغييرات غير محفوظة.', 'You have unsaved changes.')}</p>}
        <Button size="sm" icon={<Save className="h-4 w-4" />} onClick={onSave} loading={pending} disabled={!dirty || !!error}>
          {t('حفظ', 'Save')}
        </Button>
      </footer>
    </section>
  );
}
