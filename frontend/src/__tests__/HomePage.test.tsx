/**
 * Тесты HomePage — страница списка вопросов с постраничной загрузкой.
 *
 * Инфраструктура:
 *  - `@/api/questions` замокан целиком: сетевых вызовов нет, страницы вопросов
 *    задаются через mockedListQuestions.mockResolvedValueOnce(...) объектом
 *    QuestionPage ({ content, page, size, totalElements });
 *  - `useAuth` возвращает захардкоженного пользователя alice@example.com;
 *  - из `@/api/client` замокан только logoutAndRedirect (остальное — реальное).
 *
 * Фикстуры вопросов обязаны содержать category и difficulty: HomePage рендерит
 * бейджи через QuestionBadges, без этих полей компонент упадёт.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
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

const QUESTION_1 = {
  id: 1,
  title: 'What is React?',
  category: { id: 1, name: 'Core Java' },
  difficulty: { id: 2, name: 'middle', level: 2 },
};
const QUESTION_2 = {
  id: 2,
  title: 'What is TypeScript?',
  category: { id: 2, name: 'Spring' },
  difficulty: { id: 4, name: 'senior', level: 4 },
};
const QUESTION_3 = {
  id: 3,
  title: 'What is JVM?',
  category: { id: 1, name: 'Core Java' },
  difficulty: { id: 1, name: 'junior', level: 1 },
};
const QUESTION_4 = {
  id: 4,
  title: 'What is AOP?',
  category: { id: 2, name: 'Spring' },
  difficulty: { id: 3, name: 'middle+', level: 3 },
};

describe('HomePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // Рендер email вошедшего пользователя и загрузка первой страницы вопросов.
  it('renders signed in email and loads questions', async () => {
    mockedListQuestions.mockResolvedValueOnce({
      content: [QUESTION_1, QUESTION_2],
      page: 0,
      size: 20,
      totalElements: 2,
    });
    render(<MemoryRouter><HomePage /></MemoryRouter>);
    expect(screen.getByText(/alice@example.com/i)).toBeInTheDocument();
    expect(await screen.findByText('What is React?')).toBeInTheDocument();
    expect(screen.getByText('What is TypeScript?')).toBeInTheDocument();
  });

  // Коммит 1aff8d7: рядом с каждым вопросом рендерятся бейджи категории
  // и сложности — проверяем обе пары (Core Java/middle, Spring/senior).
  it('renders category and difficulty widgets for each question', async () => {
    mockedListQuestions.mockResolvedValueOnce({
      content: [QUESTION_1, QUESTION_2],
      page: 0,
      size: 20,
      totalElements: 2,
    });
    render(<MemoryRouter><HomePage /></MemoryRouter>);

    expect(await screen.findByText('What is React?')).toBeInTheDocument();
    expect(screen.getByText('Core Java')).toBeInTheDocument();
    expect(screen.getByText('middle')).toBeInTheDocument();
    expect(screen.getByText('Spring')).toBeInTheDocument();
    expect(screen.getByText('senior')).toBeInTheDocument();
  });

  // Каждый вопрос — ссылка на свою страницу ответа /questions/:id.
  it('links each question to its answer page', async () => {
    mockedListQuestions.mockResolvedValueOnce({
      content: [QUESTION_1, QUESTION_2],
      page: 0,
      size: 20,
      totalElements: 2,
    });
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
    mockedListQuestions.mockResolvedValueOnce({
      content: [],
      page: 0,
      size: 20,
      totalElements: 0,
    });
    render(<MemoryRouter><HomePage /></MemoryRouter>);
    expect(await screen.findByText(/no questions yet/i)).toBeInTheDocument();
  });

  // Кнопка Log out вызывает logoutAndRedirect из api/client.
  it('logout button calls logoutAndRedirect', async () => {
    const { logoutAndRedirect } = await import('@/api/client');
    mockedListQuestions.mockResolvedValueOnce({
      content: [],
      page: 0,
      size: 20,
      totalElements: 0,
    });
    const user = userEvent.setup();
    render(<MemoryRouter><HomePage /></MemoryRouter>);
    await screen.findByText(/no questions yet/i);
    await user.click(screen.getByRole('button', { name: /log out/i }));
    await waitFor(() => {
      expect(vi.mocked(logoutAndRedirect)).toHaveBeenCalledTimes(1);
    });
  });

  // «Показать еще» видна, пока загружено меньше totalElements, и по клику
  // догружает следующую страницу: вторая половина списка появляется,
  // кнопка исчезает (4 из 4 загружено).
  it('shows "Показать еще" when there are more questions and loads next page on click', async () => {
    mockedListQuestions
      .mockResolvedValueOnce({
        content: [QUESTION_1, QUESTION_2],
        page: 0,
        size: 2,
        totalElements: 4,
      })
      .mockResolvedValueOnce({
        content: [QUESTION_3, QUESTION_4],
        page: 1,
        size: 2,
        totalElements: 4,
      });
    const user = userEvent.setup();
    render(<MemoryRouter><HomePage /></MemoryRouter>);

    expect(await screen.findByText('What is React?')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /показать еще/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /показать еще/i }));

    expect(await screen.findByText('What is JVM?')).toBeInTheDocument();
    expect(screen.getByText('What is AOP?')).toBeInTheDocument();
    expect(mockedListQuestions).toHaveBeenLastCalledWith(1);
    expect(screen.queryByRole('button', { name: /показать еще/i })).not.toBeInTheDocument();
  });

  // «Показать еще» не отображается, когда первая страница вернула весь
  // список: content короче size и totalElements совпадает с числом записей.
  it('does not show "Показать еще" when the first page contains the whole list', async () => {
    mockedListQuestions.mockResolvedValueOnce({
      content: [QUESTION_1, QUESTION_2],
      page: 0,
      size: 20,
      totalElements: 2,
    });
    render(<MemoryRouter><HomePage /></MemoryRouter>);

    expect(await screen.findByText('What is React?')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /показать еще/i })).not.toBeInTheDocument();
  });

  // Ошибка подгрузки следующей страницы: уже загруженный список не теряется,
  // появляется alert, кнопка снова доступна для повторной попытки.
  it('keeps loaded questions and shows alert when loading next page fails', async () => {
    mockedListQuestions
      .mockResolvedValueOnce({
        content: [QUESTION_1, QUESTION_2],
        page: 0,
        size: 2,
        totalElements: 4,
      })
      .mockRejectedValueOnce(new Error('boom'));
    const user = userEvent.setup();
    render(<MemoryRouter><HomePage /></MemoryRouter>);

    expect(await screen.findByText('What is React?')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /показать еще/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/failed to load more/i);
    expect(screen.getByText('What is React?')).toBeInTheDocument();
    expect(screen.getByText('What is TypeScript?')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /показать еще/i })).toBeEnabled();
  });
});
