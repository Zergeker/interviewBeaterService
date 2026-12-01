/**
 * Юнит-тесты чистых функций из @/lib/filters — разбор query-string,
 * иммутабельное добавление/удаление значений и сериализация обратно
 * в повторяющиеся параметры (?category=A&category=B&difficulty=x).
 *
 * Кодирование проверяем на том, что реально выдаёт URLSearchParams:
 * это формат form-urlencoded, поэтому пробел кодируется «+» (а не %20),
 * «&» — %26, «+» — %2B. Круговое декодирование возвращает исходные значения.
 */
import { describe, it, expect } from 'vitest';
import {
  addFilter,
  filtersQueryString,
  filtersToSearchParams,
  hasFilters,
  parseFilters,
  removeFilter,
} from '@/lib/filters';
import { QuestionFilters } from '@/api/questions';

const EMPTY: QuestionFilters = { categories: [], difficulties: [] };

/** Собирает URLSearchParams из повторяющихся параметров. */
function sp(pairs: [key: string, value: string][]): URLSearchParams {
  const searchParams = new URLSearchParams();
  pairs.forEach(([k, v]) => searchParams.append(k, v));
  return searchParams;
}

describe('parseFilters', () => {
  // Пустая строка запроса — пустые фильтры.
  it('returns empty filters for empty search', () => {
    expect(parseFilters(new URLSearchParams())).toEqual(EMPTY);
    expect(parseFilters(sp([]))).toEqual(EMPTY);
  });

  // Читает оба ключа целиком: getAll, а не get.
  it('parses repeated category and difficulty params', () => {
    const filters = parseFilters(
      sp([
        ['category', 'Spring'],
        ['category', 'JVM'],
        ['difficulty', 'junior'],
        ['difficulty', 'middle'],
      ]),
    );
    expect(filters).toEqual({ categories: ['Spring', 'JVM'], difficulties: ['junior', 'middle'] });
  });

  // Повтор одного и того же значения дедуплицируется.
  it('dedupes repeated values of the same param', () => {
    const filters = parseFilters(
      sp([
        ['category', 'Spring'],
        ['category', 'Spring'],
        ['difficulty', 'junior'],
        ['difficulty', 'junior'],
      ]),
    );
    expect(filters).toEqual({ categories: ['Spring'], difficulties: ['junior'] });
  });

  // Посторонние ключи игнорируются.
  it('ignores unknown params', () => {
    const filters = parseFilters(sp([['foo', 'bar']]));
    expect(filters).toEqual(EMPTY);
  });

  // Круговое декодирование: '+' в значении обратно даёт пробел.
  it('decodes form-urlencoded values', () => {
    const filters = parseFilters(new URLSearchParams('?category=Data+%26+JPA'));
    expect(filters).toEqual({ categories: ['Data & JPA'], difficulties: [] });
  });
});

describe('addFilter', () => {
  // Добавляет категорию в пустые фильтры.
  it('adds a category to empty filters', () => {
    expect(addFilter(EMPTY, 'category', 'Spring')).toEqual({
      categories: ['Spring'],
      difficulties: [],
    });
  });

  // Добавляет сложность.
  it('adds a difficulty', () => {
    expect(addFilter(EMPTY, 'difficulty', 'junior')).toEqual({
      categories: [],
      difficulties: ['junior'],
    });
  });

  // Уже присутствующее значение — no-op (тот же объект, без дубликата).
  it('is a no-op for an already present value', () => {
    const filters: QuestionFilters = { categories: ['Spring'], difficulties: ['junior'] };
    expect(addFilter(filters, 'category', 'Spring')).toBe(filters);
    expect(addFilter(filters, 'difficulty', 'junior')).toBe(filters);
  });

  // Пустое/из пробелов значение игнорируется.
  it('ignores blank values', () => {
    expect(addFilter(EMPTY, 'category', '')).toBe(EMPTY);
    expect(addFilter(EMPTY, 'difficulty', '   ')).toBe(EMPTY);
  });

  // Иммутабельность: исходный объект не мутирует.
  it('does not mutate the original filters', () => {
    const filters: QuestionFilters = { categories: ['Spring'], difficulties: [] };
    addFilter(filters, 'difficulty', 'junior');
    expect(filters).toEqual({ categories: ['Spring'], difficulties: [] });
  });
});

describe('removeFilter', () => {
  // Удаляет категорию, сложность и порядок остальных значений не трогает.
  it('removes a category value and keeps difficulties intact', () => {
    const filters: QuestionFilters = { categories: ['Spring', 'JVM'], difficulties: ['junior'] };
    expect(removeFilter(filters, 'category', 'JVM')).toEqual({
      categories: ['Spring'],
      difficulties: ['junior'],
    });
  });

  // Удаляет сложность, категории не трогает.
  it('removes a difficulty value and keeps categories intact', () => {
    const filters: QuestionFilters = { categories: ['Spring', 'JVM'], difficulties: ['junior'] };
    expect(removeFilter(filters, 'difficulty', 'junior')).toEqual({
      categories: ['Spring', 'JVM'],
      difficulties: [],
    });
  });

  // Отсутствующее значение — фильтры не меняются (по содержимому).
  it('keeps values intact when removing an absent value', () => {
    const filters: QuestionFilters = { categories: ['Spring'], difficulties: ['junior'] };
    expect(removeFilter(filters, 'category', 'JVM')).toEqual(filters);
    expect(removeFilter(filters, 'difficulty', 'senior')).toEqual(filters);
  });

  // Иммутабельность: исходный объект не мутирует.
  it('does not mutate the original filters', () => {
    const filters: QuestionFilters = { categories: ['Spring'], difficulties: ['junior'] };
    removeFilter(filters, 'category', 'Spring');
    expect(filters).toEqual({ categories: ['Spring'], difficulties: ['junior'] });
  });
});

describe('hasFilters', () => {
  // Пустые фильтры — false.
  it('returns false for empty filters', () => {
    expect(hasFilters(EMPTY)).toBe(false);
  });

  // Хотя бы одна категория или сложность — true.
  it('returns true when at least one value is present', () => {
    expect(hasFilters({ categories: ['Spring'], difficulties: [] })).toBe(true);
    expect(hasFilters({ categories: [], difficulties: ['junior'] })).toBe(true);
  });
});

describe('filtersToSearchParams', () => {
  // Пустые фильтры — пустые параметры (запрос без query).
  it('produces empty params for empty filters', () => {
    const searchParams = filtersToSearchParams(EMPTY);
    expect(searchParams.toString()).toBe('');
    expect(searchParams.getAll('category')).toEqual([]);
    expect(searchParams.getAll('difficulty')).toEqual([]);
  });

  // Повторяющиеся ключи: по одному на каждое значение.
  it('repeats the same key for each value', () => {
    const searchParams = filtersToSearchParams({
      categories: ['Spring', 'JVM'],
      difficulties: ['junior', 'middle'],
    });
    expect(searchParams.getAll('category')).toEqual(['Spring', 'JVM']);
    expect(searchParams.getAll('difficulty')).toEqual(['junior', 'middle']);
  });

  // В выдаче только ключи category/difficulty.
  it('emits only category and difficulty keys', () => {
    const searchParams = filtersToSearchParams({
      categories: ['Spring', 'JVM'],
      difficulties: ['junior'],
    });
    expect(Array.from(new Set(searchParams.keys())).sort()).toEqual(['category', 'difficulty']);
  });
});

describe('filtersQueryString', () => {
  // Пустые фильтры — пустая строка (адрес без «?»).
  it('returns empty string for empty filters', () => {
    expect(filtersQueryString(EMPTY)).toBe('');
  });

  // Непустые фильтры — «?» + повторяющиеся параметры.
  it('returns a query string with repeated params', () => {
    expect(
      filtersQueryString({ categories: ['Spring', 'JVM'], difficulties: ['junior'] }),
    ).toBe('?category=Spring&category=JVM&difficulty=junior');
  });

  // Кодирование спецсимволов — как реально сериализует URLSearchParams:
  // пробел → «+», «&» → %26.
  it('encodes special characters the URLSearchParams way', () => {
    expect(filtersQueryString({ categories: ['Data & JPA'], difficulties: [] })).toBe(
      '?category=Data+%26+JPA',
    );
  });

  // «+» в значении сложности кодируется как %2B.
  it('encodes plus in a value as %2B', () => {
    expect(filtersQueryString({ categories: [], difficulties: ['middle+'] })).toBe(
      '?difficulty=middle%2B',
    );
  });

  // Круговое сериализация → разбор даёт исходные фильтры.
  it('round-trips through parseFilters', () => {
    const filters: QuestionFilters = { categories: ['Spring', 'Data & JPA'], difficulties: ['middle+'] };
    const query = filtersQueryString(filters);
    expect(parseFilters(new URLSearchParams(query))).toEqual(filters);
  });
});
