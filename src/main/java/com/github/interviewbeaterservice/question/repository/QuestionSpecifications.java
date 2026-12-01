package com.github.interviewbeaterservice.question.repository;

import com.github.interviewbeaterservice.question.entity.Question;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.util.List;

/**
 * Фабрика {@link Specification} для фильтрации вопросов ({@link Question}).
 * <p>
 * Семантика фильтров: несколько значений одного типа объединяются по ИЛИ
 * (вопрос подходит, если совпадает хотя бы с одним из них), а фильтры разных
 * типов — по категории и сложности — комбинируются по И. Null и пустые строки
 * внутри списков игнорируются (считаются отсутствующими).
 */
public final class QuestionSpecifications {

    private QuestionSpecifications() {
    }

    /**
     * Спецификация выборки вопросов по названиям категорий и сложностей.
     * <p>
     * Несколько названий категорий (или сложностей) дают предикат
     * {@code question.category.name IN (...)} — ИЛИ внутри одного типа фильтра.
     * Задан и фильтр категории, и фильтр сложности — они соединяются через
     * {@code AND}, т.е. возвращаются вопросы, подходящие под оба условия сразу.
     * Неизвестные названия просто ни с чем не совпадают (пустой результат).
     * Если после отбрасывания null/пустых строк оба списка пусты, ограничение
     * не накладывается — возвращаются все вопросы.
     *
     * @param categories названия категорий (например, "Spring", "JVM"); может быть null
     * @param difficulties названия сложностей (например, "junior", "senior"); может быть null
     * @return спецификация для передачи в {@code JpaSpecificationExecutor#findAll(Specification)}
     */
    public static Specification<Question> matchesFilters(List<String> categories, List<String> difficulties) {
        return (root, query, cb) -> {
            List<String> categoryNames = withoutNullAndBlank(categories);
            List<String> difficultyNames = withoutNullAndBlank(difficulties);

            Predicate categoryPredicate = categoryNames.isEmpty()
                    ? cb.conjunction()
                    : root.get("category").get("name").in(categoryNames);
            Predicate difficultyPredicate = difficultyNames.isEmpty()
                    ? cb.conjunction()
                    : root.get("difficulty").get("name").in(difficultyNames);

            return cb.and(categoryPredicate, difficultyPredicate);
        };
    }

    /**
     * Отбрасывает null и пустые/blank-строки, безопасно обрабатывая null-список.
     */
    private static List<String> withoutNullAndBlank(List<String> values) {
        if (values == null || values.isEmpty()) {
            return List.of();
        }

        return values.stream()
                .filter(value -> value != null && !value.isBlank())
                .toList();
    }
}
