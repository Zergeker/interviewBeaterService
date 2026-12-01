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

/**
 * Фильтры списка вопросов: выбранные категории и сложности.
 * Несколько значений одного параметра объединяются по ИЛИ,
 * категория + сложность — по И.
 */
export interface QuestionFilters {
  categories: string[];
  difficulties: string[];
}

export async function listQuestions(filters?: QuestionFilters): Promise<Question[]> {
  // Повторяющиеся параметры сериализуем через URLSearchParams: по одному
  // category/difficulty на каждое значение (?category=A&category=B).
  const params = new URLSearchParams();
  filters?.categories.forEach((name) => params.append('category', name));
  filters?.difficulties.forEach((name) => params.append('difficulty', name));
  // Пустые/отсутствующие фильтры → запрос вообще без параметров (обратная совместимость).
  const { data } = await api.get<Question[]>('/questions', {
    params: params.toString() ? params : undefined,
  });
  return data;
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
