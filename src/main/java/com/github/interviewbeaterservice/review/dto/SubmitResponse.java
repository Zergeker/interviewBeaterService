package com.github.interviewbeaterservice.review.dto;

import com.fasterxml.jackson.annotation.JsonUnwrapped;
import java.time.Instant;

/**
 * Ответ API при сабмите попытки ревью: результат текущей попытки,
 * информация о предыдущей попытке и оценка прогресса.
 *
 * @param attemptId идентификатор текущей попытки
 * @param collection информация о подборке {@link CollectionInfo}
 * @param totalQuestions общее число вопросов в подборке
 * @param correctCount количество правильных ответов в текущей попытке
 * @param percentage процент правильных ответов в текущей попытке
 * @param submittedAt время сабмита текущей попытки
 * @param previousAttempt сводка по предыдущей попытке, если она была
 * @param improvement сравнение текущей попытки с предыдущей
 */
public record SubmitResponse(
    Long attemptId,
    @JsonUnwrapped CollectionInfo collection,
    int totalQuestions,
    int correctCount,
    double percentage,
    Instant submittedAt,
    AttemptSummary previousAttempt,
    ImprovementInfo improvement
) {

}
