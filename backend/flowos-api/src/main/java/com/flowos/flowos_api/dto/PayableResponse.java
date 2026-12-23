package com.flowos.flowos_api.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record PayableResponse(
        Long id,
        String expenseNumber,
        String expenseName,
        String vendorName,
        String category,
        BigDecimal amount,
        String status,
        LocalDate expenseDate,
        String description,
        String approvedBy,
        LocalDate approvalDate,
        String rejectionReason
) {
}