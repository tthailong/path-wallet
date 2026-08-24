package com.path.auth.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class EmailService {

    private final JavaMailSender mailSender;

    @Value("${app.mail.from:${spring.mail.username:no-reply@path-asset-tracker.com}}")
    private String fromEmail;

    public void sendResetPasswordEmail(String toEmail, String token) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromEmail);
        message.setTo(toEmail);
        message.setSubject("PATH Asset Tracker - Reset Your Password");
        message.setText("Hello,\n\n"
                + "We received a request to reset the password for your PATH account.\n"
                + "Please use the following token to reset your password:\n\n"
                + token + "\n\n"
                + "This token will expire in 15 minutes.\n\n"
                + "If you did not request a password reset, please ignore this email.\n\n"
                + "Best regards,\n"
                + "PATH Asset Tracker Team");

        try {
            mailSender.send(message);
            log.info("Reset password email successfully sent to {}", toEmail);
        } catch (Exception e) {
            log.error("Failed to send reset password email to {}", toEmail, e);
            throw new RuntimeException("Could not send email. Please try again later.");
        }
    }

    public void sendVerificationEmail(String toEmail, String code) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromEmail);
        message.setTo(toEmail);
        message.setSubject("PATH Asset Tracker - Verify Your Email Address");
        message.setText("Hello,\n\n"
                + "Thank you for registering an account with PATH Asset Tracker!\n"
                + "Please use the following 6-digit verification code to complete your registration:\n\n"
                + code + "\n\n"
                + "This code will expire in 15 minutes.\n\n"
                + "Best regards,\n"
                + "PATH Asset Tracker Team");

        try {
            mailSender.send(message);
            log.info("Verification email successfully sent to {}", toEmail);
        } catch (Exception e) {
            log.error("Failed to send verification email to {}", toEmail, e);
            throw new RuntimeException("Could not send verification email. Please try again later.");
        }
    }

    public void sendPasswordUpdateEmail(String toEmail, String code) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromEmail);
        message.setTo(toEmail);
        message.setSubject("PATH Asset Tracker - Password Update Verification Code");
        message.setText("Hello,\n\n"
                + "We received a request to update the password for your PATH account.\n"
                + "Please use the following 6-digit verification code to complete this change:\n\n"
                + code + "\n\n"
                + "This code will expire in 15 minutes.\n\n"
                + "If you did not request a password update, please secure your account immediately.\n\n"
                + "Best regards,\n"
                + "PATH Asset Tracker Team");

        try {
            mailSender.send(message);
            log.info("Password update email successfully sent to {}", toEmail);
        } catch (Exception e) {
            log.error("Failed to send password update email to {}", toEmail, e);
            throw new RuntimeException("Could not send email. Please try again later.");
        }
    }
}
