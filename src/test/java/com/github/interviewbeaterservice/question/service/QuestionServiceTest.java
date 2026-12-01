package com.github.interviewbeaterservice.question.service;

import com.github.interviewbeaterservice.question.entity.Category;
import com.github.interviewbeaterservice.question.entity.Difficulty;
import com.github.interviewbeaterservice.question.entity.Question;
import com.github.interviewbeaterservice.question.repository.CategoryRepository;
import com.github.interviewbeaterservice.question.repository.DifficultyRepository;
import com.github.interviewbeaterservice.question.repository.QuestionRepository;
import jakarta.persistence.EntityNotFoundException;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.jpa.domain.Specification;

import java.util.Arrays;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Юнит-тесты {@link QuestionService}: сценарии метода create —
 * создание вопроса с резолвом категории и сложности из справочников по имени,
 * и сценарии метода getAll — фильтрация вопросов по категориям и сложностям.
 */
@ExtendWith(MockitoExtension.class)
class QuestionServiceTest {

    @Mock QuestionRepository questionRepository;
    @Mock CategoryRepository categoryRepository;
    @Mock DifficultyRepository difficultyRepository;

    @InjectMocks QuestionService questionService;

    @Test
    @DisplayName("create резолвит категорию и сложность по имени и сохраняет вопрос со ссылками на них")
    void create_resolvesCategoryAndDifficultyByName_andSavesQuestion() {
        Category category = Category.builder().name("Core Java").build();
        Difficulty difficulty = Difficulty.builder().name("middle").level(2).build();

        when(categoryRepository.findByName("Core Java")).thenReturn(Optional.of(category));
        when(difficultyRepository.findByName("middle")).thenReturn(Optional.of(difficulty));
        when(questionRepository.save(any(Question.class))).thenAnswer(inv -> inv.getArgument(0));

        Question created = questionService.create("Что такое JPA?", "Core Java", "middle");

        assertThat(created.getTitle()).isEqualTo("Что такое JPA?");
        assertThat(created.getCategory()).isSameAs(category);
        assertThat(created.getDifficulty()).isSameAs(difficulty);
    }

    @Test
    @DisplayName("create бросает EntityNotFoundException, если категории с таким именем нет в справочнике")
    void create_throws_whenCategoryUnknown() {
        when(categoryRepository.findByName("NoSuchCategory")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> questionService.create("Q", "NoSuchCategory", "middle"))
                .isInstanceOf(EntityNotFoundException.class)
                .hasMessageContaining("NoSuchCategory");

        verify(questionRepository, never()).save(any());
    }

    @Test
    @DisplayName("create бросает EntityNotFoundException, если сложности с таким именем нет в справочнике")
    void create_throws_whenDifficultyUnknown() {
        when(categoryRepository.findByName("Core Java"))
                .thenReturn(Optional.of(Category.builder().name("Core Java").build()));
        when(difficultyRepository.findByName("guru")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> questionService.create("Q", "Core Java", "guru"))
                .isInstanceOf(EntityNotFoundException.class)
                .hasMessageContaining("guru");

        verify(questionRepository, never()).save(any());
    }

    @Test
    @DisplayName("getAll без фильтров вызывает обычный findAll() без спецификации и возвращает его результат")
    void getAll_withoutFilters_callsPlainFindAll() {
        List<Question> expected = List.of(Question.builder().title("Q1").build());

        when(questionRepository.findAll()).thenReturn(expected);

        List<Question> result = questionService.getAll(null, null);

        assertThat(result).isSameAs(expected);
        verify(questionRepository).findAll();
        verify(questionRepository, never()).findAll(any(Specification.class));
    }

    @Test
    @DisplayName("getAll с категориями и сложностями вызывает findAll(Specification) и возвращает результат репозитория")
    void getAll_withCategoriesAndDifficulties_callsFindAllWithSpecification() {
        List<Question> expected = List.of(Question.builder().title("Q1").build());

        when(questionRepository.findAll(any(Specification.class))).thenReturn(expected);

        List<Question> result = questionService.getAll(List.of("Spring", "JVM"), List.of("junior", "senior"));

        assertThat(result).isSameAs(expected);
        verify(questionRepository).findAll(any(Specification.class));
    }

    @Test
    @DisplayName("getAll только с категориями (без сложностей) тоже вызывает findAll(Specification)")
    void getAll_withCategoriesOnly_callsFindAllWithSpecification() {
        List<Question> expected = List.of(Question.builder().title("Q1").build());

        when(questionRepository.findAll(any(Specification.class))).thenReturn(expected);

        List<Question> result = questionService.getAll(List.of("Spring"), null);

        assertThat(result).isSameAs(expected);
        verify(questionRepository).findAll(any(Specification.class));
    }

    @Test
    @DisplayName("getAll со списками из одних null/пустых строк ведёт себя как вызов без фильтров")
    void getAll_withOnlyBlankAndNullValues_behavesLikeNoFilters() {
        List<Question> expected = List.of(Question.builder().title("Q1").build());

        when(questionRepository.findAll()).thenReturn(expected);

        List<Question> result = questionService.getAll(Arrays.asList("  ", null, ""), Arrays.asList((String) null, "\t"));

        assertThat(result).isSameAs(expected);
        verify(questionRepository).findAll();
        verify(questionRepository, never()).findAll(any(Specification.class));
    }
}
