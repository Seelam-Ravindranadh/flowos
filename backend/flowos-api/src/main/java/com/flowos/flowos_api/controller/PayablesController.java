package com.flowos.flowos_api.controller;

import com.flowos.flowos_api.dto.PayableResponse;
import com.flowos.flowos_api.entity.Expense;
import com.flowos.flowos_api.service.ExpenseSettlementService;
import com.flowos.flowos_api.service.PayableService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/payables")
@RequiredArgsConstructor
@Tag(name = "Accounts Payable & Settlement APIs")
public class PayablesController {

    private final ExpenseSettlementService expenseSettlementService;
    private final PayableService payableService;

    @GetMapping
    @Operation(summary = "Get all vendor bills & payables for tenant")
    public ResponseEntity<List<PayableResponse>> getPayables(@RequestParam(defaultValue = "1") Long companyId) {
        return ResponseEntity.ok(payableService.getPayables(companyId));
    }

    @PostMapping
    @Operation(summary = "Create a new vendor bill / payable")
    public ResponseEntity<Expense> createBill(@RequestBody Map<String, Object> payload) {
        return ResponseEntity.status(HttpStatus.CREATED).body(expenseSettlementService.createBill(payload));
    }

    @PutMapping("/{id}/approve")
    @Operation(summary = "Approve pending vendor bill")
    public ResponseEntity<Expense> approveBill(@PathVariable Long id) {
        return ResponseEntity.ok(expenseSettlementService.approveBill(id));
    }

    @PutMapping("/{id}/pay")
    @Operation(summary = "Pay vendor bill and atomically deduct from company cash balance")
    public ResponseEntity<Expense> payBill(@PathVariable Long id) {
        return ResponseEntity.ok(expenseSettlementService.payBill(id));
    }
}