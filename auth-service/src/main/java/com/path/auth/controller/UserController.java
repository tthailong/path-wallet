package com.path.auth.controller;

import com.path.auth.dto.UserProfileResponse;
import com.path.auth.dto.UserUpdateRequest;
import com.path.auth.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;

@RestController
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @GetMapping("/profile")
    public ResponseEntity<UserProfileResponse> getProfile(Principal principal) {
        String email = principal.getName();
        UserProfileResponse response = userService.getProfile(email);
        return ResponseEntity.ok(response);
    }

    @PutMapping("/profile")
    public ResponseEntity<UserProfileResponse> updateProfile(
            Principal principal,
            @Valid @RequestBody UserUpdateRequest request) {
        String email = principal.getName();
        UserProfileResponse response = userService.updateProfile(email, request);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/profile/password-code")
    public ResponseEntity<Void> sendPasswordUpdateCode(Principal principal) {
        String email = principal.getName();
        userService.sendPasswordUpdateCode(email);
        return ResponseEntity.ok().build();
    }
}
