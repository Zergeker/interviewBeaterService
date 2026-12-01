import { api } from './client';

export interface Category {
  id: number;
  name: string;
}

export interface Difficulty {
  id: number;
  name: string;
  level: number;
}

export interface Question {
  id: number;
  title: string;
  category: Category;
  difficulty: Difficulty;
}

export interface QuestionPage {
  content: Question[];
  page: number;
  size: number;
  totalElements: number;
}

export interface AnswerOption {
  id: number;
  text: string;
}

export interface AnswerSubmissionResult {
  correct: boolean;
  selectedAnswerId: number;
  correctAnswerId: number;
  description: string | null;
}

export async function listQuestions(page = 0, size = 20): Promise<QuestionPage> {
  const { data } = await api.get<QuestionPage>('/questions', { params: { page, size } });
  return data;
}

// Полный список вопросов (для перехода «Next question»): бэкенд отдаёт
// вопросы постранично (не более 100 за запрос), поэтому догружаем страницы,
// пока не соберём все totalElements.
export async function listAllQuestions(): Promise<Question[]> {
  const size = 100;
  const all: Question[] = [];
  let total = Number.POSITIVE_INFINITY;

  for (let page = 0; all.length < total; page++) {
    const res = await listQuestions(page, size);
    if (res.content.length === 0) break; // защита от расхождения метаданных
    all.push(...res.content);
    total = res.totalElements;
  }

  return all;
}

export async function getQuestion(id: number): Promise<Question> {
  const { data } = await api.get<Question>(`/questions/${id}`);
  return data;
}

export async function listAnswerOptions(questionId: number): Promise<AnswerOption[]> {
  const { data } = await api.get<AnswerOption[]>(`/questions/${questionId}/answers`);
  return data;
}

export async function submitAnswer(
  questionId: number,
  answerId: number,
): Promise<AnswerSubmissionResult> {
  const { data } = await api.post<AnswerSubmissionResult>(`/questions/${questionId}/answers`, {
    answerId,
  });
  return data;
}
