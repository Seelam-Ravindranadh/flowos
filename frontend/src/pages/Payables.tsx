import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle2,
  CreditCard,
  FileText,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { PageHeader } from '../components/ui/PageHeader';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { DataTable, type Column } from '../components/ui/DataTable';
import { StatusPill } from '../components/ui/Badge';
import { AiPill } from '../components/InsightCard';
import { fmtINR } from '../lib/format';

interface PayableItem {
  id: number;
  expenseNumber?: string;
  expenseName: string;
  vendorName?: string;
  amount: number;
  category: string;
  description?: string;
  expenseDate: string;
  status: string;
}

interface VendorOption {
  id: number;
  company?: string;
  vendorName?: string;
}

export function Payables() {
  const [payables, setPayables] = useState<PayableItem[]>([]);
  const [vendors, setVendors] = useState<VendorOption[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [actionId, setActionId] = useState<number | null>(null);
  const [search, setSearch] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [vendorId, setVendorId] = useState<number | ''>('');
  const [amount, setAmount] = useState<number | ''>('');
  const [category, setCategory] = useState('Raw Materials');
  const [expenseName, setExpenseName] = useState('');
  const [description, setDescription] = useState('');
  const [expenseDate, setExpenseDate] = useState(() => new Date().toISOString().split('T')[0]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [payRes, venRes] = await Promise.all([
        axiosClient.get<PayableItem[]>('/payables?companyId=1'),
        axiosClient.get<VendorOption[]>('/vendors').catch(() => ({ data: [] })),
      ]);
      setPayables(Array.isArray(payRes.data) ? payRes.data : []);
      setVendors(Array.isArray(venRes.data) ? venRes.data : []);
    } catch (err) {
      console.error('Failed to load payables:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateBill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !expenseName) return;

    try {
      setSubmitting(true);
      await axiosClient.post('/payables', {
        companyId: 1,
        vendorId: vendorId === '' ? null : vendorId,
        expenseName,
        amount: Number(amount),
        category,
        description: description.trim() !== '' ? description : expenseName,
        expenseDate,
      });
      setIsModalOpen(false);
      setExpenseName('');
      setAmount('');
      setDescription('');
      await fetchData();
    } catch (err: any) {
      const msg = err?.response?.data?.message ?? 'Failed to add bill.';
      alert(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprove = async (id: number) => {
    try {
      setActionId(id);
      await axiosClient.put(`/payables/${id}/approve`);
      await fetchData();
    } catch (err: any) {
      const msg = err?.response?.data?.message ?? 'Approval failed.';
      alert(msg);
    } finally {
      setActionId(null);
    }
  };

  const handlePayNow = async (id: number) => {
    if (!window.confirm('Execute payout and deduct this bill from your operating cash balance?')) {
      return;
    }
    try {
      setActionId(id);
      await axiosClient.put(`/payables/${id}/pay`);
      await fetchData();
    } catch (err: any) {
      const msg = err?.response?.data?.message ?? 'Payment settlement failed.';
      alert(msg);
    } finally {
      setActionId(null);
    }
  };

  const pendingTotal = payables
    .filter((p) => p.status !== 'PAID')
    .reduce((sum, p) => sum + (p.amount ?? 0), 0);

  const paidTotal = payables
    .filter((p) => p.status === 'PAID')
    .reduce((sum, p) => sum + (p.amount ?? 0), 0);

  const filtered = payables.filter((p) => {
    const q = search.toLowerCase();
    return (
      (p.expenseName ?? '').toLowerCase().includes(q) ||
      (p.vendorName ?? '').toLowerCase().includes(q) ||
      (p.category ?? '').toLowerCase().includes(q) ||
      (p.expenseNumber ?? '').toLowerCase().includes(q)
    );
  });

  const columns: Column<PayableItem>[] = [
    {
      key: 'desc',
      header: 'Bill / Expense',
      render: (r) => (
        <div>
          <div className="text-[12.5px] font-semibold text-white">{r.expenseName}</div>
          <div className="text-[11px] text-slate-400">
            {r.vendorName ?? 'Direct Supplier'} · {r.category}
            {r.expenseNumber ? ` · ${r.expenseNumber}` : ''}
          </div>
        </div>
      ),
    },
    {
      key: 'date',
      header: 'Bill Date',
      render: (r) => (
        <span className="text-[12px] text-slate-300">
          {r.expenseDate ? new Date(r.expenseDate).toLocaleDateString('en-IN') : 'Today'}
        </span>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      render: (r) => (
        <span className="font-display text-[13.5px] font-semibold tabular-nums text-white">
          {fmtINR(r.amount)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <StatusPill status={(r.status ?? 'PENDING').toLowerCase()} />,
    },
    {
      key: 'actions',
      header: 'Settlement',
      align: 'right',
      render: (r) => (
        <div className="flex items-center justify-end gap-2">
          {r.status === 'PENDING' && (
            <Button
              size="sm"
              variant="secondary"
              disabled={actionId === r.id}
              icon={<ShieldCheck size={13} />}
              onClick={() => handleApprove(r.id)}
            >
              Approve
            </Button>
          )}
          {r.status !== 'PAID' && (
            <Button
              size="sm"
              disabled={actionId === r.id}
              icon={<CreditCard size={13} />}
              onClick={() => handlePayNow(r.id)}
            >
              {actionId === r.id ? 'Paying...' : 'Pay Now'}
            </Button>
          )}
          {r.status === 'PAID' && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
              <CheckCircle2 size={13} /> Settled
            </span>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Accounts Payable"
        subtitle="Manage vendor bills, approval workflows, and atomic ledger disbursements"
        badge={<AiPill>Atomic Outflow Sync</AiPill>}
        actions={
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              icon={<RefreshCw size={13} className={loading ? 'animate-spin' : ''} />}
              onClick={fetchData}
            >
              Refresh
            </Button>
            <Button size="sm" icon={<Plus size={14} />} onClick={() => setIsModalOpen(true)}>
              Add Bill
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <div className="text-[11px] text-slate-400">Unpaid Payables</div>
          <div className="mt-1 font-display text-xl font-bold tabular-nums text-amber-400">
            {fmtINR(pendingTotal, { compact: true })}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-[11px] text-slate-400">Settled Outflows</div>
          <div className="mt-1 font-display text-xl font-bold tabular-nums text-emerald-400">
            {fmtINR(paidTotal, { compact: true })}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-[11px] text-slate-400">Total Bills Logged</div>
          <div className="mt-1 font-display text-xl font-bold tabular-nums">{payables.length}</div>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Vendor Bills & Operating Payables"
          subtitle={`${filtered.length} bills`}
          icon={<FileText size={16} />}
          action={
            <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5">
              <Search size={13} className="text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search vendor or bill…"
                className="w-48 bg-transparent text-[12px] outline-none placeholder:text-slate-400"
              />
            </div>
          }
        />
        <CardBody className="p-0">
          <DataTable columns={columns} rows={filtered} />
        </CardBody>
      </Card>

      {/* Add Bill Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md rounded-2xl border border-white/10 bg-slate-900 p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-white/5 pb-4">
                <h3 className="text-base font-bold text-white">Record Vendor Bill</h3>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-white/5"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleCreateBill} className="mt-4 space-y-4">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300">
                    Bill Title / Expense Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={expenseName}
                    onChange={(e) => setExpenseName(e.target.value)}
                    placeholder="e.g. Cotton Yarn Batch #402"
                    className="mt-1 block w-full rounded-xl border border-white/10 bg-slate-800 px-3 py-2 text-xs text-white outline-none focus:border-brand-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-300">Vendor</label>
                  <select
                    value={vendorId}
                    onChange={(e) => setVendorId(e.target.value ? Number(e.target.value) : '')}
                    className="mt-1 block w-full rounded-xl border border-white/10 bg-slate-800 px-3 py-2 text-xs text-white outline-none focus:border-brand-500"
                  >
                    <option value="">General / Direct Supplier</option>
                    {vendors.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.company ?? v.vendorName}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300">
                      Bill Amount (₹) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      required
                      value={amount}
                      onChange={(e) => setAmount(e.target.value ? Number(e.target.value) : '')}
                      placeholder="15000"
                      className="mt-1 block w-full rounded-xl border border-white/10 bg-slate-800 px-3 py-2 text-xs text-white outline-none focus:border-brand-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300">Category</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="mt-1 block w-full rounded-xl border border-white/10 bg-slate-800 px-3 py-2 text-xs text-white outline-none focus:border-brand-500"
                    >
                      <option value="Raw Materials">Raw Materials</option>
                      <option value="Logistics & Freight">Logistics & Freight</option>
                      <option value="Cloud & Software">Cloud & Software</option>
                      <option value="Utilities & Rent">Utilities & Rent</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-300">Bill Date</label>
                  <input
                    type="date"
                    required
                    value={expenseDate}
                    onChange={(e) => setExpenseDate(e.target.value)}
                    className="mt-1 block w-full rounded-xl border border-white/10 bg-slate-800 px-3 py-2 text-xs text-white outline-none focus:border-brand-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-300">Notes / Description</label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Optional invoice reference or delivery notes"
                    className="mt-1 block w-full rounded-xl border border-white/10 bg-slate-800 px-3 py-2 text-xs text-white outline-none focus:border-brand-500"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-white/5 pt-3">
                  <Button type="button" variant="secondary" size="sm" onClick={() => setIsModalOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" size="sm" disabled={submitting}>
                    {submitting ? 'Saving...' : 'Post Bill'}
                  </Button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default Payables;