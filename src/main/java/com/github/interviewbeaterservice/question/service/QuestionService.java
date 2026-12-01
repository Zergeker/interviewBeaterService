package com.github.interviewbeaterservice.question.service;

import com.github.interviewbeaterservice.question.dto.QuestionPageResponse;
import com.github.interviewbeaterservice.question.entity.Category;
import com.github.interviewbeaterservice.question.entity.Difficulty;
import com.github.interviewbeaterservice.question.entity.Question;
import com.github.interviewbeaterservice.question.repository.CategoryRepository;
import com.github.interviewbeaterservice.question.repository.DifficultyRepository;
import com.github.interviewbeaterservice.question.repository.QuestionRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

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
     * Получение страницы вопросов со стабильной сортировкой по id
     * @param page номер страницы (с нуля)
     * @param size размер страницы (от 1 до 100)
     * @return объект типа {@link QuestionPageResponse} со срезом вопросов и метаданными страницы
     * @throws IllegalArgumentException если page отрицателен или size вне диапазона 1..100
     */
    @Transactional(readOnly = true)
    public QuestionPageResponse getPage(int page, int size) {
        if (page < 0) {
            throw new IllegalArgumentException("Page index must not be less than zero, got %d".formatted(page));
        }
        if (size < 1 || size > 100) {
            throw new IllegalArgumentException("Page size must be between 1 and 100, got %d".formatted(size));
        }

        Page<Question> result = questionRepository.findAll(PageRequest.of(page, size, Sort.by("id")));
        return new QuestionPageResponse(result.getContent(), page, size, result.getTotalElements());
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
