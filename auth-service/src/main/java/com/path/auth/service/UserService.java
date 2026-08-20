package com.path.auth.service;

import com.path.auth.dto.*;
import com.path.auth.entity.User;
import com.path.auth.repository.UserRepository;
import com.path.auth.security.JwtTokenProvider;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;
    private final EmailService emailService;

    @Transactional
    public UserProfileResponse register(RegisterRequest request) {
        if (!verifyTurnstileToken(request.getCaptchaToken())) {
            throw new IllegalArgumentException("Xác nhận CAPTCHA không hợp lệ. Vui lòng thử lại.");
        }

        java.util.Optional<User> existingUserOpt = userRepository.findByEmail(request.getEmail());
        
        String code = String.format("%06d", new java.util.Random().nextInt(900000) + 100000);
        User user;

        if (existingUserOpt.isPresent()) {
            User existingUser = existingUserOpt.get();
            if (existingUser.isEnabled()) {
                throw new IllegalArgumentException("Email is already registered");
            } else {
                // Unverified account: overwrite password/name and generate a new verification code
                existingUser.setPasswordHash(passwordEncoder.encode(request.getPassword()));
                existingUser.setFullName(request.getFullName());
                existingUser.setVerificationCode(code);
                existingUser.setVerificationCodeExpiry(Instant.now().plus(15, ChronoUnit.MINUTES));
                user = existingUser;
            }
        } else {
            // New user registration
            user = User.builder()
                    .email(request.getEmail())
                    .passwordHash(passwordEncoder.encode(request.getPassword()))
                    .fullName(request.getFullName())
                    .enabled(false)
                    .verificationCode(code)
                    .verificationCodeExpiry(Instant.now().plus(15, ChronoUnit.MINUTES))
                    .build();
        }

        User savedUser = userRepository.save(user);

        // Send email
        emailService.sendVerificationEmail(savedUser.getEmail(), code);

        return mapToProfileResponse(savedUser);
    }

    @Transactional(readOnly = true)
    public TokenResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new BadCredentialsException("Invalid email or password"));

        if (!user.isEnabled()) {
            throw new BadCredentialsException("Account not verified. Please verify your email first.");
        }

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new BadCredentialsException("Invalid email or password");
        }

        String token = tokenProvider.generateToken(user.getEmail());
        return new TokenResponse(token, user.getEmail());
    }

    @Transactional
    public void verify(VerificationRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new UsernameNotFoundException("User not found with email: " + request.getEmail()));

        if (user.isEnabled()) {
            throw new IllegalArgumentException("Account is already verified");
        }

        if (user.getVerificationCode() == null || !user.getVerificationCode().equals(request.getCode())) {
            throw new IllegalArgumentException("Invalid verification code");
        }

        if (user.getVerificationCodeExpiry().isBefore(Instant.now())) {
            throw new IllegalArgumentException("Verification code has expired");
        }

        user.setEnabled(true);
        user.setVerificationCode(null);
        user.setVerificationCodeExpiry(null);
        userRepository.save(user);
    }

    @Transactional(readOnly = true)
    public UserProfileResponse getProfile(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new UsernameNotFoundException("User not found with email: " + email));
        return mapToProfileResponse(user);
    }

    @Transactional
    public UserProfileResponse updateProfile(String email, UserUpdateRequest request) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new UsernameNotFoundException("User not found with email: " + email));

        if (request.getFullName() != null) {
            user.setFullName(request.getFullName());
        }

        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            if (request.getCode() == null || request.getCode().isBlank()) {
                throw new IllegalArgumentException("Mã xác thực email là bắt buộc để đổi mật khẩu");
            }
            if (user.getVerificationCode() == null || !user.getVerificationCode().equals(request.getCode())) {
                throw new IllegalArgumentException("Mã xác thực không chính xác");
            }
            if (user.getVerificationCodeExpiry() == null || user.getVerificationCodeExpiry().isBefore(Instant.now())) {
                throw new IllegalArgumentException("Mã xác thực đã hết hạn");
            }
            user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
            user.setVerificationCode(null);
            user.setVerificationCodeExpiry(null);
        }

        User updatedUser = userRepository.save(user);
        return mapToProfileResponse(updatedUser);
    }

    @Transactional
    public void forgotPassword(ForgotPasswordRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new UsernameNotFoundException("User not found with email: " + request.getEmail()));

        String token = UUID.randomUUID().toString();
        user.setResetToken(token);
        user.setResetTokenExpiry(Instant.now().plus(15, ChronoUnit.MINUTES));
        userRepository.save(user);

        emailService.sendResetPasswordEmail(user.getEmail(), token);
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        User user = userRepository.findByResetToken(request.getToken())
                .orElseThrow(() -> new IllegalArgumentException("Invalid reset token"));

        if (user.getResetTokenExpiry().isBefore(Instant.now())) {
            throw new IllegalArgumentException("Reset token has expired");
        }

        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        user.setResetToken(null);
        user.setResetTokenExpiry(null);
        userRepository.save(user);
    }

    private UserProfileResponse mapToProfileResponse(User user) {
        return UserProfileResponse.builder()
                .userId(user.getUserId())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .createdAt(user.getCreatedAt())
                .updatedAt(user.getUpdatedAt())
                .build();
    }

    @Transactional
    public void sendPasswordUpdateCode(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new UsernameNotFoundException("User not found with email: " + email));

        String code = String.format("%06d", new java.util.Random().nextInt(900000) + 100000);
        user.setVerificationCode(code);
        user.setVerificationCodeExpiry(Instant.now().plus(15, ChronoUnit.MINUTES));
        userRepository.save(user);

        emailService.sendPasswordUpdateEmail(user.getEmail(), code);
    }

    private boolean verifyTurnstileToken(String token) {
        if (token == null || token.isBlank()) {
            return false;
        }
        try {
            String secretKey = System.getenv("TURNSTILE_SECRET_KEY");
            if (secretKey == null || secretKey.isBlank()) {
                log.warn("TURNSTILE_SECRET_KEY environment variable is not defined");
                return false;
            }

            java.net.http.HttpClient client = java.net.http.HttpClient.newHttpClient();
            String form = "secret=" + java.net.URLEncoder.encode(secretKey, java.nio.charset.StandardCharsets.UTF_8)
                    + "&response=" + java.net.URLEncoder.encode(token, java.nio.charset.StandardCharsets.UTF_8);

            java.net.http.HttpRequest request = java.net.http.HttpRequest.newBuilder()
                    .uri(java.net.URI.create("https://challenges.cloudflare.com/turnstile/v0/siteverify"))
                    .header("Content-Type", "application/x-www-form-urlencoded")
                    .POST(java.net.http.HttpRequest.BodyPublishers.ofString(form))
                    .build();

            java.net.http.HttpResponse<String> response = client.send(request, java.net.http.HttpResponse.BodyHandlers.ofString());
            String body = response.body();
            return body != null && body.contains("\"success\":true");
        } catch (Exception e) {
            log.error("Failed to verify Turnstile CAPTCHA token", e);
            return false;
        }
    }
}
