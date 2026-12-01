package com.github.interviewbeaterservice.question.repository;

import com.github.interviewbeaterservice.question.entity.Category;
import com.github.interviewbeaterservice.question.entity.Difficulty;
import com.github.interviewbeaterservice.question.entity.Question;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.test.context.TestPropertySource;

import java.util.Arrays;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Интеграционные тесты {@link QuestionRepository} + {@link QuestionSpecifications}:
 * фильтрация вопросов по категориям и сложностям через Specification.
 * <p>
 * Ожидаемая семантика: несколько значений одного фильтра — ИЛИ,
 * фильтры разных типов — И; null/пустые строки в списках игнорируются.
 */
@DataJpaTest
@AutoConfigureTestDatabase
@TestPropertySource(properties = {
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.flyway.enabled=false"
})
class QuestionRepositoryTest {

    @Autowired TestEntityManager tem;
    @Autowired QuestionRepository questionRepository;

    @BeforeEach
    void setUp() {
        Category coreJava = tem.persistAndFlush(Category.builder().name("Core Java").build());
        Category spring = tem.persistAndFlush(Category.builder().name("Spring").build());
        Difficulty junior = tem.persistAndFlush(Difficulty.builder().name("junior").level(1).build());
        Difficulty senior = tem.persistAndFlush(Difficulty.builder().name("senior").level(4).build());

        // Четыре вопроса покрывают все комбинации двух категорий и двух сложностей:
        // Q1 — Core Java/junior, Q2 — Core Java/senior, Q3 — Spring/junior, Q4 — Spring/senior.
        tem.persistAndFlush(Question.builder().title("Q1").category(coreJava).difficulty(junior).build());
        tem.persistAndFlush(Question.builder().title("Q2").category(coreJava).difficulty(senior).build());
        tem.persistAndFlush(Question.builder().title("Q3").category(spring).difficulty(junior).build());
        tem.persistAndFlush(Question.builder().title("Q4").category(spring).difficulty(senior).build());
    }

    @Test
    @DisplayName("findAll без фильтров возвращает все сохранённые вопросы")
    void findAll_returnsAllSaved() {
        assertThat(questionRepository.findAll())
                .extracting(Question::getTitle)
                .containsExactlyInAnyOrder("Q1", "Q2", "Q3", "Q4");
    }

    @Test
    @DisplayName("findAll со спецификацией без фильтров (пустые списки) также возвращает все вопросы")
    void findAll_withEmptyFilters_returnsAll() {
        List<Question> result = questionRepository.findAll(QuestionSpecifications.matchesFilters(null, List.of()));

        assertThat(result)
                .extracting(Question::getTitle)
                .containsExactlyInAnyOrder("Q1", "Q2", "Q3", "Q4");
    }

    @Test
    @DisplayName("фильтр по одной категории возвращает только вопросы этой категории")
    void filter_bySingleCategory_returnsOnlyThatCategoryQuestions() {
        List<Question> result = questionRepository.findAll(
                QuestionSpecifications.matchesFilters(List.of("Core Java"), null));

        assertThat(result)
                .extracting(Question::getTitle)
                .containsExactlyInAnyOrder("Q1", "Q2");
    }

    @Test
    @DisplayName("фильтр по двум категориям возвращает объединение вопросов обеих категорий (ИЛИ)")
    void filter_byTwoCategories_returnsUnion() {
        List<Question> result = questionRepository.findAll(
                QuestionSpecifications.matchesFilters(List.of("Core Java", "Spring"), null));

        assertThat(result)
                .extracting(Question::getTitle)
                .containsExactlyInAnyOrder("Q1", "Q2", "Q3", "Q4");
    }

    @Test
    @DisplayName("фильтр по одной сложности возвращает только вопросы этой сложности")
    void filter_bySingleDifficulty_returnsOnlyThatDifficultyQuestions() {
        List<Question> result = questionRepository.findAll(
                QuestionSpecifications.matchesFilters(null, List.of("senior")));

        assertThat(result)
                .extracting(Question::getTitle)
                .containsExactlyInAnyOrder("Q2", "Q4");
    }

    @Test
    @DisplayName("фильтр по двум сложностям возвращает объединение вопросов обеих сложностей (ИЛИ)")
    void filter_byTwoDifficulties_returnsUnion() {
        List<Question> result = questionRepository.findAll(
                QuestionSpecifications.matchesFilters(null, List.of("junior", "senior")));

        assertThat(result)
                .extracting(Question::getTitle)
                .containsExactlyInAnyOrder("Q1", "Q2", "Q3", "Q4");
    }

    @Test
    @DisplayName("фильтр по категории и сложности одновременно возвращает пересечение (И)")
    void filter_byCategoryAndDifficulty_returnsIntersection() {
        List<Question> result = questionRepository.findAll(
                QuestionSpecifications.matchesFilters(List.of("Spring"), List.of("junior")));

        assertThat(result)
                .extracting(Question::getTitle)
                .containsExactly("Q3");
    }

    @Test
    @DisplayName("неизвестное название категории не совпадает ни с одним вопросом — пустой результат")
    void filter_byUnknownCategory_returnsEmptyList() {
        List<Question> result = questionRepository.findAll(
                QuestionSpecifications.matchesFilters(List.of("NoSuchCategory"), null));

        assertThat(result).isNotNull().isEmpty();
    }

    @Test
    @DisplayName("null и пустые строки в списках фильтров игнорируются, как будто их не было")
    void filter_ignoresNullAndBlankValues() {
        List<Question> result = questionRepository.findAll(
                QuestionSpecifications.matchesFilters(Arrays.asList(" ", null, "Core Java"), Arrays.asList((String) null, "")));

        assertThat(result)
                .extracting(Question::getTitle)
                .containsExactlyInAnyOrder("Q1", "Q2");
    }
}
