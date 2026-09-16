package com.path.auth.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

@Service
@RequiredArgsConstructor
@Slf4j
public class EmailService {

    private final JavaMailSender mailSender;

    @Value("${app.mail.from:${spring.mail.username:no-reply@path-asset-tracker.com}}")
    private String fromEmail;

    @Value("${app.mail.resend.api-key:}")
    private String resendApiKey;

    @Value("${app.mail.brevo.api-key:}")
    private String brevoApiKey;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    private void dispatchEmail(String toEmail, String subject, String body) {
        if (resendApiKey != null && !resendApiKey.isBlank()) {
            sendViaResendHttpApi(toEmail, subject, body);
        } else if (brevoApiKey != null && !brevoApiKey.isBlank()) {
            sendViaBrevoHttpApi(toEmail, subject, body);
        } else {
            sendViaJavaMail(toEmail, subject, body);
        }
    }

    private void sendViaResendHttpApi(String toEmail, String subject, String body) {
        try {
            // If using Resend default testing domain, from address must be onboarding@resend.dev
            String sender = fromEmail.endsWith("@resend.dev") || !fromEmail.contains("@")
                    ? "onboarding@resend.dev"
                    : fromEmail;

            String jsonPayload = String.format(
                    "{\"from\":\"PATH Asset Tracker <%s>\",\"to\":[\"%s\"],\"subject\":\"%s\",\"text\":\"%s\"}",
                    escapeJson(sender),
                    escapeJson(toEmail),
                    escapeJson(subject),
                    escapeJson(body)
            );

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.resend.com/emails"))
                    .timeout(Duration.ofSeconds(15))
                    .header("Authorization", "Bearer " + resendApiKey.trim())
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(jsonPayload))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                log.info("Email successfully sent via Resend HTTPS API to {}", toEmail);
            } else {
                log.error("Resend API failed with status {}: {}", response.statusCode(), response.body());
                throw new RuntimeException("Resend API error: " + response.body());
            }
        } catch (Exception e) {
            log.error("Failed to send email via Resend API to {}", toEmail, e);
            throw new RuntimeException("Could not send email. Please try again later.", e);
        }
    }

    private void sendViaBrevoHttpApi(String toEmail, String subject, String body) {
        try {
            String jsonPayload = String.format(
                    "{\"sender\":{\"name\":\"PATH Asset Tracker\",\"email\":\"%s\"},\"to\":[{\"email\":\"%s\"}],\"subject\":\"%s\",\"textContent\":\"%s\"}",
                    escapeJson(fromEmail),
                    escapeJson(toEmail),
                    escapeJson(subject),
                    escapeJson(body)
            );

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.brevo.com/v3/smtp/email"))
                    .timeout(Duration.ofSeconds(15))
                    .header("api-key", brevoApiKey.trim())
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(jsonPayload))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                log.info("Email successfully sent via Brevo HTTPS API to {}", toEmail);
            } else {
                log.error("Brevo API failed with status {}: {}", response.statusCode(), response.body());
                throw new RuntimeException("Brevo API error: " + response.body());
            }
        } catch (Exception e) {
            log.error("Failed to send email via Brevo API to {}", toEmail, e);
            throw new RuntimeException("Could not send email. Please try again later.", e);
        }
    }

    private void sendViaJavaMail(String toEmail, String subject, String body) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromEmail);
        message.setTo(toEmail);
        message.setSubject(subject);
        message.setText(body);

        try {
            mailSender.send(message);
            log.info("Email successfully sent via JavaMail SMTP to {}", toEmail);
        } catch (Exception e) {
            log.error("Failed to send email via JavaMail SMTP to {}", toEmail, e);
            throw new RuntimeException("Could not send email. Please try again later.", e);
        }
    }

    private String escapeJson(String input) {
        if (input == null) return "";
        return input.replace("\\", "\\\\")
                    .replace("\"", "\\\"")
                    .replace("\n", "\\n")
                    .replace("\r", "\\r")
                    .replace("\t", "\\t");
    }

    public void sendResetPasswordEmail(String toEmail, String token) {
        String subject = "PATH Asset Tracker - Reset Your Password";
        String body = "Hello,\n\n"
                + "We received a request to reset the password for your PATH account.\n"
                + "Please use the following token to reset your password:\n\n"
                + token + "\n\n"
                + "This token will expire in 15 minutes.\n\n"
                + "If you did not request a password reset, please ignore this email.\n\n"
                + "Best regards,\n"
                + "PATH Asset Tracker Team";

        dispatchEmail(toEmail, subject, body);
    }

    public void sendVerificationEmail(String toEmail, String code) {
        String subject = "PATH Asset Tracker - Verify Your Email Address";
        String body = "Hello,\n\n"
                + "Thank you for registering an account with PATH Asset Tracker!\n"
                + "Please use the following 6-digit verification code to complete your registration:\n\n"
                + code + "\n\n"
                + "This code will expire in 15 minutes.\n\n"
                + "Best regards,\n"
                + "PATH Asset Tracker Team";

        dispatchEmail(toEmail, subject, body);
    }

    public void sendPasswordUpdateEmail(String toEmail, String code) {
        String subject = "PATH Asset Tracker - Password Update Verification Code";
        String body = "Hello,\n\n"
                + "We received a request to update the password for your PATH account.\n"
                + "Please use the following 6-digit verification code to complete this change:\n\n"
                + code + "\n\n"
                + "This code will expire in 15 minutes.\n\n"
                + "If you did not request a password update, please secure your account immediately.\n\n"
                + "Best regards,\n"
                + "PATH Asset Tracker Team";

        dispatchEmail(toEmail, subject, body);
    }
}
