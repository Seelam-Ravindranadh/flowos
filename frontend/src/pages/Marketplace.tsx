import React, { useEffect, useState } from 'react';
import axiosClient from '../api/axiosClient';
import { fmtINR } from '../lib/format';
import {
  Building2,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  Plus,
  RefreshCw,
  Sparkles,
  TrendingUp,
  X,
  AlertCircle,
} from 'lucide-react';

interface LenderBid {
  id: number;
  bidNumber: string;
  fundingRequestId: number;
  lenderName: string;
  advanceAmount: number;
  discountRate: number;
  platformFee: number;
  netDisbursement: number;
  status: 'SUBMITTED' | 'ACCEPTED' | 'REJECTED';
  bidDate: string;
  notes?: string;
}

interface FundingRequest {
  id: number;
  requestNumber: string;
  companyId: number;
  companyName: string;
  invoiceId: number;
  invoiceNumber: string;
  invoiceTotalAmount: number;
  invoiceOutstandingAmount: number;
  requestedAmount: number;
  approvedAmount?: number;
  interestRate?: number;
  lenderName?: string;
  requestDate: string;
  status: 'OPEN_FOR_BIDS' | 'BIDS_RECEIVED' | 'FUNDED' | 'CLOSED' | 'REJECTED' | 'CANCELLED';
  notes?: string;
  bids: LenderBid[];
}

interface UnpaidInvoice {
  id: number;
  invoiceNumber: string;
  customerName: string;
  totalAmount: number;
  outstandingAmount: number;
  dueDate: string;
  status: string;
}

interface BidSettlementBanner {
  lenderName: string;
  requestNumber: string;
  netDisbursementCredited: number;
  updatedCashBalance: number;
  paymentReference: string;
}

export const Marketplace: React.FC = () => {
  const [requests, setRequests] = useState<FundingRequest[]>([]);
  const [invoices, setInvoices] = useState<UnpaidInvoice[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedRequest, setSelectedRequest] = useState<FundingRequest | null>(null);
  const [actionLoading, setActionLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [settlementBanner, setSettlementBanner] = useState<BidSettlementBanner | null>(null);

  // Modal State for Listing an Invoice
  const [showListModal, setShowListModal] = useState<boolean>(false);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<number | ''>('');
  const [requestedAmount, setRequestedAmount] = useState<number | ''>('');
  const [notes, setNotes] = useState<string>('');

  const fetchMarketplaceData = async () => {
    try {
      setLoading(true);
      setErrorMessage(null);

      const [reqRes, invRes] = await Promise.all([
        axiosClient.get<FundingRequest[]>('/funding-requests?companyId=1'),
        axiosClient.get<UnpaidInvoice[]>('/invoices?companyId=1'),
      ]);

      setRequests(reqRes.data);
      setInvoices(invRes.data.filter((inv) => inv.outstandingAmount > 0));

      if (selectedRequest) {
        const updated = reqRes.data.find((r) => r.id === selectedRequest.id);
        if (updated) {
          setSelectedRequest(updated);
        }
      } else if (reqRes.data.length > 0) {
        setSelectedRequest(reqRes.data[0]);
      }
    } catch (err: any) {
      setErrorMessage(err?.response?.data?.message || 'Failed to fetch marketplace data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMarketplaceData();
  }, []);

  const handleCreateListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoiceId || !requestedAmount) return;

    try {
      setActionLoading(true);
      setErrorMessage(null);
      await axiosClient.post('/funding-requests', {
        companyId: 1,
        invoiceId: selectedInvoiceId,
        requestedAmount: Number(requestedAmount),
        notes: notes || 'Working capital liquidity request',
      });

      setShowListModal(false);
      setSelectedInvoiceId('');
      setRequestedAmount('');
      setNotes('');
      await fetchMarketplaceData();
    } catch (err: any) {
      setErrorMessage(err?.response?.data?.message || 'Error listing invoice on marketplace');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAcceptBid = async (fundingRequestId: number, bidId: number) => {
    if (!window.confirm('Accepting this bid will atomically execute the payout and credit your cash ledger. Proceed?')) {
      return;
    }

    try {
      setActionLoading(true);
      setErrorMessage(null);
      const res = await axiosClient.post<BidSettlementBanner>(
        `/funding-requests/${fundingRequestId}/bids/${bidId}/accept`
      );
      setSettlementBanner(res.data);
      await fetchMarketplaceData();
    } catch (err: any) {
      setErrorMessage(err?.response?.data?.message || 'Failed to accept bid. Transaction rolled back.');
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'OPEN_FOR_BIDS':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">Open For Bids</span>;
      case 'BIDS_RECEIVED':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">Bids Received</span>;
      case 'FUNDED':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">Funded</span>;
      default:
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">{status}</span>;
    }
  };

  return (
    <div className="space-y-6 p-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Invoice Financing Marketplace</h1>
          <p className="text-sm text-gray-500">
            Convert unpaid corporate invoices into immediate cash with competitive bank & NBFC bidding.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchMarketplaceData}
            className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm rounded-lg text-gray-700 bg-white hover:bg-gray-50 transition"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={() => setShowListModal(true)}
            className="inline-flex items-center px-4 py-2 bg-indigo-600 border border-transparent shadow-sm text-sm font-medium rounded-lg text-white hover:bg-indigo-700 transition"
          >
            <Plus className="h-4 w-4 mr-2" />
            List Invoice for Financing
          </button>
        </div>
      </div>

      {/* Atomic Settlement Confirmation Banner */}
      {settlementBanner && (
        <div className="rounded-xl bg-emerald-50 p-4 border border-emerald-200 text-emerald-900 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 mt-0.5 shrink-0" />
            <div className="text-sm">
              <p className="font-bold">
                Disbursement Settled · {fmtINR(settlementBanner.netDisbursementCredited)} Credited to Cash Ledger
              </p>
              <p className="text-xs text-emerald-700 mt-0.5">
                Accepted offer from <span className="font-semibold">{settlementBanner.lenderName}</span> for{' '}
                <span className="font-mono">{settlementBanner.requestNumber}</span> (Ref:{' '}
                <span className="font-mono">{settlementBanner.paymentReference}</span>). Updated Cash Balance:{' '}
                <span className="font-bold">{fmtINR(settlementBanner.updatedCashBalance)}</span>.
              </p>
            </div>
          </div>
          <button
            onClick={() => setSettlementBanner(null)}
            className="text-emerald-600 hover:text-emerald-800 text-xs font-semibold shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Error Notice */}
      {errorMessage && (
        <div className="rounded-lg bg-red-50 p-4 border border-red-200 text-red-700 flex items-center">
          <AlertCircle className="h-5 w-5 mr-3 shrink-0" />
          <span className="text-sm font-medium">{errorMessage}</span>
        </div>
      )}

      {/* Marketplace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Active Financing Listings */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-lg font-semibold text-gray-900 flex items-center">
            <Building2 className="h-5 w-5 mr-2 text-indigo-600" />
            Financing Requests ({requests.length})
          </h2>

          {loading ? (
            <div className="flex h-64 items-center justify-center bg-white rounded-xl border border-gray-200">
              <RefreshCw className="h-6 w-6 animate-spin text-indigo-600" />
              <span className="ml-2 text-sm text-gray-500">Loading live marketplace auctions...</span>
            </div>
          ) : requests.length === 0 ? (
            <div className="bg-white rounded-xl border border-dashed border-gray-300 p-8 text-center">
              <FileText className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No active financing requests</h3>
              <p className="mt-1 text-sm text-gray-500">
                List an unpaid invoice to receive competitive working capital offers from partner lenders.
              </p>
              <button
                onClick={() => setShowListModal(true)}
                className="mt-4 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-lg text-indigo-700 bg-indigo-50 hover:bg-indigo-100"
              >
                List Invoice Now
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {requests.map((request) => (
                <div
                  key={request.id}
                  onClick={() => setSelectedRequest(request)}
                  className={`bg-white rounded-xl border p-5 shadow-sm cursor-pointer transition hover:border-indigo-300 hover:shadow-md ${
                    selectedRequest?.id === request.id ? 'border-indigo-600 ring-1 ring-indigo-600' : 'border-gray-200'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-bold text-gray-900">{request.requestNumber}</span>
                        {getStatusBadge(request.status)}
                      </div>
                      <p className="mt-1 text-xs text-gray-500">
                        Linked Invoice: <span className="font-semibold text-gray-700">{request.invoiceNumber}</span>
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-gray-500">Requested Advance</p>
                      <p className="text-base font-bold text-gray-900">{fmtINR(request.requestedAmount)}</p>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                    <span className="flex items-center">
                      <Clock className="h-3.5 w-3.5 mr-1" />
                      Listed {request.requestDate}
                    </span>
                    <span className="flex items-center font-medium text-indigo-600">
                      {request.bids?.length || 0} Lender Offers Received
                      <ChevronRight className="h-4 w-4 ml-1" />
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Competitive Bids for Selected Request */}
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-900 flex items-center">
            <Sparkles className="h-5 w-5 mr-2 text-indigo-600" />
            Bid Review Panel
          </h2>

          {!selectedRequest ? (
            <div className="bg-white rounded-xl border border-gray-200 p-6 text-center text-gray-500 text-sm">
              Select a financing request on the left to inspect submitted lender bids.
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm space-y-4">
              <div className="border-b border-gray-100 pb-3">
                <span className="text-xs font-mono font-bold text-indigo-600">{selectedRequest.requestNumber}</span>
                <h3 className="text-sm font-semibold text-gray-900 mt-1">
                  Invoice {selectedRequest.invoiceNumber}
                </h3>
                <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-gray-600 bg-gray-50 p-2.5 rounded-lg">
                  <div>
                    <span className="text-gray-400 block">Total Face Value</span>
                    <span className="font-semibold">{fmtINR(selectedRequest.invoiceTotalAmount)}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 block">Outstanding</span>
                    <span className="font-semibold text-amber-600">{fmtINR(selectedRequest.invoiceOutstandingAmount)}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Submitted Offers ({selectedRequest.bids?.length || 0})
                </h4>

                {!selectedRequest.bids || selectedRequest.bids.length === 0 ? (
                  <p className="text-xs text-gray-500 italic py-2">
                    Awaiting institution bids from HDFC Bank, Bajaj Finserv, and partner NBFCs...
                  </p>
                ) : (
                  selectedRequest.bids.map((bid) => (
                    <div
                      key={bid.id}
                      className={`p-4 rounded-xl border transition ${
                        bid.status === 'ACCEPTED'
                          ? 'border-emerald-300 bg-emerald-50/50'
                          : 'border-gray-200 bg-white hover:border-indigo-200'
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="text-sm font-bold text-gray-900">{bid.lenderName}</p>
                          <p className="text-xs text-indigo-600 font-semibold mt-0.5">
                            {bid.discountRate}% APR Discount Rate
                          </p>
                        </div>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          bid.status === 'ACCEPTED' ? 'bg-emerald-100 text-emerald-800' :
                          bid.status === 'REJECTED' ? 'bg-gray-100 text-gray-500' : 'bg-blue-100 text-blue-800'
                        }`}>
                          {bid.status}
                        </span>
                      </div>

                      {/* Fee Breakdown */}
                      <div className="mt-3 pt-2 border-t border-gray-100 space-y-1 text-xs text-gray-600">
                        <div className="flex justify-between">
                          <span>Gross Advance:</span>
                          <span className="font-medium text-gray-800">{fmtINR(bid.advanceAmount)}</span>
                        </div>
                        <div className="flex justify-between text-gray-500">
                          <span>Platform Fee (0.5%):</span>
                          <span>- {fmtINR(bid.platformFee)}</span>
                        </div>
                        <div className="flex justify-between font-bold text-gray-900 pt-1 border-t border-dashed">
                          <span>Net Disbursed:</span>
                          <span className="text-emerald-600">{fmtINR(bid.netDisbursement)}</span>
                        </div>
                      </div>

                      {/* Acceptance Action */}
                      {selectedRequest.status !== 'FUNDED' && bid.status === 'SUBMITTED' && (
                        <button
                          disabled={actionLoading}
                          onClick={() => handleAcceptBid(selectedRequest.id, bid.id)}
                          className="mt-3 w-full inline-flex items-center justify-center px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-sm transition disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                          Accept Offer & Disburse Funds
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal: List Invoice for Financing */}
      {showListModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl relative">
            <button
              onClick={() => setShowListModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
            >
              <X className="h-5 w-5" />
            </button>

            <h3 className="text-lg font-bold text-gray-900 flex items-center">
              <TrendingUp className="h-5 w-5 mr-2 text-indigo-600" />
              List Invoice for Working Capital
            </h3>
            <p className="mt-1 text-xs text-gray-500">
              Approved corporate invoices qualify for immediate up-front financing with automated platform reconciliation.
            </p>

            <form onSubmit={handleCreateListing} className="mt-5 space-y-4">
              {/* Select Eligible Invoice */}
              <div>
                <label className="block text-xs font-semibold text-gray-700">Eligible Invoice</label>
                <select
                  value={selectedInvoiceId}
                  onChange={(e) => {
                    const id = Number(e.target.value);
                    setSelectedInvoiceId(id);
                    const inv = invoices.find((i) => i.id === id);
                    if (inv) {
                      setRequestedAmount(inv.outstandingAmount);
                    }
                  }}
                  required
                  className="mt-1 block w-full rounded-lg border border-gray-300 py-2 px-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="">Select an invoice to finance...</option>
                  {invoices.map((inv) => (
                    <option key={inv.id} value={inv.id}>
                      {inv.invoiceNumber} - {inv.customerName} ({fmtINR(inv.outstandingAmount)})
                    </option>
                  ))}
                </select>
              </div>

              {/* Requested Advance Amount */}
              <div>
                <label className="block text-xs font-semibold text-gray-700">Requested Advance Amount (₹)</label>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  required
                  value={requestedAmount}
                  onChange={(e) => setRequestedAmount(Number(e.target.value))}
                  placeholder="e.g. 25000"
                  className="mt-1 block w-full rounded-lg border border-gray-300 py-2 px-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
                <span className="text-[11px] text-gray-400 mt-1 block">
                  Typically 80% to 90% of the invoice face value.
                </span>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-semibold text-gray-700">Listing Notes</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Provide context on delivery / fulfillment..."
                  className="mt-1 block w-full rounded-lg border border-gray-300 py-2 px-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              {/* Buttons */}
              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowListModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold shadow-sm disabled:opacity-50"
                >
                  {actionLoading ? 'Listing...' : 'Publish to Marketplace'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Marketplace;