package com.flowos.flowos_api.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.flowos.flowos_api.entity.Company;
import com.flowos.flowos_api.entity.Expense;
import com.flowos.flowos_api.entity.Invoice;
import com.flowos.flowos_api.enums.ExpenseStatus;
import com.flowos.flowos_api.enums.InvoiceStatus;
import com.flowos.flowos_api.enums.PaymentStatus;
import com.flowos.flowos_api.repository.CompanyRepository;
import com.flowos.flowos_api.repository.ExpenseRepository;
import com.flowos.flowos_api.repository.InvoiceRepository;
import com.flowos.flowos_api.repository.PaymentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;
import com.flowos.flowos_api.security.TenantSecurityService;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class AssistantService {

    private final CompanyRepository companyRepository;
    private final InvoiceRepository invoiceRepository;
    private final ExpenseRepository expenseRepository;
    private final PaymentRepository paymentRepository;
    private final ObjectMapper objectMapper;
    private final TenantSecurityService tenantSecurityService;

    @Value("${app.gemini.api-key:}")
    private String geminiApiKey;

    @Value("${app.gemini.model:gemini-2.5-flash}")
    private String geminiModel;

    @Transactional(readOnly = true)
    public Map<String, Object> askCopilot(Long companyId, String userPrompt) {

        tenantSecurityService.verifyCompanyAccess(companyId);

        Company company = companyRepository.findById(companyId).orElse(null);
        List<Invoice> invoices = invoiceRepository.findByCompanyId(companyId);
        List<Expense> expenses = expenseRepository.findByCompanyId(companyId);

        String companyName = (company != null && company.getCompanyName() != null)
                ? company.getCompanyName()
                : "FlowOS Tenant";

        // 1. Reconciled Cash Balance using existing repository aggregate queries
        BigDecimal openingCash = (company != null && company.getOpeningCashBalance() != null)
                ? company.getOpeningCashBalance()
                : BigDecimal.ZERO;

        BigDecimal totalInflows = paymentRepository.sumAmountByCompanyIdAndStatus(companyId, PaymentStatus.SUCCESS);
        if (totalInflows == null) {
            totalInflows = BigDecimal.ZERO;
        }

        BigDecimal paidOutflows = expenseRepository.sumAmountByCompanyIdAndStatus(companyId, ExpenseStatus.PAID);
        if (paidOutflows == null) {
            paidOutflows = BigDecimal.ZERO;
        }

        BigDecimal reconciledCash = openingCash.add(totalInflows).subtract(paidOutflows);

        if (totalInflows.compareTo(BigDecimal.ZERO) == 0
                && paidOutflows.compareTo(BigDecimal.ZERO) == 0
                && company != null
                && company.getCashBalance() != null) {
            reconciledCash = company.getCashBalance();
        }

        // 2. Open Accounts Receivable
        BigDecimal openReceivables = invoices.stream()
                .filter(i -> i.getStatus() != InvoiceStatus.PAID && i.getStatus() != InvoiceStatus.CANCELLED)
                .map(i -> i.getOutstandingAmount() != null ? i.getOutstandingAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        long openInvoiceCount = invoices.stream()
                .filter(i -> i.getStatus() != InvoiceStatus.PAID && i.getStatus() != InvoiceStatus.CANCELLED)
                .count();

        // 3. Unpaid Accounts Payable
        BigDecimal unpaidPayables = expenses.stream()
                .filter(e -> e.getStatus() != ExpenseStatus.PAID)
                .map(e -> e.getAmount() != null ? e.getAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        long unpaidBillCount = expenses.stream()
                .filter(e -> e.getStatus() != ExpenseStatus.PAID)
                .count();

        String ledgerContext = String.format(
                "Company: %s | Reconciled Cash Balance: ₹%.2f | Open Receivables: ₹%.2f (%d active invoices) | Unpaid Payables: ₹%.2f (%d open bills).",
                companyName, reconciledCash, openReceivables, openInvoiceCount, unpaidPayables, unpaidBillCount
        );

        String reply;
        String source;

        if (geminiApiKey != null && !geminiApiKey.isBlank()) {
            reply = callGeminiApi(ledgerContext, userPrompt);
            source = "gemini-live";
        } else {
            reply = buildLiveLedgerBrief(
                    companyName,
                    reconciledCash,
                    openReceivables,
                    openInvoiceCount,
                    unpaidPayables,
                    unpaidBillCount
            );
            source = "postgresql-live-engine";
        }

        Map<String, Object> snapshot = new LinkedHashMap<>();
        snapshot.put("cashBalance", reconciledCash);
        snapshot.put("openReceivables", openReceivables);
        snapshot.put("unpaidPayables", unpaidPayables);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("reply", reply);
        result.put("source", source);
        result.put("ledgerSnapshot", snapshot);
        return result;
    }

    @SuppressWarnings({"unchecked", "rawtypes"})
    private String callGeminiApi(String ledgerContext, String userPrompt) {
        try {
            String url = "https://generativelanguage.googleapis.com/v1beta/models/"
                    + geminiModel + ":generateContent?key=" + geminiApiKey;

            String promptText = "You are Flow AI, an executive CFO copilot for an Indian B2B company. "
                    + "Base your answer strictly on the verified live PostgreSQL ledger snapshot below and respond concisely in INR (₹):\n"
                    + ledgerContext + "\n\nUser Question: " + userPrompt;

            Map textPart = new LinkedHashMap();
            textPart.put("text", promptText);

            Map contentObj = new LinkedHashMap();
            contentObj.put("parts", List.of(textPart));

            Map requestBody = new LinkedHashMap();
            requestBody.put("contents", List.of(contentObj));

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);

            HttpEntity requestEntity = new HttpEntity(requestBody, headers);
            RestTemplate restTemplate = new RestTemplate();
            String rawJson = restTemplate.postForObject(url, requestEntity, String.class);

            if (rawJson == null || rawJson.isBlank()) {
                return "Live Ledger Context: " + ledgerContext;
            }

            JsonNode root = objectMapper.readTree(rawJson);
            JsonNode textNode = root.path("candidates").path(0).path("content").path("parts").path(0).path("text");
            if (textNode.isMissingNode() || textNode.asText().isBlank()) {
                return "Live Ledger Context: " + ledgerContext;
            }
            return textNode.asText();
        } catch (Exception ex) {
            log.error("Gemini API call failed; returning verified ledger context.", ex);
            return "Live Ledger Snapshot:\n" + ledgerContext
                    + "\n\n(External Gemini API is currently unreachable; verified PostgreSQL metrics are shown above.)";
        }
    }

    private String buildLiveLedgerBrief(
            String companyName,
            BigDecimal cashBalance,
            BigDecimal openReceivables,
            long openInvoiceCount,
            BigDecimal unpaidPayables,
            long unpaidBillCount
    ) {
        BigDecimal netWorkingLiquidity = cashBalance.add(openReceivables).subtract(unpaidPayables);
        BigDecimal estimatedAdvanceUnlock = openReceivables.multiply(new BigDecimal("0.85")).setScale(2, RoundingMode.HALF_UP);

        return String.format(
                "Live PostgreSQL Ledger Brief for %s:\n\n"
                        + "• Reconciled Operating Cash: ₹%,.2f\n"
                        + "• Open Accounts Receivable: ₹%,.2f across %d active invoice(s)\n"
                        + "• Unpaid Accounts Payable: ₹%,.2f across %d pending bill(s)\n"
                        + "• Net Working Liquidity: ₹%,.2f\n\n"
                        + "CFO Action Insight: Listing your ₹%,.2f in open receivables on the Invoice Financing Marketplace at a typical 85%% advance rate can unlock roughly ₹%,.2f in immediate liquidity to settle upcoming supplier obligations.",
                companyName,
                cashBalance,
                openReceivables,
                openInvoiceCount,
                unpaidPayables,
                unpaidBillCount,
                netWorkingLiquidity,
                openReceivables,
                estimatedAdvanceUnlock
        );
    }
}