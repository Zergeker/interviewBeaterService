package com.github.interviewbeaterservice.review.dto;

import com.fasterxml.jackson.annotation.JsonUnwrapped;
import com.github.interviewbeaterservice.review.entity.AttemptStatus;
import java.time.Instant;

/**
 * Ответ API при старте попытки ревью: идентификаторы попытки и подборки,
 * заголовок подборки, статус, время старта и общее число вопросов.
 *
 * @param attemptId идентификатор попытки
 * @param collection информация о подборке {@link CollectionInfo}
 * @param status текущий статус попытки
 * @param startedAt время старта попытки
 * @param totalQuestions общее число вопросов в подборке
 */
public record StartAttemptResponse(
    Long attemptId,
    @JsonUnwrapped CollectionInfo collection,
    AttemptStatus status,
    Instant startedAt,
    int totalQuestions
) {

}
