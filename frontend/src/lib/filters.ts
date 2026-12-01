import { QuestionFilters } from '@/api/questions';

/**
 * Чистые функции для работы с фильтрами вопросов (категории/сложности)
 * и их представлением в query-string адреса:
 * /?category=Spring&category=JVM&difficulty=junior.
 * Фильтры живут в URL, поэтому все операции иммутабельны и не зависят от React.
 */

/** Разновидность фильтра: категория или сложность. */
export type FilterKind = 'category' | 'difficulty';

/** Поле QuestionFilters, соответствующее разновидности фильтра. */
function fieldOf(kind: FilterKind): 'categories' | 'difficulties' {
  return kind === 'category' ? 'categories' : 'difficulties';
}

/** Убирает дубликаты из массива строк, сохраняя порядок значений. */
function dedupe(values: string[]): string[] {
  return Array.from(new Set(values));
}

/**
 * Разбирает фильтры из query-параметров адреса: getAll по обоим ключам,
 * повторяющиеся значения одного ключа дедуплицируются.
 */
export function parseFilters(searchParams: URLSearchParams): QuestionFilters {
  return {
    categories: dedupe(searchParams.getAll('category')),
    difficulties: dedupe(searchParams.getAll('difficulty')),
  };
}

/**
 * Иммутабельно добавляет значение к фильтру заданной разновидности:
 * уже присутствующее значение (дедупликация) и пустое — игнорируются.
 */
export function addFilter(
  filters: QuestionFilters,
  kind: FilterKind,
  value: string,
): QuestionFilters {
  if (!value.trim() || filters[fieldOf(kind)].includes(value)) {
    return filters;
  }
  return { ...filters, [fieldOf(kind)]: [...filters[fieldOf(kind)], value] };
}

/** Иммутабельно удаляет значение из фильтра заданной разновидности. */
export function removeFilter(
  filters: QuestionFilters,
  kind: FilterKind,
  value: string,
): QuestionFilters {
  return { ...filters, [fieldOf(kind)]: filters[fieldOf(kind)].filter((v) => v !== value) };
}

/** true, если выбран хотя бы один фильтр (категория или сложность). */
export function hasFilters(filters: QuestionFilters): boolean {
  return filters.categories.length > 0 || filters.difficulties.length > 0;
}

/**
 * Сериализует фильтры в URLSearchParams — только ключи category/difficulty,
 * по одному ключу на каждое значение (повторяющиеся параметры).
 */
export function filtersToSearchParams(filters: QuestionFilters): URLSearchParams {
  const searchParams = new URLSearchParams();
  filters.categories.forEach((name) => searchParams.append('category', name));
  filters.difficulties.forEach((name) => searchParams.append('difficulty', name));
  return searchParams;
}

/**
 * Строка query для адреса: '' при пустых фильтрах, иначе
 * '?category=A&category=B&difficulty=x' (кодирование — силами URLSearchParams).
 */
export function filtersQueryString(filters: QuestionFilters): string {
  const query = filtersToSearchParams(filters).toString();
  return query ? `?${query}` : '';
}
