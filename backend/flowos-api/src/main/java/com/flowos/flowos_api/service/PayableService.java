package com.flowos.flowos_api.service;

import com.flowos.flowos_api.dto.PayableResponse;
import com.flowos.flowos_api.entity.Expense;
import com.flowos.flowos_api.repository.ExpenseRepository;
import com.flowos.flowos_api.security.TenantSecurityService;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class PayableService {

    private final ExpenseRepository expenseRepository;
    private final TenantSecurityService tenantSecurityService;

    public PayableService(ExpenseRepository expenseRepository,
                          TenantSecurityService tenantSecurityService) {
        this.expenseRepository = expenseRepository;
        this.tenantSecurityService = tenantSecurityService;
    }

    public List<PayableResponse> getPayables(Long companyId) {
        tenantSecurityService.verifyCompanyAccess(companyId);

        return expenseRepository.findByCompanyId(companyId)
                .stream()
                .map(this::toDto)
                .toList();
    }

    private PayableResponse toDto(Expense e) {
        return new PayableResponse(
                e.getId(),
                e.getExpenseNumber(),
                e.getExpenseName(),
                e.getVendorName(),
                e.getCategory() != null ? e.getCategory().name() : null,
                e.getAmount(),
                e.getStatus() != null ? e.getStatus().name() : null,
                e.getExpenseDate(),
                e.getDescription(),
                e.getApprovedBy(),
                e.getApprovalDate(),
                e.getRejectionReason()
        );
    }
}