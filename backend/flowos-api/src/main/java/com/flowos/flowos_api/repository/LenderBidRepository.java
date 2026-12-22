package com.flowos.flowos_api.repository;

import com.flowos.flowos_api.entity.LenderBid;
import com.flowos.flowos_api.enums.BidStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface LenderBidRepository extends JpaRepository<LenderBid, Long> {

    List<LenderBid> findByFundingRequestId(Long fundingRequestId);

    Optional<LenderBid> findByIdAndFundingRequestId(Long bidId, Long fundingRequestId);

    @Modifying(flushAutomatically = true)
    @Query("UPDATE LenderBid b SET b.status = :rejectedStatus " +
            "WHERE b.fundingRequest.id = :requestId " +
            "AND b.id <> :acceptedBidId " +
            "AND b.status = :submittedStatus")
    int rejectCompetingBids(@Param("requestId") Long requestId,
                            @Param("acceptedBidId") Long acceptedBidId,
                            @Param("submittedStatus") BidStatus submittedStatus,
                            @Param("rejectedStatus") BidStatus rejectedStatus);
}