/**
 * Тесты QuestionPage — страница ответа на вопрос (роут /questions/:id).
 *
 * Инфраструктура:
 *  - `@/api/questions` замокан целиком (getQuestion / listAnswerOptions /
 *    listQuestions / submitAnswer), сетевых вызовов нет;
 *  - renderPage() монтирует страницу внутри MemoryRouter на /questions/1
 *    (или на переданном адресе с фильтрами), маршрут «/» заглушен HomeStub —
 *    по нему проверяется возврат к списку И адрес возврата (LOCATION:...);
 *  - mockLoad() задаёт удачную загрузку: QUESTION_1 + два варианта ответа.
 *
 * QUESTION_1/QUESTION_2 содержат category и difficulty: страница рендерит
 * бейджи через QuestionBadges, без этих полей компонент упадёт.
 *
 * Фильтры из query-string (/questions/1?category=Spring&difficulty=middle)
 * передаются в listQuestions и переносятся в переходах
 * «Next question»/«Finish»/назад и при кликах по бейджам.
 *
 * beforeEach — resetAllMocks (а не clearAllMocks): тесты насаживают
 * mockResolvedValueOnce (в т.ч. «лишний» ответ listQuestions для перехода
 * к следующему вопросу, который реализация может не потребить) — их надо
 * снимать между тестами, иначе они утекают в следующий тест.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { QuestionPage } from '@/pages/QuestionPage';

vi.mock('@/api/questions', () => ({
  getQuestion: vi.fn(),
  listAnswerOptions: vi.fn(),
  listQuestions: vi.fn(),
  submitAnswer: vi.fn(),
}));
import { getQuestion, listAnswerOptions, listQuestions, submitAnswer } from '@/api/questions';

const mockedGetQuestion = vi.mocked(getQuestion);
const mockedListAnswerOptions = vi.mocked(listAnswerOptions);
const mockedListQuestions = vi.mocked(listQuestions);
const mockedSubmitAnswer = vi.mocked(submitAnswer);

const QUESTION_1 = {
  id: 1,
  title: 'What is DI?',
  category: { id: 2, name: 'Spring' },
  difficulty: { id: 3, name: 'middle+', level: 3 },
};
const QUESTION_2 = {
  id: 2,
  title: 'What is AOP?',
  category: { id: 2, name: 'Spring' },
  difficulty: { id: 2, name: 'middle', level: 2 },
};
const OPTIONS = [
  { id: 10, text: 'Dependency Injection' },
  { id: 11, text: 'Direct Injection' },
];

/** Заглушка роута «/»: печатает HOME и адрес (pathname + search) возврата. */
function HomeStub() {
  const location = useLocation();
  return (
    <>
      <div>HOME</div>
      <div>{`LOCATION:${location.pathname}${location.search}`}</div>
    </>
  );
}

/** Монтирует страницу на /questions/1 или на переданном адресе с фильтрами. */
function renderPage(initialEntry = '/questions/1') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/questions/:id" element={<QuestionPage />} />
        <Route path="/" element={<HomeStub />} />
      </Routes>
    </MemoryRouter>,
  );
}

function mockLoad() {
  mockedGetQuestion.mockResolvedValueOnce(QUESTION_1);
  mockedListAnswerOptions.mockResolvedValueOnce(OPTIONS);
  mockedListQuestions.mockResolvedValueOnce([QUESTION_1, QUESTION_2]);
}

describe('QuestionPage', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  // Заголовок и варианты ответа; submit задизейблен, пока не выбран вариант.
  it('renders question title, options and disabled submit until an option is chosen', async () => {
    mockLoad();
    renderPage();

    expect(await screen.findByText('What is DI?')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Dependency Injection' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Direct Injection' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /submit/i })).toBeDisabled();
  });

  // Коммит 1aff8d7: рядом с заголовком рендерятся бейджи категории (Spring)
  // и сложности (middle+).
  it('renders category and difficulty widgets for the question', async () => {
    mockLoad();
    renderPage();

    expect(await screen.findByText('What is DI?')).toBeInTheDocument();
    expect(screen.getByText('Spring')).toBeInTheDocument();
    expect(screen.getByText('middle+')).toBeInTheDocument();
  });

  // Верный ответ: выбранный вариант зеленеет, показывается описание,
  // появляются кнопки Next question / Finish (submit исчезает).
  it('highlights the chosen answer green and shows description when correct', async () => {
    mockLoad();
    mockedSubmitAnswer.mockResolvedValueOnce({
      correct: true,
      selectedAnswerId: 10,
      correctAnswerId: 10,
      description: 'DI is a pattern',
    });
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Dependency Injection' }));
    await user.click(screen.getByRole('button', { name: /submit/i }));

    const chosen = await screen.findByRole('button', { name: 'Dependency Injection' });
    expect(chosen).toHaveClass('bg-green-50');
    expect(chosen).toHaveClass('border-green-500');
    expect(screen.getByText('DI is a pattern')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /submit/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /next question/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /finish/i })).toBeInTheDocument();
  });

  // Неверный ответ: выбранный вариант краснеет, верный зеленеет, описание видно.
  it('highlights the wrong answer red and the correct one green when incorrect', async () => {
    mockLoad();
    mockedSubmitAnswer.mockResolvedValueOnce({
      correct: false,
      selectedAnswerId: 11,
      correctAnswerId: 10,
      description: 'DI is a pattern',
    });
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Direct Injection' }));
    await user.click(screen.getByRole('button', { name: /submit/i }));

    const chosen = await screen.findByRole('button', { name: 'Direct Injection' });
    expect(chosen).toHaveClass('bg-red-50');
    expect(chosen).toHaveClass('border-red-500');
    const correct = await screen.findByRole('button', { name: 'Dependency Injection' });
    expect(correct).toHaveClass('bg-green-50');
    expect(correct).toHaveClass('border-green-500');
    expect(screen.getByText('DI is a pattern')).toBeInTheDocument();
  });

  // «Next question» грузит следующий вопрос из списка (getQuestion(2)).
  it('navigates to the next question on "Next question"', async () => {
    mockLoad();
    mockedGetQuestion.mockResolvedValueOnce(QUESTION_2);
    mockedListAnswerOptions.mockResolvedValueOnce([]);
    mockedListQuestions.mockResolvedValueOnce([QUESTION_1, QUESTION_2]);
    mockedSubmitAnswer.mockResolvedValueOnce({
      correct: true,
      selectedAnswerId: 10,
      correctAnswerId: 10,
      description: 'ok',
    });
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Dependency Injection' }));
    await user.click(screen.getByRole('button', { name: /submit/i }));
    await user.click(await screen.findByRole('button', { name: /next question/i }));

    await waitFor(() => {
      expect(mockedGetQuestion).toHaveBeenCalledWith(2);
    });
    expect(await screen.findByText('What is AOP?')).toBeInTheDocument();
  });

  // «Next question» на последнем вопросе возвращает к списку (маршрут HOME).
  it('returns to the questions list when "Next question" pressed on the last question', async () => {
    mockedGetQuestion.mockResolvedValueOnce(QUESTION_1);
    mockedListAnswerOptions.mockResolvedValueOnce(OPTIONS);
    mockedListQuestions.mockResolvedValueOnce([QUESTION_1]);
    mockedSubmitAnswer.mockResolvedValueOnce({
      correct: true,
      selectedAnswerId: 10,
      correctAnswerId: 10,
      description: 'ok',
    });
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Dependency Injection' }));
    await user.click(screen.getByRole('button', { name: /submit/i }));
    await user.click(await screen.findByRole('button', { name: /next question/i }));

    expect(await screen.findByText('HOME')).toBeInTheDocument();
  });

  // «Finish» возвращает к списку вопросов.
  it('returns to the questions list when "Finish" pressed', async () => {
    mockLoad();
    mockedSubmitAnswer.mockResolvedValueOnce({
      correct: true,
      selectedAnswerId: 10,
      correctAnswerId: 10,
      description: 'ok',
    });
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Dependency Injection' }));
    await user.click(screen.getByRole('button', { name: /submit/i }));
    await user.click(await screen.findByRole('button', { name: /finish/i }));

    expect(await screen.findByText('HOME')).toBeInTheDocument();
  });

  // Ошибка загрузки показывается как alert.
  it('shows error message when loading fails', async () => {
    mockedGetQuestion.mockRejectedValueOnce(new Error('boom'));
    mockedListAnswerOptions.mockRejectedValueOnce(new Error('boom'));
    mockedListQuestions.mockRejectedValueOnce(new Error('boom'));
    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent(/failed to load/i);
  });

  // ---- Фильтрация ----

  // Фильтры из query-string страницы вопроса передаются в listQuestions;
  // самих чипов на странице вопроса нет — фильтр виден только кликабельными
  // бейджами вопроса (чипы остаются на странице списка).
  it('passes URL filters to listQuestions and renders no chips', async () => {
    mockLoad();
    renderPage('/questions/1?category=Spring&difficulty=middle');

    expect(await screen.findByText('What is DI?')).toBeInTheDocument();
    expect(mockedListQuestions).toHaveBeenCalledWith({ categories: ['Spring'], difficulties: ['middle'] });
    expect(screen.queryByRole('button', { name: /Убрать фильтр/ })).not.toBeInTheDocument();
    // Бейджи вопроса остались и кликабельны.
    expect(screen.getByRole('button', { name: 'Spring' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'middle+' })).toBeInTheDocument();
  });

  // «Next question» с фильтрами: грузится следующий вопрос (getQuestion(2)),
  // последний вызов listQuestions — с теми же фильтрами (переносятся).
  it('carries the filters over to the next question', async () => {
    mockLoad();
    mockedGetQuestion.mockResolvedValueOnce(QUESTION_2);
    mockedListAnswerOptions.mockResolvedValueOnce(OPTIONS);
    // «ещё один» ответ listQuestions — на случай перечитки списка
    // (реализация может не потребить его: список не зависит от вопроса).
    mockedListQuestions.mockResolvedValueOnce([QUESTION_1, QUESTION_2]);
    mockedSubmitAnswer.mockResolvedValueOnce({
      correct: true,
      selectedAnswerId: 10,
      correctAnswerId: 10,
      description: 'ok',
    });
    const user = userEvent.setup();
    renderPage('/questions/1?category=Spring&difficulty=middle');

    await user.click(await screen.findByRole('button', { name: 'Dependency Injection' }));
    await user.click(screen.getByRole('button', { name: /submit/i }));
    await user.click(await screen.findByRole('button', { name: /next question/i }));

    await waitFor(() => {
      expect(mockedGetQuestion).toHaveBeenCalledWith(2);
    });
    expect(mockedListQuestions).toHaveBeenLastCalledWith({ categories: ['Spring'], difficulties: ['middle'] });
    expect(await screen.findByText('What is AOP?')).toBeInTheDocument();
  });

  // Клик по бейджу категории уводит на список с накопленным фильтром.
  it('navigates to the list with the added filter when the category badge is clicked', async () => {
    mockLoad();
    const user = userEvent.setup();
    renderPage('/questions/1');

    expect(await screen.findByText('What is DI?')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Spring' }));

    expect(await screen.findByText('LOCATION:/?category=Spring')).toBeInTheDocument();
  });

  // «Next question» на последнем вопросе отфильтрованного списка возвращает
  // к списку, СОХРАНЯЯ query-string.
  it('returns to the list with the query string preserved on the last question', async () => {
    mockedGetQuestion.mockResolvedValueOnce(QUESTION_1);
    mockedListAnswerOptions.mockResolvedValueOnce(OPTIONS);
    mockedListQuestions.mockResolvedValueOnce([QUESTION_1]);
    mockedSubmitAnswer.mockResolvedValueOnce({
      correct: true,
      selectedAnswerId: 10,
      correctAnswerId: 10,
      description: 'ok',
    });
    const user = userEvent.setup();
    renderPage('/questions/1?category=Spring');

    await user.click(await screen.findByRole('button', { name: 'Dependency Injection' }));
    await user.click(screen.getByRole('button', { name: /submit/i }));
    await user.click(await screen.findByRole('button', { name: /next question/i }));

    expect(await screen.findByText('LOCATION:/?category=Spring')).toBeInTheDocument();
  });
});
