import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { useLang } from '@/lib/i18n';
import { useToast } from '@/components/ui/Toast';
import { friendlyError } from '@/lib/errors';

export type ModuleProgress = { completed: boolean; saved: boolean };
export type ProgressMap = Record<string, ModuleProgress>;

const empty: ModuleProgress = { completed: false, saved: false };

export function useEducationProgress() {
  const { session, profile } = useAuth();
  const { t } = useLang();
  const toast = useToast();
  const userId = session?.user.id ?? null;
  const canSave = !!userId && profile?.account_status === 'active';

  const [progress, setProgress] = useState<ProgressMap>({});
  const [loading, setLoading] = useState(false);
  const ref = useRef<ProgressMap>({});

  const commit = useCallback((next: ProgressMap) => {
    ref.current = next;
    setProgress(next);
  }, []);

  useEffect(() => {
    if (!canSave) {
      commit({});
      setLoading(false);
      return undefined;
    }
    let active = true;
    setLoading(true);
    void supabase
      .from('education_progress')
      .select('module_key, completed, saved')
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          const msg = friendlyError(error);
          toast(t(msg.ar, msg.en), 'error');
        } else {
          const map: ProgressMap = {};
          for (const row of (data ?? []) as Array<{ module_key: string; completed: boolean; saved: boolean }>) {
            map[row.module_key] = { completed: !!row.completed, saved: !!row.saved };
          }
          commit(map);
        }
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [canSave, userId, commit, toast, t]);

  const persist = useCallback(
    async (key: string, patch: Partial<ModuleProgress>) => {
      if (!canSave || !userId) {
        toast(t('سجّل الدخول لحفظ تقدمك', 'Sign in to save your progress'), 'info');
        return false;
      }
      const previous = ref.current[key] ?? empty;
      const next = { ...previous, ...patch };
      commit({ ...ref.current, [key]: next });
      try {
        const { data, error } = await supabase
          .from('education_progress')
          .update({ completed: next.completed, saved: next.saved, updated_at: new Date().toISOString() })
          .eq('module_key', key)
          .eq('user_id', userId)
          .select('module_key');
        if (error) throw error;
        if (!data || data.length === 0) {
          const { error: insertError } = await supabase.from('education_progress').insert({ module_key: key, completed: next.completed, saved: next.saved });
          if (insertError) throw insertError;
        }
        return true;
      } catch (err) {
        commit({ ...ref.current, [key]: previous });
        const msg = friendlyError(err);
        toast(t(msg.ar, msg.en), 'error');
        return false;
      }
    },
    [canSave, userId, commit, toast, t],
  );

  const setCompleted = useCallback((key: string, value: boolean) => persist(key, { completed: value }), [persist]);
  const setSaved = useCallback((key: string, value: boolean) => persist(key, { saved: value }), [persist]);

  return { progress, loading, canSave, setCompleted, setSaved };
}
