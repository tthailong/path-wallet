package com.path.auth.dto;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class UserUpdateRequest {

    @Size(max = 100, message = "Full name must not exceed 100 characters")
    private String fullName;

    @Pattern(
        regexp = "^(|(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^a-zA-Z0-9]).{12,})$",
        message = "Password must be at least 12 characters and contain at least one uppercase letter, one lowercase letter, one number, and one special character"
    )
    private String password;

    private String code;
}
