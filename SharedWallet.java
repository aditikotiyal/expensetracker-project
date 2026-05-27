package com.example.expensetracker.model;

import jakarta.persistence.*;

@Entity
@Table(name = "shared_wallets")
public class SharedWallet {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String ownerUsername;

    @Column(nullable = false, length = 2000)
    private String membersCsv;

    public SharedWallet() {}

    public Long getId() { return id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getOwnerUsername() { return ownerUsername; }
    public void setOwnerUsername(String ownerUsername) { this.ownerUsername = ownerUsername; }

    public String getMembersCsv() { return membersCsv; }
    public void setMembersCsv(String membersCsv) { this.membersCsv = membersCsv; }
}
