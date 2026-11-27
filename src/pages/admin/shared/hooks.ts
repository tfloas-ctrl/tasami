import { useCallback, useEffect, useRef, useState } from 'react';
import { useLang } from '@/lib/i18n';
import { useToast } from '@/components/ui/Toast';
import { friendlyError } from '@/lib/errors';

type Result<T> = { data: T | null; error: unknown };

export function must<T>(result: Result<T>): T {
  if (result.error) throw result.error;
  return result.data as T;
}

export function useQuery<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const fnRef = useRef(fn);
  fnRef.current = fn;
  const key = JSON.stringify(deps);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      setData(await fnRef.current());
    } catch (cause) {
      friendlyError(cause);
      setError(true);
    }
    setLoading(false);
  }, [key]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { data, loading, error, reload, setData };
}

export function useAdminAction() {
  const toast = useToast();
  const { t } = useLang();
  const [pending, setPending] = useState(false);
  const busy = useRef(false);

  const run = useCallback(
    async (task: () => PromiseLike<{ data?: unknown; error: unknown }>, success: string | ((data: unknown) => string)) => {
      if (busy.current) return false;
      busy.current = true;
      setPending(true);
      try {
        const { data, error } = await task();
        if (error) throw error;
        toast(typeof success === 'function' ? success(data) : success, 'success');
        return true;
      } catch (cause) {
        const message = friendlyError(cause);
        toast(t(message.ar, message.en), 'error');
        return false;
      } finally {
        busy.current = false;
        setPending(false);
      }
    },
    [toast, t],
  );

  return { run, pending };
}
