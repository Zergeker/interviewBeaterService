package com.github.interviewbeaterservice.config;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.BadCredentialsException;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class ControllerAdviceTest {

    private final ControllerAdvice advice = new ControllerAdvice();

    @Test
    @DisplayName("Возвращается 401 ошибка при логине с неверными реквизитами")
    void badCredentials_returns401() {
        ResponseEntity<Map<String, String>> response = advice.handleBadCredentials(new BadCredentialsException("Invalid email or password"));

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
        assertThat(response.getBody()).containsEntry("error", "Invalid email or password");
    }

    @Test
    @DisplayName("Возвращается 409 ошибка при регистрации пользователя с уже зарегистрированной почтой")
    void dataIntegrityViolation_returns409() {
        ResponseEntity<Map<String, String>> response = advice.handleDataIntegrity(new DataIntegrityViolationException("dup"));

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
        assertThat(response.getBody()).containsEntry("error", "Email already registered");
    }

    @Test
    @DisplayName("Возвращается 400 ошибка с текстом исключения при некорректных параметрах запроса")
    void illegalArgument_returns400() {
        ResponseEntity<Map<String, String>> response =
                advice.handleIllegalArgument(new IllegalArgumentException("Page size must be between 1 and 100, got 101"));

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(response.getBody()).containsEntry("error", "Page size must be between 1 and 100, got 101");
    }
}
