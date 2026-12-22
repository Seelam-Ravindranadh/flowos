package com.flowos.flowos_api.service;

import com.flowos.flowos_api.entity.Company;
import com.flowos.flowos_api.entity.Expense;
import com.flowos.flowos_api.entity.Vendor;
import com.flowos.flowos_api.enums.ExpenseCategory;
import com.flowos.flowos_api.enums.ExpenseStatus;
import com.flowos.flowos_api.exception.BadRequestException;
import com.flowos.flowos_api.exception.ResourceNotFoundException;
import com.flowos.flowos_api.repository.CompanyRepository;
import com.flowos.flowos_api.repository.ExpenseRepository;
import com.flowos.flowos_api.repository.VendorRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class ExpenseSettlementService {

    private final ExpenseRepository expenseRepository;
    private final CompanyRepository companyRepository;
    private final VendorRepository vendorRepository;

    @Transactional(readOnly = true)
    public List<Expense> getExpensesByCompany(Long companyId) {
        if (companyId != null) {
            return expenseRepository.findByCompanyId(companyId);
        }
        return expenseRepository.findAll();
    }

    @Transactional(rollbackFor = Exception.class)
    public Expense createBill(Map<String, Object> payload) {
        Long companyId = payload.get("companyId") != null
                ? Long.valueOf(payload.get("companyId").toString())
                : 1L;
        Company company = companyRepository.findById(companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Company not found: " + companyId));

        String resolvedVendorName = payload.get("vendorName") != null
                ? payload.get("vendorName").toString()
                : null;

        if ((resolvedVendorName == null || resolvedVendorName.isBlank())
                && payload.get("vendorId") != null
                && !payload.get("vendorId").toString().isBlank()) {
            Long vendorId = Long.valueOf(payload.get("vendorId").toString());
            Vendor vendor = vendorRepository.findById(vendorId)
                    .orElseThrow(() -> new ResourceNotFoundException("Vendor not found: " + vendorId));
            resolvedVendorName = (vendor.getCompany() != null && !vendor.getCompany().isBlank())
                    ? vendor.getCompany()
                    : vendor.getVendorName();
        }

        BigDecimal amount = new BigDecimal(payload.get("amount").toString());
        String rawCategory = payload.getOrDefault("category", "OTHER").toString();
        ExpenseCategory category = parseExpenseCategory(rawCategory);
        String description = payload.getOrDefault("description", "Vendor Bill").toString();
        String expenseName = payload.get("expenseName") != null && !payload.get("expenseName").toString().isBlank()
                ? payload.get("expenseName").toString()
                : description;
        LocalDate expenseDate = payload.get("expenseDate") != null
                ? LocalDate.parse(payload.get("expenseDate").toString())
                : LocalDate.now();

        Expense expense = Expense.builder()
                .expenseNumber("EXP-" + System.currentTimeMillis())
                .expenseName(expenseName)
                .company(company)
                .vendorName(resolvedVendorName != null ? resolvedVendorName : "Direct Supplier")
                .amount(amount)
                .category(category)
                .description(description)
                .expenseDate(expenseDate)
                .status(ExpenseStatus.PENDING)
                .build();

        return expenseRepository.save(expense);
    }

    @Transactional(rollbackFor = Exception.class)
    public Expense approveBill(Long id) {
        Expense expense = expenseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Expense/Bill not found: " + id));

        if (expense.getStatus() == ExpenseStatus.PAID) {
            throw new BadRequestException("Bill is already paid.");
        }
        expense.setStatus(ExpenseStatus.APPROVED);
        expense.setApprovedBy("Finance Manager");
        expense.setApprovalDate(LocalDate.now());
        return expenseRepository.save(expense);
    }

    @Transactional(rollbackFor = Exception.class)
    public Expense payBill(Long id) {
        Expense expense = expenseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Expense/Bill not found: " + id));

        if (expense.getStatus() == ExpenseStatus.PAID) {
            throw new BadRequestException("Bill #" + id + " has already been paid.");
        }

        Company company = expense.getCompany();
        if (company == null) {
            throw new BadRequestException("No company tenant linked to bill #" + id);
        }

        BigDecimal currentBalance = company.getCashBalance() != null ? company.getCashBalance() : BigDecimal.ZERO;
        BigDecimal newBalance = currentBalance.subtract(expense.getAmount());
        company.setCashBalance(newBalance);
        companyRepository.save(company);

        expense.setStatus(ExpenseStatus.PAID);
        Expense saved = expenseRepository.save(expense);

        log.info("Paid Bill #{} for ₹{} | Company cashBalance: {} -> {}",
                id, expense.getAmount(), currentBalance, newBalance);
        return saved;
    }

    private ExpenseCategory parseExpenseCategory(String raw) {
        if (raw == null || raw.isBlank()) {
            return ExpenseCategory.values()[0];
        }
        String normalized = raw.trim().toUpperCase().replace(" & ", "_").replace(" ", "_");
        for (ExpenseCategory value : ExpenseCategory.values()) {
            if (value.name().equalsIgnoreCase(normalized)) {
                return value;
            }
        }
        return ExpenseCategory.values()[ExpenseCategory.values().length - 1];
    }
}   