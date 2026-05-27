package com.example.expensetracker.dto;

public class CreateWalletRequest {
    private String name;
    private String ownerUsername;
    private String membersCsv;

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getOwnerUsername() { return ownerUsername; }
    public void setOwnerUsername(String ownerUsername) { this.ownerUsername = ownerUsername; }

    public String getMembersCsv() { return membersCsv; }
    public void setMembersCsv(String membersCsv) { this.membersCsv = membersCsv; }
}
