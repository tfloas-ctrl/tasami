import type { ReactNode } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { Button } from '@/components/ui/Button';

type ListEditorProps<T> = {
  items: T[];
  onChange: (items: T[]) => void;
  create: () => T;
  render: (item: T, update: (patch: Partial<T>) => void, index: number) => ReactNode;
  addLabel: string;
  summary?: (item: T) => string;
  max?: number;
};

export function ListEditor<T>({ items, onChange, create, render, addLabel, summary, max = 50 }: ListEditorProps<T>) {
  const { t } = useLang();
  const move = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };
  const update = (index: number, patch: Partial<T>) => onChange(items.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  const remove = (index: number) => onChange(items.filter((_, i) => i !== index));

  return (
    <div className="space-y-3">
      {items.map((item, index) => (
        <div key={index} className="rounded-2xl border hairline bg-white/[0.015] p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-2 text-xs text-silver-400">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-900/70 font-display text-[11px] text-indigo-200">{index + 1}</span>
              <span className="truncate">{summary?.(item)}</span>
            </span>
            <div className="flex shrink-0 gap-1">
              <button type="button" onClick={() => move(index, -1)} disabled={index === 0} className="rounded-full p-1.5 text-silver-400 hover:bg-white/5 hover:text-snow disabled:opacity-30" aria-label={t('للأعلى', 'Move up')}>
                <ArrowUp className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => move(index, 1)} disabled={index === items.length - 1} className="rounded-full p-1.5 text-silver-400 hover:bg-white/5 hover:text-snow disabled:opacity-30" aria-label={t('للأسفل', 'Move down')}>
                <ArrowDown className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => remove(index)} className="rounded-full p-1.5 text-silver-400 hover:bg-danger-900/40 hover:text-danger-300" aria-label={t('حذف', 'Remove')}>
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="space-y-4">{render(item, (patch) => update(index, patch), index)}</div>
        </div>
      ))}
      {items.length < max && (
        <Button type="button" variant="secondary" size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => onChange([...items, create()])}>
          {addLabel}
        </Button>
      )}
    </div>
  );
}
