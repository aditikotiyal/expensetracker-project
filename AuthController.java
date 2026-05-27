package com.example.expensetracker.controller;

import org.springframework.web.bind.annotation.*;
import org.springframework.beans.factory.annotation.Autowired;

import com.example.expensetracker.model.User;
import com.example.expensetracker.repository.UserRepository;

@CrossOrigin(origins = "*")
@RestController
@RequestMapping("/auth")
public class AuthController {

    @Autowired
    private UserRepository userRepository;

    // ✅ Test API
    @GetMapping("/")
    public String home() {
        return "Backend is working 🚀";
    }

    // ✅ Register API
    @PostMapping("/register")
    public String register(@RequestBody User user) {
        userRepository.save(user);
        return "User Registered Successfully ✅";
    }

    // ✅ Login API
    @PostMapping("/login")
    public String login(@RequestBody User user) {

        User existingUser = userRepository.findByUsername(user.getUsername());

        if (existingUser == null) {
            return "User not found ❌";
        }

        if (!existingUser.getPassword().equals(user.getPassword())) {
            return "Wrong password ❌";
        }

        return "Login successful ✅";
    }
}