package com.github.interviewbeaterservice.review.dto;

import com.github.interviewbeaterservice.review.entity.ReviewSet;

/**
 * Основная информация о подборке ревью: идентификатор и заголовок.
 *
 * @param collectionId идентификатор подборки
 * @param collectionTitle заголовок подборки
 */
public record CollectionInfo(
    Long collectionId,
    String collectionTitle
) {

  /**
   * Создание информации о подборке из сущности
   *
   * @param set подборка {@link ReviewSet}
   * @return информация о подборке {@link CollectionInfo}
   */
  public static CollectionInfo from(ReviewSet set) {
    return new CollectionInfo(set.getId(), set.getTitle());
  }
}
