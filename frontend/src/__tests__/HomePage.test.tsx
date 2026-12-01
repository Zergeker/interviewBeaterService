/**
 * Тесты HomePage — страница списка вопросов.
 *
 * Инфраструктура:
 *  - `@/api/questions` замокан целиком: сетевых вызовов нет, список вопросов
 *    задаётся через mockedListQuestions.mockResolvedValue(...);
 *  - `useAuth` возвращает захардкоженного пользователя alice@example.com;
 *  - из `@/api/client` замокан только logoutAndRedirect (остальное — реальное).
 *
 * Фикстуры вопросов обязаны содержать category и difficulty: HomePage рендерит
 * бейджи через QuestionBadges, без этих полей компонент упадёт.
 *
 * Фильтрация: фильтры живут в query-string (/?category=Spring&difficulty=junior).
 * Клик по бейджу вопроса добавляет фильтр (к существующим), крестик на чипе —
 * снимает; «Пройти тестирование» ведёт на первый вопрос отфильтрованного
 * списка с фильтрами в адресе (проверяется заглушкой роута /questions/:id).
 *
 * beforeEach — resetAllMocks (а не clearAllMocks): тесты фильтров насаживают
 * mockResolvedValue/-Once, которые clearAllMocks не снимает, — иначе они
 * утекают в следующий тест.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { HomePage } from '@/pages/HomePage';

vi.mock('@/api/questions', () => ({
  listQuestions: vi.fn(),
}));
import { listQuestions } from '@/api/questions';
const mockedListQuestions = vi.mocked(listQuestions);

vi.mock('@/api/client', async () => {
  const actual = await vi.importActual<typeof import('@/api/client')>('@/api/client');
  return {
    ...actual,
    logoutAndRedirect: vi.fn(),
  };
});

vi.mock('@/auth/useAuth', () => ({
  useAuth: () => ({ user: { email: 'alice@example.com', role: 'USER' }, setSession: vi.fn() }),
}));

const QUESTIONS = [
  {
    id: 1,
    title: 'What is React?',
    category: { id: 1, name: 'Core Java' },
    difficulty: { id: 2, name: 'middle', level: 2 },
  },
  {
    id: 2,
    title: 'What is TypeScript?',
    category: { id: 2, name: 'Spring' },
    difficulty: { id: 4, name: 'senior', level: 4 },
  },
];

/** Заглушка роута /questions/:id — печатает адрес (pathname + search). */
function QuestionRouteStub() {
  const location = useLocation();
  return <div>{`STUB:${location.pathname}${location.search}`}</div>;
}

/** Монтирует HomePage на заданном входном адресе; /questions/:id — заглушка. */
function renderHome(initialEntry = '/') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/questions/:id" element={<QuestionRouteStub />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('HomePage', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  // Рендер email вошедшего пользователя и загрузка списка вопросов.
  it('renders signed in email and loads questions', async () => {
    mockedListQuestions.mockResolvedValueOnce(QUESTIONS);
    render(<MemoryRouter><HomePage /></MemoryRouter>);
    expect(screen.getByText(/alice@example.com/i)).toBeInTheDocument();
    expect(await screen.findByText('What is React?')).toBeInTheDocument();
    expect(screen.getByText('What is TypeScript?')).toBeInTheDocument();
  });

  // Коммит 1aff8d7: рядом с каждым вопросом рендерятся бейджи категории
  // и сложности — проверяем обе пары (Core Java/middle, Spring/senior).
  it('renders category and difficulty widgets for each question', async () => {
    mockedListQuestions.mockResolvedValueOnce(QUESTIONS);
    render(<MemoryRouter><HomePage /></MemoryRouter>);

    expect(await screen.findByText('What is React?')).toBeInTheDocument();
    expect(screen.getByText('Core Java')).toBeInTheDocument();
    expect(screen.getByText('middle')).toBeInTheDocument();
    expect(screen.getByText('Spring')).toBeInTheDocument();
    expect(screen.getByText('senior')).toBeInTheDocument();
  });

  // Каждый вопрос — ссылка на свою страницу ответа /questions/:id.
  it('links each question to its answer page', async () => {
    mockedListQuestions.mockResolvedValueOnce(QUESTIONS);
    render(<MemoryRouter><HomePage /></MemoryRouter>);
    expect(await screen.findByText('What is React?')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /what is react\?/i })).toHaveAttribute(
      'href',
      '/questions/1',
    );
    expect(screen.getByRole('link', { name: /what is typescript\?/i })).toHaveAttribute(
      'href',
      '/questions/2',
    );
  });

  // Ошибка загрузки списка показывается как alert.
  it('shows error message when listQuestions fails', async () => {
    mockedListQuestions.mockRejectedValueOnce(new Error('boom'));
    render(<MemoryRouter><HomePage /></MemoryRouter>);
    expect(await screen.findByRole('alert')).toHaveTextContent(/failed to load/i);
  });

  // Пустой список — заглушка «no questions yet».
  it('shows empty state when questions list is empty', async () => {
    mockedListQuestions.mockResolvedValueOnce([]);
    render(<MemoryRouter><HomePage /></MemoryRouter>);
    expect(await screen.findByText(/no questions yet/i)).toBeInTheDocument();
  });

  // Кнопка Log out вызывает logoutAndRedirect из api/client.
  it('logout button calls logoutAndRedirect', async () => {
    const { logoutAndRedirect } = await import('@/api/client');
    mockedListQuestions.mockResolvedValueOnce([]);
    const user = userEvent.setup();
    render(<MemoryRouter><HomePage /></MemoryRouter>);
    await screen.findByText(/no questions yet/i);
    await user.click(screen.getByRole('button', { name: /log out/i }));
    await waitFor(() => {
      expect(vi.mocked(logoutAndRedirect)).toHaveBeenCalledTimes(1);
    });
  });

  // ---- Фильтрация по категориям/сложностям ----

  // Фильтры из входного адреса парсятся и передаются в listQuestions,
  // активные фильтры видны как чипы с крестиками.
  it('passes URL filters to listQuestions and renders chips', async () => {
    mockedListQuestions.mockResolvedValue(QUESTIONS);
    renderHome('/?category=Spring&difficulty=junior');

    expect(await screen.findByText('What is React?')).toBeInTheDocument();
    expect(mockedListQuestions).toHaveBeenCalledWith({ categories: ['Spring'], difficulties: ['junior'] });
    expect(screen.getByRole('button', { name: 'Убрать фильтр по категории «Spring»' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Убрать фильтр по сложности «junior»' })).toBeInTheDocument();
  });

  // Клик по бейджу категории добавляет фильтр и перечитывает список,
  // появляется чип с крестиком.
  it('adds the category filter when its badge pill is clicked', async () => {
    mockedListQuestions.mockResolvedValue(QUESTIONS);
    const user = userEvent.setup();
    renderHome();

    expect(await screen.findByText('What is React?')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Spring' }));

    await waitFor(() => {
      expect(mockedListQuestions).toHaveBeenLastCalledWith({ categories: ['Spring'], difficulties: [] });
    });
    expect(screen.getByRole('button', { name: 'Убрать фильтр по категории «Spring»' })).toBeInTheDocument();
  });

  // Клик по бейджу сложности добавляет фильтр К уже выбранной категории
  // (накопление, а не замена).
  it('adds the difficulty filter on top of an existing category filter', async () => {
    mockedListQuestions.mockResolvedValue(QUESTIONS);
    const user = userEvent.setup();
    renderHome('/?category=Spring');

    expect(await screen.findByText('What is React?')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'senior' }));

    await waitFor(() => {
      expect(mockedListQuestions).toHaveBeenLastCalledWith({ categories: ['Spring'], difficulties: ['senior'] });
    });
    expect(screen.getByRole('button', { name: 'Убрать фильтр по категории «Spring»' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Убрать фильтр по сложности «senior»' })).toBeInTheDocument();
  });

  // Крестик на чипе снимает фильтр: запрос перечитывается уже без него.
  it('removes the filter when the chip × is clicked', async () => {
    mockedListQuestions.mockResolvedValue(QUESTIONS);
    const user = userEvent.setup();
    renderHome('/?category=Spring&difficulty=junior');

    expect(await screen.findByText('What is React?')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Убрать фильтр по категории «Spring»' }));

    await waitFor(() => {
      expect(mockedListQuestions).toHaveBeenLastCalledWith({ categories: [], difficulties: ['junior'] });
    });
    expect(screen.queryByRole('button', { name: 'Убрать фильтр по категории «Spring»' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Убрать фильтр по сложности «junior»' })).toBeInTheDocument();
  });

  // «Пройти тестирование» задизейблена во время загрузки и при пустом списке.
  it('disables start test button while loading and when list is empty', async () => {
    mockedListQuestions.mockResolvedValueOnce([]);
    renderHome();

    const start = screen.getByRole('button', { name: 'Пройти тестирование' });
    expect(start).toBeDisabled();
    await screen.findByText(/no questions yet/i);
    expect(start).toBeDisabled();
  });

  // «Пройти тестирование» открывает первый вопрос отфильтрованного списка,
  // фильтры едут в query-string (проверяет заглушка роута).
  it('navigates to the first question of the filtered list with filters in the URL', async () => {
    mockedListQuestions.mockResolvedValue(QUESTIONS);
    const user = userEvent.setup();
    renderHome('/?category=Spring');

    const start = screen.getByRole('button', { name: 'Пройти тестирование' });
    expect(start).toBeDisabled();
    expect(await screen.findByText('What is React?')).toBeInTheDocument();
    expect(start).toBeEnabled();

    await user.click(start);
    expect(await screen.findByText('STUB:/questions/1?category=Spring')).toBeInTheDocument();
  });

  // Кнопки шапки: Log out — в строке заголовка (где был изначально),
  // «Пройти тестирование» — строкой ниже, в ряду чипов фильтров; logout работает.
  it('keeps Log out in the header row and places start test button below it', async () => {
    const { logoutAndRedirect } = await import('@/api/client');
    mockedListQuestions.mockResolvedValue(QUESTIONS);
    const user = userEvent.setup();
    renderHome();

    await screen.findByText('What is React?');
    const start = screen.getByRole('button', { name: 'Пройти тестирование' });
    const logout = screen.getByRole('button', { name: /log out/i });

    // Log out — в строке заголовка рядом с h1 «Questions».
    const headerRow = logout.closest('div.flex.items-center.justify-between');
    expect(headerRow).not.toBeNull();
    expect(headerRow).toContainElement(screen.getByRole('heading', { name: 'Questions' }));
    // «Пройти тестирование» — ниже, в отдельном ряду (с чипами), не в шапке.
    expect(headerRow).not.toContainElement(start);
    const filterRow = start.closest('div.flex.flex-wrap');
    expect(filterRow).not.toBeNull();
    expect(filterRow).not.toContainElement(logout);
    // В DOM-порядке Log out идёт раньше кнопки тестирования.
    expect(
      logout.compareDocumentPosition(start) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    await user.click(logout);
    await waitFor(() => {
      expect(vi.mocked(logoutAndRedirect)).toHaveBeenCalledTimes(1);
    });
  });
});
