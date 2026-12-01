import { Question } from '@/api/questions';
import { cn } from '@/lib/utils';

/** Базовые классы пилюли бейджа (скругление, рамка, типографика). */
export const BADGE_BASE =
  'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium';

/** Классы бейджа категории — нейтральный серый. */
export const CATEGORY_BADGE_CLASS = 'border-gray-200 bg-gray-100 text-gray-700';

const DIFFICULTY_BADGES: Record<string, string> = {
  junior: 'border-green-200 bg-green-100 text-green-700',
  middle: 'border-blue-200 bg-blue-100 text-blue-700',
  'middle+': 'border-amber-200 bg-amber-100 text-amber-700',
  senior: 'border-red-200 bg-red-100 text-red-700',
};

const DIFFICULTY_FALLBACK = 'border-gray-200 bg-gray-100 text-gray-700';

/** Классы бейджа сложности по её названию; неизвестная сложность — серая. */
export function difficultyBadgeClass(name: string): string {
  return DIFFICULTY_BADGES[name] ?? DIFFICULTY_FALLBACK;
}

/** Дополнительные классы, превращающие бейдж в кликабельную кнопку. */
const CLICKABLE = 'cursor-pointer hover:opacity-80';

interface Props {
  question: Question;
  /** Клик по бейджу категории: фильтрует список по этой категории. */
  onCategoryClick?: (name: string) => void;
  /** Клик по бейджу сложности: фильтрует список по этой сложности. */
  onDifficultyClick?: (name: string) => void;
}

/**
 * Закруглённые виджеты с категорией и сложностью вопроса.
 * Сложность подсвечивается по грейду: junior — зелёный, middle — синий,
 * middle+ — янтарный, senior — красный.
 *
 * Если передан onCategoryClick/onDifficultyClick, соответствующая пилюля
 * рендерится кнопкой (курсор-указатель, лёгкий hover); без колбэка —
 * обычным span, как раньше.
 */
export function QuestionBadges({ question, onCategoryClick, onDifficultyClick }: Props) {
  const categoryPill = cn(BADGE_BASE, CATEGORY_BADGE_CLASS);
  const difficultyPill = cn(BADGE_BASE, difficultyBadgeClass(question.difficulty.name));

  return (
    <div className="flex flex-wrap items-center gap-2">
      {onCategoryClick ? (
        <button
          type="button"
          className={cn(categoryPill, CLICKABLE)}
          onClick={() => onCategoryClick(question.category.name)}
        >
          {question.category.name}
        </button>
      ) : (
        <span className={categoryPill}>{question.category.name}</span>
      )}
      {onDifficultyClick ? (
        <button
          type="button"
          className={cn(difficultyPill, CLICKABLE)}
          onClick={() => onDifficultyClick(question.difficulty.name)}
        >
          {question.difficulty.name}
        </button>
      ) : (
        <span className={difficultyPill}>{question.difficulty.name}</span>
      )}
    </div>
  );
}
