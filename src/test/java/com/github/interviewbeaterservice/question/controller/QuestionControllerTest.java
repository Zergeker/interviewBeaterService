package com.github.interviewbeaterservice.question.controller;

import com.github.interviewbeaterservice.auth.AppUserDetailsService;
import com.github.interviewbeaterservice.auth.JwtService;
import com.github.interviewbeaterservice.auth.RestAccessDeniedHandler;
import com.github.interviewbeaterservice.auth.RestAuthenticationEntryPoint;
import com.github.interviewbeaterservice.config.ControllerAdvice;
import com.github.interviewbeaterservice.config.SecurityConfig;
import com.github.interviewbeaterservice.question.dto.QuestionPageResponse;
import com.github.interviewbeaterservice.question.entity.Question;
import com.github.interviewbeaterservice.question.service.QuestionService;
import jakarta.servlet.http.HttpServletResponse;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * WebMvcTest-тесты {@link QuestionController}: форма запросов и ответов
 * постраничной выдачи GET /questions в составе security-цепочки.
 */
@WebMvcTest(controllers = QuestionController.class)
@Import({ SecurityConfig.class, ControllerAdvice.class })
class QuestionControllerTest {

    @Autowired MockMvc mockMvc;

    @MockitoBean QuestionService questionService;

    @MockitoBean AppUserDetailsService appUserDetailsService;

    @MockitoBean JwtService jwtService;

    @MockitoBean RestAuthenticationEntryPoint authEntryPoint;

    @MockitoBean RestAccessDeniedHandler accessDeniedHandler;

    /**
     * GET /questions?page=1&size=2 возвращает 200 и страницу
     * с контентом вопросов и метаданными (page, size, totalElements)
     */
    @Test
    @WithMockUser
    void getPageReturnsPageResponse() throws Exception {
        Question question = Question.builder().title("Что такое JPA?").build();
        ReflectionTestUtils.setField(question, "id", 1L);

        when(questionService.getPage(1, 2)).thenReturn(new QuestionPageResponse(List.of(question), 1, 2, 5));

        mockMvc.perform(get("/questions")
                        .param("page", "1")
                        .param("size", "2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(1))
                .andExpect(jsonPath("$.content[0].title").value("Что такое JPA?"))
                .andExpect(jsonPath("$.page").value(1))
                .andExpect(jsonPath("$.size").value(2))
                .andExpect(jsonPath("$.totalElements").value(5));
    }

    /**
     * GET /questions без параметров использует значения по умолчанию
     * page=0 и size=20
     */
    @Test
    @WithMockUser
    void getPageWithoutParamsUsesDefaults() throws Exception {
        when(questionService.getPage(0, 20)).thenReturn(new QuestionPageResponse(List.of(), 0, 20, 0));

        mockMvc.perform(get("/questions"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(20))
                .andExpect(jsonPath("$.totalElements").value(0));

        verify(questionService).getPage(0, 20);
    }

    /**
     * GET /questions?page=-1 при IllegalArgumentException из сервиса
     * возвращает 400 с телом {"error": message}
     */
    @Test
    @WithMockUser
    void getPageWithNegativePageReturns400() throws Exception {
        when(questionService.getPage(-1, 20))
                .thenThrow(new IllegalArgumentException("Page index must not be less than zero, got -1"));

        mockMvc.perform(get("/questions")
                        .param("page", "-1"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Page index must not be less than zero, got -1"));
    }

    /**
     * GET /questions без аутентификации отклоняется security-цепочкой:
     * точка входа отдаёт 401 с телом {"error":"Unauthorized"}
     */
    @Test
    void getPageWithoutAuthReturns401() throws Exception {
        doAnswer(invocation -> {
            HttpServletResponse response = invocation.getArgument(1);
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.setContentType("application/json");
            response.getWriter().write("{\"error\":\"Unauthorized\"}");
            return null;
        }).when(authEntryPoint).commence(any(), any(), any());

        mockMvc.perform(get("/questions"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error").value("Unauthorized"));
    }
}
