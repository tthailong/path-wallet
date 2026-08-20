package com.path.auth.dto;

import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class UserUpdateRequest {

    @Size(max = 100, message = "Full name must not exceed 100 characters")
    private String fullName;

    @Size(min = 6, message = "Password must be at least 6 characters")
    private String password;

    private String code;
}
