package com.github.interviewbeaterservice.question.repository;

import com.github.interviewbeaterservice.question.entity.Question;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

/**
 * Репозиторий вопросов.
 * <p>
 * Помимо стандартных CRUD-методов наследует {@link JpaSpecificationExecutor},
 * что позволяет выбирать вопросы по динамическим критериям — см.
 * {@link QuestionSpecifications}.
 */
@Repository
public interface QuestionRepository extends JpaRepository<Question, Long>, JpaSpecificationExecutor<Question> {
}
