import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { listQuestions, Question } from '@/api/questions';
import { FilterChips } from '@/components/FilterChips';
import { LogoutButton } from '@/components/LogoutButton';
import { QuestionBadges } from '@/components/QuestionBadges';
import { Button } from '@/components/ui/button';
import {
  FilterKind,
  addFilter,
  filtersQueryString,
  filtersToSearchParams,
  parseFilters,
  removeFilter,
} from '@/lib/filters';
import { useAuth } from '@/auth/useAuth';

/**
 * Список вопросов с фильтрацией по категориям/сложностям.
 * Фильтры хранятся в query-string (/?category=Spring&difficulty=junior):
 * клик по бейджу вопроса добавляет фильтр, крестик на чипе — снимает.
 */
export function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filters = useMemo(() => parseFilters(searchParams), [searchParams]);

  // Смена фильтров → перезагрузка списка (пустой список → «Loading…» снова).
  useEffect(() => {
    setQuestions(null);
    setError(null);
    listQuestions(filters)
      .then(setQuestions)
      .catch(() => setError('Failed to load questions.'));
  }, [filters]);

  /** Крестик на чипе: снимает фильтр, остаёмся на списке. */
  function handleRemoveFilter(kind: FilterKind, value: string) {
    setSearchParams(filtersToSearchParams(removeFilter(filters, kind, value)));
  }

  /** Клик по бейджу категории: добавляет фильтр к существующим. */
  function handleCategoryClick(name: string) {
    setSearchParams(filtersToSearchParams(addFilter(filters, 'category', name)));
  }

  /** Клик по бейджу сложности: добавляет фильтр к существующим. */
  function handleDifficultyClick(name: string) {
    setSearchParams(filtersToSearchParams(addFilter(filters, 'difficulty', name)));
  }

  /** Старт тестирования: первый вопрос отфильтрованного списка (с фильтрами в URL). */
  function handleStartTest() {
    if (questions === null || questions.length === 0) return;
    navigate(`/questions/${questions[0].id}${filtersQueryString(filters)}`);
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="mb-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">Questions</h1>
            {user && <p className="text-sm text-gray-500">Signed in as {user.email}</p>}
          </div>
          <LogoutButton />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <FilterChips filters={filters} onRemove={handleRemoveFilter} />
          <div className="ml-auto flex flex-shrink-0 items-center gap-2">
            <Button
              type="button"
              onClick={handleStartTest}
              disabled={questions === null || questions.length === 0}
            >
              Пройти тестирование
            </Button>
          </div>
        </div>
      </div>

      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}

      {questions === null && !error && (
        <p className="text-sm text-gray-500">Loading…</p>
      )}

      {questions && questions.length === 0 && (
        <p className="text-sm text-gray-500">No questions yet.</p>
      )}

      {questions && questions.length > 0 && (
        <ul className="divide-y divide-gray-200 rounded-md border border-gray-200 bg-white">
          {questions.map((q) => (
              <li key={q.id} className="space-y-1.5 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm text-gray-500">#{q.id}</p>
                  <QuestionBadges
                    question={q}
                    onCategoryClick={handleCategoryClick}
                    onDifficultyClick={handleDifficultyClick}
                  />
                </div>
                <Link to={`/questions/${q.id}`} className="text-gray-900 hover:text-blue-600 hover:underline">
                  {q.title}
                </Link>
              </li>
          ))}
        </ul>
      )}
    </div>
  );
}
