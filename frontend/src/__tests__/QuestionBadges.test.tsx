/**
 * Тесты QuestionBadges — пилюли категории и сложности вопроса.
 *
 * Два режима:
 *  - без колбэков пилюли — обычные span (текст виден, кнопок нет);
 *  - с onCategoryClick/onDifficultyClick пилюли становятся кнопками,
 *    клик передаёт название категории/сложности.
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QuestionBadges } from '@/components/QuestionBadges';
import { Question } from '@/api/questions';

const QUESTION: Question = {
  id: 1,
  title: 'What is DI?',
  category: { id: 2, name: 'Spring' },
  difficulty: { id: 3, name: 'middle+', level: 3 },
};

describe('QuestionBadges', () => {
  // Без колбэков: имена видны, кнопок в дереве нет — прежнее поведение.
  it('renders plain spans without callbacks', () => {
    render(<QuestionBadges question={QUESTION} />);

    expect(screen.getByText('Spring')).toBeInTheDocument();
    expect(screen.getByText('middle+')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  // Без колбэков span'ы не кликабельны: класс cursor-pointer не подмешивается.
  it('keeps pill classes without clickable extras when no callbacks given', () => {
    render(<QuestionBadges question={QUESTION} />);

    expect(screen.getByText('Spring')).not.toHaveClass('cursor-pointer');
    expect(screen.getByText('middle+')).not.toHaveClass('cursor-pointer');
  });

  // С колбэками пилюли — кнопки с тем же текстом.
  it('renders buttons when callbacks provided', () => {
    render(
      <QuestionBadges
        question={QUESTION}
        onCategoryClick={vi.fn()}
        onDifficultyClick={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: 'Spring' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'middle+' })).toBeInTheDocument();
    expect(screen.queryByText('Spring')).toBeInTheDocument();
  });

  // Клик по пилюле категории вызывает onCategoryClick с её названием.
  it('calls onCategoryClick with the category name on click', async () => {
    const onCategoryClick = vi.fn();
    const user = userEvent.setup();
    render(
      <QuestionBadges
        question={QUESTION}
        onCategoryClick={onCategoryClick}
        onDifficultyClick={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Spring' }));

    expect(onCategoryClick).toHaveBeenCalledTimes(1);
    expect(onCategoryClick).toHaveBeenCalledWith('Spring');
  });

  // Клик по пилюле сложности вызывает onDifficultyClick с её названием.
  it('calls onDifficultyClick with the difficulty name on click', async () => {
    const onDifficultyClick = vi.fn();
    const user = userEvent.setup();
    render(
      <QuestionBadges
        question={QUESTION}
        onCategoryClick={vi.fn()}
        onDifficultyClick={onDifficultyClick}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'middle+' }));

    expect(onDifficultyClick).toHaveBeenCalledTimes(1);
    expect(onDifficultyClick).toHaveBeenCalledWith('middle+');
  });
});
