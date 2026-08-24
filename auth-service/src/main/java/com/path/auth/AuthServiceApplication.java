package com.path.auth;

import com.path.auth.entity.User;
import com.path.auth.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.security.crypto.password.PasswordEncoder;

@SpringBootApplication
public class AuthServiceApplication {
    public static void main(String[] args) {
        SpringApplication.run(AuthServiceApplication.class, args);
    }

    @Bean
    public CommandLineRunner initDatabase(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        return args -> {
            userRepository.findByEmail("admin@path.com").ifPresentOrElse(
                    admin -> {
                        admin.setPasswordHash(passwordEncoder.encode("@Dmin1234567"));
                        userRepository.save(admin);
                        System.out.println("Default admin user password updated to @Dmin1234567 successfully.");
                    },
                    () -> {
                        User admin = User.builder()
                                .email("admin@path.com")
                                .fullName("Admin Path")
                                .passwordHash(passwordEncoder.encode("@Dmin1234567"))
                                .enabled(true)
                                .build();
                        userRepository.save(admin);
                        System.out.println("Default admin user (admin@path.com / @Dmin1234567) seeded successfully.");
                    });
        };
    }
}
