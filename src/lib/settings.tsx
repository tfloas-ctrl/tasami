import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { supabase, supabaseConfigured } from '@/lib/supabase';
import type { SiteSettings } from '@/lib/types';

const defaults: SiteSettings = {
  founding_year: '2016',
  founding_verified: false,
  support_telegram_url: 'https://t.me/+Pr2mO4mgsz9kMTAy',
  support_hours: { ar: '', en: '' },
  support_24_7: false,
  withdrawal_min: null,
  withdrawal_fee: null,
  withdrawal_processing: { ar: '', en: '' },
  deposit_methods: [],
  deposit_instructions: { ar: '', en: '' },
  usdt_wallet_address: '',
  usdt_network: '',
  usdt_rate_note: '',
  sawa_payment_number: '',
  sawa_payment_instructions: { ar: '', en: '' },
  currency: 'SAR',
  maintenance_mode: false,
  market_data_source: '',
  hero: {
    headline_ar: 'التسامي.\nرؤية تتجاوز حدود الأسواق.',
    headline_en: 'TASAMI.\nA Vision Beyond the Markets.',
    sub_ar: 'منظومة تجمع المعرفة المالية، والتحليل المتقدم، والتكنولوجيا الذكية، في تجربة متطورة لعالم الأسواق.',
    sub_en: 'An ecosystem uniting financial knowledge, advanced analysis and intelligent technology in a refined experience of the markets.',
  },
  about: { mission_ar: '', mission_en: '' },
  timeline: [],
  faqs: [],
  legal: {},
};

type SettingsValue = {
  settings: SiteSettings;
  loaded: boolean;
  reload: () => Promise<void>;
  /** Admin-only: upserts one key. Returns an error message or null. */
  save: (key: keyof SiteSettings, value: unknown) => Promise<string | null>;
};

const SettingsContext = createContext<SettingsValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<SiteSettings>(defaults);
  const [loaded, setLoaded] = useState(false);

  const reload = useCallback(async () => {
    if (!supabaseConfigured) {
      setLoaded(true);
      return;
    }
    try {
      const { data, error } = await supabase.from('site_settings').select('key, value');
      if (error) {
        console.error('settings load failed', error);
        setLoaded(true);
        return;
      }
      const merged = { ...defaults } as Record<string, unknown>;
      for (const row of data ?? []) {
        if (row.value !== null && row.value !== undefined) merged[row.key as string] = row.value;
      }
      setSettings(merged as SiteSettings);
    } catch (error) {
      console.error('settings load failed', error);
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const save = useCallback(async (key: keyof SiteSettings, value: unknown) => {
    if (!supabaseConfigured) return 'missing_configuration';
    try {
      const { error } = await supabase.from('site_settings').upsert({ key, value, updated_at: new Date().toISOString() });
      if (error) {
        console.error('settings save failed', error);
        return 'save_failed';
      }
      setSettings((current) => ({ ...current, [key]: value }));
      return null;
    } catch (error) {
      console.error('settings save failed', error);
      return 'save_failed';
    }
  }, []);

  const value = useMemo(() => ({ settings, loaded, reload, save }), [settings, loaded, reload, save]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (!context) throw new Error('useSettings must be used inside SettingsProvider');
  return context;
}
