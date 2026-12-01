package com.github.interviewbeaterservice.question.dto;

import com.github.interviewbeaterservice.question.entity.Question;

import java.util.List;

/**
 * DTO страницы вопросов в ответе GET /questions.
 */
public record QuestionPageResponse(
        List<Question> content,
        int page,
        int size,
        long totalElements
) {
}
