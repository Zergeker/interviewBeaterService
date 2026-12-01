package com.github.interviewbeaterservice.question.service;

import com.github.interviewbeaterservice.question.entity.Category;
import com.github.interviewbeaterservice.question.entity.Difficulty;
import com.github.interviewbeaterservice.question.entity.Question;
import com.github.interviewbeaterservice.question.repository.CategoryRepository;
import com.github.interviewbeaterservice.question.repository.DifficultyRepository;
import com.github.interviewbeaterservice.question.repository.QuestionRepository;
import com.github.interviewbeaterservice.question.repository.QuestionSpecifications;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class QuestionService {

    private final QuestionRepository questionRepository;
    private final CategoryRepository categoryRepository;
    private final DifficultyRepository difficultyRepository;

    /**
     * Получение вопроса по идентификатору
     * @param id идентификатор вопроса
     * @return объект типа {@link Question}
     */
    @Transactional(readOnly = true)
    public Question getById(Long id) {
        return questionRepository.findById(id).orElseThrow(() -> new EntityNotFoundException("Question %s not found".formatted(id)));
    }

    /**
     * Получение списка вопросов с опциональной фильтрацией по категориям и сложностям.
     * <p>
     * Несколько значений одного фильтра объединяются по ИЛИ (подходит вопрос,
     * совпадающий с любым из них), фильтры разных типов — по И. Null и пустые
     * строки в списках игнорируются; если после этого оба списка пусты, фильтры
     * не применяются и возвращаются все вопросы (обратная совместимость).
     * Неизвестные названия категорий/сложностей ни с чем не совпадают —
     * ошибки при этом не бросается, просто возвращается пустой результат.
     * @param categories список названий категорий; может быть null
     * @param difficulties список названий сложностей; может быть null
     * @return список объектов типа {@link Question}
     */
    @Transactional(readOnly = true)
    public List<Question> getAll(List<String> categories, List<String> difficulties) {
        if (hasNoMeaningfulValues(categories) && hasNoMeaningfulValues(difficulties)) {
            return questionRepository.findAll();
        }

        return questionRepository.findAll(QuestionSpecifications.matchesFilters(categories, difficulties));
    }

    /**
     * Проверяет, что список не содержит ни одного значимого значения (null или пустой список).
     */
    private static boolean hasNoMeaningfulValues(List<String> values) {
        return values == null || values.stream().allMatch(value -> value == null || value.isBlank());
    }

    /**
     * Создание нового вопроса
     * @param title заголовок вопроса
     * @param category название категории из справочника
     * @param difficulty название сложности из справочника (junior, middle, middle+, senior)
     * @return новый объект типа {@link Question}
     * @throws EntityNotFoundException если категории или сложности с таким названием нет в справочнике
     */
    @Transactional
    public Question create(String title, String category, String difficulty) {
        Category categoryEntity = categoryRepository.findByName(category)
                .orElseThrow(() -> new EntityNotFoundException("Category '%s' not found".formatted(category)));
        Difficulty difficultyEntity = difficultyRepository.findByName(difficulty)
                .orElseThrow(() -> new EntityNotFoundException("Difficulty '%s' not found".formatted(difficulty)));

        Question question = Question.builder()
                .title(title)
                .category(categoryEntity)
                .difficulty(difficultyEntity)
                .build();

        return questionRepository.save(question);
    }

    /**
     * Обновление заголовка вопроса
     * @param id идентификатор вопроса
     * @param title заголовок вопроса
     * @return обновлённый объект типа {@link Question}
     */
    @Transactional
    public Question updateTitle(Long id, String title) {
        Question question = getById(id);
        question.setTitle(title);

        return questionRepository.save(question);
    }

    /**
     * Удаление вопроса
     * @param id идентификатор вопроса
     */
    @Transactional
    public void delete(Long id) {
        if (!questionRepository.existsById(id)) {
            throw new EntityNotFoundException("Question not found");
        }

        questionRepository.deleteById(id);
    }
}
