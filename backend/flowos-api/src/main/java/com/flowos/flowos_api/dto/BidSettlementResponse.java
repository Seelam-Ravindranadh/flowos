package com.flowos.flowos_api.dto;

import com.flowos.flowos_api.enums.BidStatus;
import com.flowos.flowos_api.enums.FundingRequestStatus;
import com.flowos.flowos_api.enums.InvoiceStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BidSettlementResponse {
    private Long fundingRequestId;
    private String requestNumber;
    private FundingRequestStatus fundingStatus;

    private Long acceptedBidId;
    private String bidNumber;
    private String lenderName;
    private BidStatus bidStatus;
    private int rejectedCompetingBidsCount;

    private Long invoiceId;
    private String invoiceNumber;
    private InvoiceStatus invoiceStatus;
    private BigDecimal updatedInvoiceOutstanding;

    private Long companyId;
    private BigDecimal grossAdvanceAmount;
    private BigDecimal feeDeducted;
    private BigDecimal netDisbursementCredited;
    private BigDecimal previousCashBalance;
    private BigDecimal updatedCashBalance;

    private String paymentReference;
    private LocalDateTime settledAt;
}