package com.github.interviewbeaterservice.review.dto;

import com.fasterxml.jackson.annotation.JsonUnwrapped;
import java.time.Instant;

/**
 * Элемент истории ревью пользователя: последняя попытка по конкретной подборке,
 * использованный для отображения в общем списке.
 *
 * @param collection информация о подборке {@link CollectionInfo}
 * @param lastAttemptId идентификатор последней попытки по подборке
 * @param lastCorrectCount количество правильных ответов в последней попытке
 * @param lastPercentage процент правильных ответов в последней попытке
 * @param lastSubmittedAt время сабмита последней попытки
 */
public record ReviewHistoryItemResponse(
    @JsonUnwrapped CollectionInfo collection,
    Long lastAttemptId,
    int lastCorrectCount,
    double lastPercentage,
    Instant lastSubmittedAt
) {

}
