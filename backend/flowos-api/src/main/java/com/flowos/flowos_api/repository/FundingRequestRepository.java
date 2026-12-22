package com.flowos.flowos_api.repository;

import com.flowos.flowos_api.entity.FundingRequest;
import com.flowos.flowos_api.enums.FundingRequestStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface FundingRequestRepository extends JpaRepository<FundingRequest, Long> {

    List<FundingRequest> findByStatus(FundingRequestStatus status);

    List<FundingRequest> findByLenderNameContainingIgnoreCase(String lenderName);

    boolean existsByRequestNumber(String requestNumber);

    List<FundingRequest> findByCompanyId(Long companyId);

    List<FundingRequest> findByCompanyIdOrderByRequestDateDesc(Long companyId);

    Optional<FundingRequest> findByInvoiceId(Long invoiceId);

    boolean existsByInvoiceIdAndStatusIn(Long invoiceId, List<FundingRequestStatus> statuses);

    @EntityGraph(attributePaths = {"invoice", "company"})
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT fr FROM FundingRequest fr WHERE fr.id = :id")
    Optional<FundingRequest> findByIdForUpdate(@Param("id") Long id);
}