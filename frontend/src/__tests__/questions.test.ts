/**
 * Юнит-тесты API-клиента вопросов (@/api/questions): параметры пагинации
 * listQuestions и агрегация всех страниц в listAllQuestions.
 *
 * Инфраструктура: `@/api/client` замокан целиком — вместо axios-инстанса
 * объект с vi.fn() на get; ответы задаются через mockedGet.mockResolvedValueOnce.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { AxiosResponse } from 'axios';
import { api } from '@/api/client';
import { listAllQuestions, listQuestions } from '@/api/questions';
import type { Question, QuestionPage } from '@/api/questions';

vi.mock('@/api/client', () => ({
  api: { get: vi.fn() },
}));

const mockedGet = vi.mocked(api.get);

const QUESTION_1: Question = {
  id: 1,
  title: 'What is DI?',
  category: { id: 2, name: 'Spring' },
  difficulty: { id: 3, name: 'middle+', level: 3 },
};
const QUESTION_2: Question = {
  id: 2,
  title: 'What is AOP?',
  category: { id: 2, name: 'Spring' },
  difficulty: { id: 2, name: 'middle', level: 2 },
};
const QUESTION_3: Question = {
  id: 3,
  title: 'What is JVM?',
  category: { id: 1, name: 'Core Java' },
  difficulty: { id: 1, name: 'junior', level: 1 },
};

function respondWith(page: QuestionPage) {
  mockedGet.mockResolvedValueOnce({ data: page } as AxiosResponse<QuestionPage>);
}

describe('questions api', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // listQuestions запрашивает /questions с указанными page и size.
  it('listQuestions passes page and size as query params', async () => {
    respondWith({ content: [QUESTION_1], page: 3, size: 50, totalElements: 1 });

    const res = await listQuestions(3, 50);

    expect(res.content).toEqual([QUESTION_1]);
    expect(mockedGet).toHaveBeenCalledWith('/questions', { params: { page: 3, size: 50 } });
  });

  // listAllQuestions догружает страницы по 100, пока не собраны все totalElements.
  it('listAllQuestions fetches pages until totalElements is reached', async () => {
    respondWith({ content: [QUESTION_1, QUESTION_2], page: 0, size: 100, totalElements: 3 });
    respondWith({ content: [QUESTION_3], page: 1, size: 100, totalElements: 3 });

    const all = await listAllQuestions();

    expect(all.map((q) => q.id)).toEqual([1, 2, 3]);
    expect(mockedGet).toHaveBeenCalledTimes(2);
    expect(mockedGet).toHaveBeenNthCalledWith(1, '/questions', { params: { page: 0, size: 100 } });
    expect(mockedGet).toHaveBeenNthCalledWith(2, '/questions', { params: { page: 1, size: 100 } });
  });

  // Если первая страница вернула весь список — дополнительных запросов нет.
  it('listAllQuestions stops after a single page containing the whole list', async () => {
    respondWith({ content: [QUESTION_1, QUESTION_2], page: 0, size: 100, totalElements: 2 });

    const all = await listAllQuestions();

    expect(all).toHaveLength(2);
    expect(mockedGet).toHaveBeenCalledTimes(1);
  });

  // Пустая страница обрывает догрузку, даже если totalElements обещает больше:
  // защита от расхождения метаданных — без неё цикл зависал бы навсегда.
  it('listAllQuestions stops on an empty page even if totalElements says otherwise', async () => {
    respondWith({ content: [QUESTION_1], page: 0, size: 100, totalElements: 5 });
    respondWith({ content: [], page: 1, size: 100, totalElements: 5 });

    const all = await listAllQuestions();

    expect(all.map((q) => q.id)).toEqual([1]);
    expect(mockedGet).toHaveBeenCalledTimes(2);
  });
});
