package com.github.interviewbeaterservice.review.dto;

import com.fasterxml.jackson.annotation.JsonUnwrapped;
import com.github.interviewbeaterservice.review.entity.AttemptStatus;
import java.time.Instant;
import java.util.List;

/**
 * Полное состояние попытки ревью: метаданные, статус и список вопросов
 * с уже выбранными ответами.
 *
 * @param attemptId идентификатор попытки
 * @param collection информация о подборке {@link CollectionInfo}
 * @param status текущий статус попытки
 * @param totalQuestions общее число вопросов в подборке
 * @param startedAt время старта попытки
 * @param questions вопросы подборки с выбранными ответами
 */
public record AttemptStateResponse(
    Long attemptId,
    @JsonUnwrapped CollectionInfo collection,
    AttemptStatus status,
    int totalQuestions,
    Instant startedAt,
    List<AttemptQuestionResponse> questions
) {

}
