package com.flowos.flowos_api.service;

import com.flowos.flowos_api.dto.BidSettlementResponse;
import com.flowos.flowos_api.dto.CreateBidRequest;
import com.flowos.flowos_api.dto.CreateFundingRequest;
import com.flowos.flowos_api.dto.FundingRequestResponse;
import com.flowos.flowos_api.dto.LenderBidResponse;
import com.flowos.flowos_api.entity.Company;
import com.flowos.flowos_api.entity.FundingRequest;
import com.flowos.flowos_api.entity.Invoice;
import com.flowos.flowos_api.entity.LenderBid;
import com.flowos.flowos_api.entity.Payment;
import com.flowos.flowos_api.enums.BidStatus;
import com.flowos.flowos_api.enums.FundingRequestStatus;
import com.flowos.flowos_api.enums.InvoiceStatus;
import com.flowos.flowos_api.enums.PaymentMethod;
import com.flowos.flowos_api.enums.PaymentStatus;
import com.flowos.flowos_api.exception.BadRequestException;
import com.flowos.flowos_api.exception.ResourceNotFoundException;
import com.flowos.flowos_api.repository.CompanyRepository;
import com.flowos.flowos_api.repository.FundingRequestRepository;
import com.flowos.flowos_api.repository.InvoiceRepository;
import com.flowos.flowos_api.repository.LenderBidRepository;
import com.flowos.flowos_api.repository.PaymentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class FundingRequestService {

    private final FundingRequestRepository fundingRequestRepository;
    private final LenderBidRepository lenderBidRepository;
    private final InvoiceRepository invoiceRepository;
    private final CompanyRepository companyRepository;
    private final PaymentRepository paymentRepository;

    private static final BigDecimal PLATFORM_FEE_PERCENTAGE = new BigDecimal("0.005"); // 0.5% platform fee

    /**
     * 1. LIST INVOICE ON MARKETPLACE
     */
    @Transactional
    public FundingRequestResponse createRequest(CreateFundingRequest request) {
        log.info("Creating Funding Request for Invoice ID: {}", request.getInvoiceId());

        Company company = companyRepository.findById(request.getCompanyId())
                .orElseThrow(() -> new ResourceNotFoundException("Company not found with id: " + request.getCompanyId()));

        Invoice invoice = invoiceRepository.findById(request.getInvoiceId())
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found with id: " + request.getInvoiceId()));

        if (!invoice.getCompany().getId().equals(company.getId())) {
            throw new BadRequestException("Invoice does not belong to the requested company tenant.");
        }

        if (invoice.getOutstandingAmount() == null || invoice.getOutstandingAmount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("Invoice has no outstanding balance to finance.");
        }

        boolean alreadyListed = fundingRequestRepository.existsByInvoiceIdAndStatusIn(
                invoice.getId(),
                List.of(FundingRequestStatus.OPEN_FOR_BIDS, FundingRequestStatus.BIDS_RECEIVED, FundingRequestStatus.FUNDED)
        );
        if (alreadyListed) {
            throw new BadRequestException("Invoice " + invoice.getInvoiceNumber() + " already has an active or funded request.");
        }

        if (request.getRequestedAmount().compareTo(invoice.getOutstandingAmount()) > 0) {
            throw new BadRequestException(String.format(
                    "Requested advance (%.2f) exceeds invoice outstanding balance (%.2f)",
                    request.getRequestedAmount().doubleValue(), invoice.getOutstandingAmount().doubleValue()));
        }

        String requestNumber = (request.getRequestNumber() != null && !request.getRequestNumber().isBlank())
                ? request.getRequestNumber()
                : "FIN-" + System.currentTimeMillis();

        if (fundingRequestRepository.existsByRequestNumber(requestNumber)) {
            throw new BadRequestException("Funding request number already exists: " + requestNumber);
        }

        String notes = request.getNotes() != null ? request.getNotes() : request.getPurpose();

        FundingRequest fundingRequest = FundingRequest.builder()
                .requestNumber(requestNumber)
                .company(company)
                .invoice(invoice)
                .requestedAmount(request.getRequestedAmount())
                .requestDate(LocalDate.now())
                .status(FundingRequestStatus.OPEN_FOR_BIDS)
                .notes(notes)
                .build();

        FundingRequest saved = fundingRequestRepository.save(fundingRequest);
        log.info("Listed Invoice {} on Financing Marketplace. Request: {}", invoice.getInvoiceNumber(), saved.getRequestNumber());
        return mapToResponse(saved);
    }

    /**
     * 2. SUBMIT LENDER BID
     */
    @Transactional
    public LenderBidResponse submitBid(Long fundingRequestId, CreateBidRequest request) {
        FundingRequest fundingRequest = fundingRequestRepository.findById(fundingRequestId)
                .orElseThrow(() -> new ResourceNotFoundException("Funding request not found with id: " + fundingRequestId));

        if (fundingRequest.getStatus() != FundingRequestStatus.OPEN_FOR_BIDS &&
                fundingRequest.getStatus() != FundingRequestStatus.BIDS_RECEIVED) {
            throw new BadRequestException("Funding request is not open for bidding.");
        }

        if (request.getAdvanceAmount().compareTo(fundingRequest.getInvoice().getOutstandingAmount()) > 0) {
            throw new BadRequestException("Bid advance amount exceeds invoice outstanding balance.");
        }

        BigDecimal platformFee = request.getAdvanceAmount()
                .multiply(PLATFORM_FEE_PERCENTAGE)
                .setScale(2, RoundingMode.HALF_UP);
        BigDecimal netDisbursement = request.getAdvanceAmount().subtract(platformFee);

        LenderBid bid = LenderBid.builder()
                .bidNumber("BID-" + System.currentTimeMillis())
                .fundingRequest(fundingRequest)
                .lenderName(request.getLenderName())
                .advanceAmount(request.getAdvanceAmount())
                .discountRate(request.getDiscountRate())
                .platformFee(platformFee)
                .netDisbursement(netDisbursement)
                .status(BidStatus.SUBMITTED)
                .bidDate(LocalDate.now())
                .notes(request.getNotes())
                .build();

        LenderBid savedBid = lenderBidRepository.save(bid);

        fundingRequest.setStatus(FundingRequestStatus.BIDS_RECEIVED);
        fundingRequestRepository.save(fundingRequest);

        log.info("Bid {} submitted by {} for {}", savedBid.getBidNumber(), savedBid.getLenderName(), fundingRequest.getRequestNumber());
        return mapToBidResponse(savedBid);
    }

    /**
     * 3. ATOMIC BID SETTLEMENT & LEDGER SYNC
     * - Locks FundingRequest row to prevent concurrent double acceptance
     * - Marks winning LenderBid ACCEPTED & rejects competing SUBMITTED bids
     * - Updates FundingRequest to FUNDED
     * - Updates Invoice paidAmount, outstandingAmount, and status
     * - Credits Company.cashBalance with netDisbursement
     * - Inserts Payment ledger record
     */
    @Transactional(rollbackFor = Exception.class)
    public BidSettlementResponse acceptBid(Long fundingRequestId, Long bidId) {
        log.info("Initiating atomic bid settlement | requestId={}, bidId={}", fundingRequestId, bidId);

        // 1. Lock FundingRequest & validate state
        FundingRequest fundingRequest = fundingRequestRepository.findByIdForUpdate(fundingRequestId)
                .orElseThrow(() -> new ResourceNotFoundException("Funding request not found with id: " + fundingRequestId));

        if (fundingRequest.getStatus() == FundingRequestStatus.FUNDED ||
                fundingRequest.getStatus() == FundingRequestStatus.CLOSED) {
            throw new BadRequestException("Funding request " + fundingRequest.getRequestNumber() + " is already funded.");
        }

        if (fundingRequest.getStatus() == FundingRequestStatus.REJECTED ||
                fundingRequest.getStatus() == FundingRequestStatus.CANCELLED) {
            throw new BadRequestException("Cannot accept a bid on a closed or cancelled funding request.");
        }

        // 2. Validate winning bid belongs to this request and is SUBMITTED
        LenderBid winningBid = lenderBidRepository.findByIdAndFundingRequestId(bidId, fundingRequestId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Bid " + bidId + " does not belong to funding request " + fundingRequestId));

        if (winningBid.getStatus() != BidStatus.SUBMITTED) {
            throw new BadRequestException("Selected bid cannot be accepted (current status: " + winningBid.getStatus() + ").");
        }

        BigDecimal grossAdvance = winningBid.getAdvanceAmount();
        BigDecimal platformFee = winningBid.getPlatformFee() != null
                ? winningBid.getPlatformFee()
                : grossAdvance.multiply(PLATFORM_FEE_PERCENTAGE).setScale(2, RoundingMode.HALF_UP);
        BigDecimal netDisbursement = winningBid.getNetDisbursement() != null
                ? winningBid.getNetDisbursement()
                : grossAdvance.subtract(platformFee);

        if (netDisbursement.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("Net disbursement amount must be greater than zero.");
        }

        // 3. Accept winning bid and reject all competing SUBMITTED offers
        winningBid.setStatus(BidStatus.ACCEPTED);
        winningBid.setPlatformFee(platformFee);
        winningBid.setNetDisbursement(netDisbursement);
        lenderBidRepository.save(winningBid);

        int rejectedCompetingCount = lenderBidRepository.rejectCompetingBids(
                fundingRequestId,
                bidId,
                BidStatus.SUBMITTED,
                BidStatus.REJECTED
        );

        // 4. Mark FundingRequest as FUNDED
        fundingRequest.setStatus(FundingRequestStatus.FUNDED);
        fundingRequest.setApprovedAmount(grossAdvance);
        fundingRequest.setInterestRate(winningBid.getDiscountRate());
        fundingRequest.setLenderName(winningBid.getLenderName());
        fundingRequestRepository.save(fundingRequest);

        // 5. Atomically update Invoice balances & status
        Invoice invoice = fundingRequest.getInvoice();
        if (invoice == null) {
            throw new BadRequestException("Funding request is missing a linked invoice.");
        }

        BigDecimal existingPaid = invoice.getPaidAmount() != null ? invoice.getPaidAmount() : BigDecimal.ZERO;
        BigDecimal newPaidAmount = existingPaid.add(grossAdvance);
        BigDecimal newOutstanding = invoice.getTotalAmount().subtract(newPaidAmount).max(BigDecimal.ZERO);

        invoice.setPaidAmount(newPaidAmount);
        invoice.setOutstandingAmount(newOutstanding);
        invoice.setStatus(newOutstanding.compareTo(BigDecimal.ZERO) == 0
                ? InvoiceStatus.PAID
                : InvoiceStatus.PARTIALLY_PAID);
        invoiceRepository.save(invoice);

        // 6. Credit companies.cash_balance with netDisbursement
        Company company = fundingRequest.getCompany() != null ? fundingRequest.getCompany() : invoice.getCompany();
        if (company == null) {
            throw new BadRequestException("No tenant company associated with this funding request.");
        }

        BigDecimal previousCashBalance = company.getCashBalance() != null ? company.getCashBalance() : BigDecimal.ZERO;
        BigDecimal updatedCashBalance = previousCashBalance.add(netDisbursement);
        company.setCashBalance(updatedCashBalance);
        companyRepository.save(company);

        // 7. Record Net Advance as Cash Inflow Payment in payments ledger
        String txnRef = "TXN-FIN-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        Payment payout = Payment.builder()
                .paymentNumber("PAY-FIN-" + System.currentTimeMillis())
                .company(company)
                .invoice(invoice)
                .amount(netDisbursement)
                .paymentMethod(PaymentMethod.BANK_TRANSFER)
                .status(PaymentStatus.SUCCESS)
                .paymentDate(LocalDate.now())
                .transactionReference(txnRef)
                .remarks("Financing advance from " + winningBid.getLenderName()
                        + " (Request: " + fundingRequest.getRequestNumber()
                        + ", Fee: ₹" + platformFee + ")")
                .build();
        paymentRepository.save(payout);

        log.info("Funding Request {} settled | lender={} | netDisbursement={} | cashBalance: {} -> {}",
                fundingRequest.getRequestNumber(), winningBid.getLenderName(),
                netDisbursement, previousCashBalance, updatedCashBalance);

        return BidSettlementResponse.builder()
                .fundingRequestId(fundingRequest.getId())
                .requestNumber(fundingRequest.getRequestNumber())
                .fundingStatus(fundingRequest.getStatus())
                .acceptedBidId(winningBid.getId())
                .bidNumber(winningBid.getBidNumber())
                .lenderName(winningBid.getLenderName())
                .bidStatus(winningBid.getStatus())
                .rejectedCompetingBidsCount(rejectedCompetingCount)
                .invoiceId(invoice.getId())
                .invoiceNumber(invoice.getInvoiceNumber())
                .invoiceStatus(invoice.getStatus())
                .updatedInvoiceOutstanding(newOutstanding)
                .companyId(company.getId())
                .grossAdvanceAmount(grossAdvance)
                .feeDeducted(platformFee)
                .netDisbursementCredited(netDisbursement)
                .previousCashBalance(previousCashBalance)
                .updatedCashBalance(updatedCashBalance)
                .paymentReference(txnRef)
                .settledAt(LocalDateTime.now())
                .build();
    }

    /**
     * 4. QUERY & DELETE METHODS
     */
    @Transactional(readOnly = true)
    public FundingRequestResponse getRequest(Long id) {
        FundingRequest fundingRequest = fundingRequestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Funding Request not found with id: " + id));
        return mapToResponse(fundingRequest);
    }

    @Transactional(readOnly = true)
    public List<FundingRequestResponse> getAllRequests() {
        return fundingRequestRepository.findAll().stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<FundingRequestResponse> getRequestsByCompany(Long companyId) {
        return fundingRequestRepository.findByCompanyIdOrderByRequestDateDesc(companyId).stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<FundingRequestResponse> getRequestsByStatus(FundingRequestStatus status) {
        return fundingRequestRepository.findByStatus(status).stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional
    public String deleteRequest(Long id) {
        FundingRequest fundingRequest = fundingRequestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Funding Request not found with id: " + id));
        fundingRequestRepository.delete(fundingRequest);
        return "Funding Request deleted successfully.";
    }

    /**
     * 5. MAPPERS
     */
    private FundingRequestResponse mapToResponse(FundingRequest request) {
        Invoice invoice = request.getInvoice();
        List<LenderBidResponse> bids = lenderBidRepository.findByFundingRequestId(request.getId()).stream()
                .map(this::mapToBidResponse)
                .toList();

        return FundingRequestResponse.builder()
                .id(request.getId())
                .requestNumber(request.getRequestNumber())
                .companyId(request.getCompany() != null ? request.getCompany().getId() : null)
                .companyName(request.getCompany() != null ? request.getCompany().getCompanyName() : null)
                .invoiceId(invoice != null ? invoice.getId() : null)
                .invoiceNumber(invoice != null ? invoice.getInvoiceNumber() : null)
                .invoiceTotalAmount(invoice != null ? invoice.getTotalAmount() : null)
                .invoiceOutstandingAmount(invoice != null ? invoice.getOutstandingAmount() : null)
                .requestedAmount(request.getRequestedAmount())
                .approvedAmount(request.getApprovedAmount())
                .interestRate(request.getInterestRate())
                .lenderName(request.getLenderName())
                .requestDate(request.getRequestDate())
                .status(request.getStatus())
                .notes(request.getNotes())
                .bids(bids)
                .build();
    }

    private LenderBidResponse mapToBidResponse(LenderBid bid) {
        return LenderBidResponse.builder()
                .id(bid.getId())
                .bidNumber(bid.getBidNumber())
                .fundingRequestId(bid.getFundingRequest().getId())
                .lenderName(bid.getLenderName())
                .advanceAmount(bid.getAdvanceAmount())
                .discountRate(bid.getDiscountRate())
                .platformFee(bid.getPlatformFee())
                .netDisbursement(bid.getNetDisbursement())
                .status(bid.getStatus())
                .bidDate(bid.getBidDate())
                .notes(bid.getNotes())
                .build();
    }
}