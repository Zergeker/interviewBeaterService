import { QuestionFilters } from '@/api/questions';
import { FilterKind } from '@/lib/filters';
import { BADGE_BASE, CATEGORY_BADGE_CLASS, difficultyBadgeClass } from './QuestionBadges';
import { cn } from '@/lib/utils';

interface Props {
  filters: QuestionFilters;
  /** Вызывается с разновидностью и значением фильтра при клике на крестик. */
  onRemove: (kind: FilterKind, value: string) => void;
}

/**
 * Чипы активных фильтров: по одному на каждую выбранную категорию/сложность.
 * Чип оформлен точно как соответствующий бейдж (категория — серая,
 * сложность — цветная по грейду), внутри — значение и крестик,
 * который снимает фильтр (onRemove).
 *
 * Компонент возвращает просто фрагмент чипов — раскладкой ряда управляет
 * родитель (flex/gap). Нет активных фильтров — не рендерит ничего (null).
 */
export function FilterChips({ filters, onRemove }: Props) {
  const chips: { kind: FilterKind; value: string }[] = [
    ...filters.categories.map((value) => ({ kind: 'category' as const, value })),
    ...filters.difficulties.map((value) => ({ kind: 'difficulty' as const, value })),
  ];

  if (chips.length === 0) return null;

  return (
    <>
      {chips.map(({ kind, value }) => (
        <span
          key={`${kind}:${value}`}
          className={cn(
            BADGE_BASE,
            'gap-1',
            kind === 'category' ? CATEGORY_BADGE_CLASS : difficultyBadgeClass(value),
          )}
        >
          {value}
          <button
            type="button"
            aria-label={
              kind === 'category'
                ? `Убрать фильтр по категории «${value}»`
                : `Убрать фильтр по сложности «${value}»`
            }
            className="flex h-3.5 w-3.5 items-center justify-center rounded-full text-[10px] leading-none opacity-60 hover:bg-black/10 hover:opacity-100"
            onClick={() => onRemove(kind, value)}
          >
            ×
          </button>
        </span>
      ))}
    </>
  );
}
