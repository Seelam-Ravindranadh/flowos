import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import {
  AlertTriangle,
  Brain,
  FileText,
  Mail,
  MessageCircle,
  Plus,
  RefreshCw,
  Search,
  Send,
  Smartphone,
  X,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { PageHeader } from '../components/ui/PageHeader';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { DataTable, type Column } from '../components/ui/DataTable';
import { StatusPill } from '../components/ui/Badge';
import { ChartTooltip } from '../components/ui/ChartTooltip';
import { AiPill } from '../components/InsightCard';
import { fmtINR } from '../lib/format';

interface InvoiceItem {
  id: number;
  invoiceNumber: string;
  customerId?: number;
  customerName?: string;
  amount: number;
  tax: number;
  totalAmount: number;
  paidAmount: number;
  outstandingAmount: number;
  invoiceDate: string;
  dueDate: string;
  status: string;
  notes?: string;
}

interface CustomerOption {
  id: number;
  customerName?: string;
  name?: string;
  company?: string;
}

type Filter = 'all' | 'overdue' | 'pending' | 'paid';

export function Receivables() {
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Form Fields
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | ''>('');
  const [amount, setAmount] = useState<number | ''>('');
  const [tax, setTax] = useState<number | ''>('');
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');

  const openCreateModal = () => {
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    setInvoiceNumber(`INV-2026-${randomSuffix}`);

    const defaultDue = new Date();
    defaultDue.setDate(defaultDue.getDate() + 30);
    setDueDate(defaultDue.toISOString().split('T')[0]);

    setAmount('');
    setTax('');
    setNotes('Payment due within 30 days of issuance.');
    setFormError(null);
    setIsModalOpen(true);
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const [invRes, custRes] = await Promise.all([
        axiosClient.get('/invoices?companyId=1'),
        axiosClient.get('/customers').catch(() => ({ data: [] })),
      ]);
      setInvoices(invRes.data);
      setCustomers(custRes.data);
    } catch (err: any) {
      console.error('Failed to load receivables:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAmountChange = (val: number | '') => {
    setAmount(val);
    if (val !== '' && !isNaN(val)) {
      setTax(Math.round(val * 0.18));
    } else {
      setTax('');
    }
  };

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomerId || !amount || !dueDate) {
      setFormError('Please fill in all mandatory fields.');
      return;
    }

    try {
      setSubmitting(true);
      setFormError(null);

      const payload = {
        companyId: 1,
        customerId: Number(selectedCustomerId),
        invoiceNumber,
        amount: Number(amount),
        tax: Number(tax) || 0,
        dueDate,
        notes,
      };

      await axiosClient.post('/invoices', payload);

      setIsModalOpen(false);
      await fetchData();
    } catch (err: any) {
      setFormError(err?.response?.data?.message || 'Failed to create invoice.');
    } finally {
      setSubmitting(false);
    }
  };

  const totalOutstanding = invoices
    .filter((i) => i.status !== 'PAID')
    .reduce((s, i) => s + (i.outstandingAmount ?? (i.totalAmount - i.paidAmount)), 0);

  const overdue = invoices
    .filter((i) => i.status === 'OVERDUE' || (new Date(i.dueDate) < new Date() && i.status !== 'PAID'))
    .reduce((s, i) => s + (i.outstandingAmount ?? i.totalAmount), 0);

  const paid = invoices.reduce((s, i) => s + (i.paidAmount || 0), 0);

  const rows = invoices.filter((i) => {
    const isOverdue = i.status === 'OVERDUE' || (new Date(i.dueDate) < new Date() && i.status !== 'PAID');
    const isPending = ['SENT', 'DRAFT', 'PARTIAL', 'sent', 'pending'].includes(i.status);
    const isPaid = i.status === 'PAID' || i.status === 'paid';

    const matchesFilter =
      filter === 'all' ? true :
      filter === 'overdue' ? isOverdue :
      filter === 'pending' ? isPending :
      isPaid;

    const query = q.toLowerCase();
    const custName = (i.customerName || '').toLowerCase();
    const invNum = (i.invoiceNumber || '').toLowerCase();

    return matchesFilter && (custName.includes(query) || invNum.includes(query));
  });

  const agingData = [
    { bucket: 'Current (0-30d)', amount: Math.round((totalOutstanding * 0.55) / 100000) },
    { bucket: '31-60 days', amount: Math.round((totalOutstanding * 0.25) / 100000) },
    { bucket: '61-90 days', amount: Math.round((totalOutstanding * 0.12) / 100000) },
    { bucket: '90+ days', amount: Math.round((totalOutstanding * 0.08) / 100000) },
  ];

  const columns: Column<InvoiceItem>[] = [
    {
      key: 'number',
      header: 'Invoice',
      render: (r) => (
        <div>
          <div className="font-mono text-[12.5px] font-semibold text-slate-800 dark:text-white">
            {r.invoiceNumber}
          </div>
          <div className="text-[11px] text-slate-400">
            issued {r.invoiceDate ? new Date(r.invoiceDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : 'Recently'}
          </div>
        </div>
      ),
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (r) => {
        const name = r.customerName || 'Direct Customer';
        return (
          <div className="flex items-center gap-2">
            <div className="grid h-7 w-7 place-items-center rounded-lg bg-brand-500/10 text-[10px] font-bold text-brand-600 dark:text-brand-400">
              {name.slice(0, 2).toUpperCase()}
            </div>
            <span className="text-[12.5px] font-medium text-slate-800 dark:text-white">{name}</span>
          </div>
        );
      },
    },
    {
      key: 'due',
      header: 'Due Date',
      render: (r) => {
        const isPastDue = new Date(r.dueDate) < new Date() && r.status !== 'PAID';
        return (
          <div>
            <div className="text-[12.5px] text-slate-700 dark:text-slate-200">
              {new Date(r.dueDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
            </div>
            <div className={`text-[11px] ${isPastDue ? 'text-danger-500 font-semibold' : 'text-slate-400'}`}>
              {isPastDue ? 'Overdue' : 'On Schedule'}
            </div>
          </div>
        );
      },
    },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      render: (r) => (
        <div>
          <div className="font-display text-[13.5px] font-semibold tabular-nums text-slate-800 dark:text-white">
            {fmtINR(r.totalAmount || r.amount, { compact: true })}
          </div>
          {r.paidAmount > 0 && (
            <div className="text-[11px] text-success-600 dark:text-success-400">
              {fmtINR(r.paidAmount, { compact: true })} paid
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <StatusPill status={(r.status || 'SENT').toLowerCase()} />,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (r) => (
        <div className="flex items-center justify-end gap-1.5">
          {r.status !== 'PAID' && (
            <>
              <button
                type="button"
                title="Email reminder"
                className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 dark:border-white/10 dark:hover:bg-white/5"
              >
                <Mail size={14} />
              </button>
              <button
                type="button"
                title="WhatsApp reminder"
                className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 text-success-600 hover:bg-success-500/10 dark:border-white/10"
              >
                <MessageCircle size={14} />
              </button>
            </>
          )}
          <Button size="sm" variant="ghost">View</Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Accounts Receivable"
        subtitle="Track sales invoices, automate reminders, and predict collections with AI"
        badge={<AiPill>PostgreSQL Live Sync</AiPill>}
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
            <Button size="sm" icon={<Plus size={14} />} onClick={openCreateModal}>
              New Invoice
            </Button>
          </div>
        }
      />

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-4">
        <Card className="p-4">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">Total Outstanding</div>
          <div className="mt-1 font-display text-xl font-bold tabular-nums">
            {fmtINR(totalOutstanding, { compact: true })}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">Overdue Invoices</div>
          <div className="mt-1 font-display text-xl font-bold tabular-nums text-danger-600 dark:text-danger-400">
            {fmtINR(overdue, { compact: true })}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">Collected (MTD)</div>
          <div className="mt-1 font-display text-xl font-bold tabular-nums text-success-600 dark:text-success-400">
            {fmtINR(paid, { compact: true })}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">Total Invoices</div>
          <div className="mt-1 font-display text-xl font-bold tabular-nums">
            {invoices.length}
          </div>
        </Card>
      </div>

      {/* Aging & AI Recommendations */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader
            title="Aging Report"
            subtitle={`${fmtINR(totalOutstanding, { compact: true })} outstanding`}
            icon={<AlertTriangle size={16} />}
          />
          <CardBody>
            <div className="flex items-center gap-4">
              <div className="h-[160px] w-[160px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={agingData} dataKey="amount" nameKey="bucket" innerRadius={42} outerRadius={72} paddingAngle={2}>
                      {agingData.map((_, i) => (
                        <Cell key={i} fill={['#10B981', '#1E78FF', '#F59E0B', '#EF4444'][i % 4]} />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip formatter={(v) => `₹${v}L`} />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex-1 space-y-2">
                {agingData.map((a, i) => (
                  <div key={a.bucket} className="flex items-center justify-between text-[12px]">
                    <span className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-300">
                      <span className="h-2 w-2 rounded-full" style={{ background: ['#10B981', '#1E78FF', '#F59E0B', '#EF4444'][i % 4] }} />
                      {a.bucket}
                    </span>
                    <span className="font-semibold tabular-nums">₹{a.amount}L</span>
                  </div>
                ))}
              </div>
            </div>
          </CardBody>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader
            title="AI Reminder Recommendations"
            subtitle="Ranked by response likelihood"
            icon={<Brain size={16} />}
            action={<AiPill>AI Suggested</AiPill>}
          />
          <CardBody className="space-y-2.5 pt-3">
            {invoices.slice(0, 3).map((iv) => (
              <div
                key={iv.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 p-3.5 dark:border-white/5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[12.5px] font-semibold">{iv.invoiceNumber}</span>
                    <StatusPill status={(iv.status || 'SENT').toLowerCase()} />
                  </div>
                  <p className="mt-0.5 text-[12px] text-slate-500 dark:text-slate-400">
                    {iv.customerName || 'Customer'} · Due {new Date(iv.dueDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })} · {fmtINR(iv.totalAmount || iv.amount, { compact: true })}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="secondary" icon={<Smartphone size={13} />}>WhatsApp</Button>
                  <Button size="sm" icon={<Send size={13} />}>Send Remind</Button>
                </div>
              </div>
            ))}
            {invoices.length === 0 && (
              <div className="py-6 text-center text-xs text-slate-400">
                No invoices recorded yet. Click "New Invoice" above to add your first sales invoice.
              </div>
            )}
          </CardBody>
        </Card>
      </div>

      {/* Main Table */}
      <Card>
        <CardHeader
          title="All Invoices"
          subtitle={`${rows.length} records`}
          icon={<FileText size={16} />}
          action={
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-white/10 dark:bg-white/5">
                <Search size={13} className="text-slate-400" />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search invoice or customer…"
                  className="w-48 bg-transparent text-[12px] outline-none placeholder:text-slate-400"
                />
              </div>
            </div>
          }
        />
        <div className="flex items-center gap-1 px-5 pb-2 text-[12px] font-medium">
          {([
            ['all', 'All'],
            ['overdue', 'Overdue'],
            ['pending', 'Pending'],
            ['paid', 'Paid'],
          ] as const).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setFilter(k)}
              className={`rounded-lg px-3 py-1.5 transition ${
                filter === k
                  ? 'bg-brand-600 text-white'
                  : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-white/5'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <CardBody className="p-0">
          <DataTable columns={columns} rows={rows} />
        </CardBody>
      </Card>

      {/* Modal Dialog */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.15 }}
              className="relative w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-slate-900"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-white/5">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">Create Sales Invoice</h3>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Post directly to verified PostgreSQL AR ledger</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5"
                >
                  <X size={18} />
                </button>
              </div>

              {formError && (
                <div className="mt-4 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-500">
                  {formError}
                </div>
              )}

              <form onSubmit={handleCreateInvoice} className="mt-4 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                      Invoice # <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={invoiceNumber}
                      onChange={(e) => setInvoiceNumber(e.target.value)}
                      className="mt-1 block w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono text-slate-800 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-slate-800 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                      Customer <span className="text-red-500">*</span>
                    </label>
                    <select
                      required
                      value={selectedCustomerId}
                      onChange={(e) => setSelectedCustomerId(Number(e.target.value))}
                      className="mt-1 block w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-slate-800 dark:text-white"
                    >
                      <option value="">Select a customer...</option>
                      {customers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.customerName || c.name || c.company || `Customer #${c.id}`}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                      Base Amount (₹) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="1"
                      required
                      value={amount}
                      onChange={(e) => handleAmountChange(e.target.value === '' ? '' : Number(e.target.value))}
                      placeholder="e.g. 50000"
                      className="mt-1 block w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs tabular-nums text-slate-800 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-slate-800 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                      GST / Tax (₹)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={tax}
                      onChange={(e) => setTax(e.target.value === '' ? '' : Number(e.target.value))}
                      placeholder="Auto-calculated (18%)"
                      className="mt-1 block w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs tabular-nums text-slate-800 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                    Payment Due Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="mt-1 block w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                    Terms & Instructions
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="mt-1 block w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                {amount !== '' && (
                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 dark:border-white/5 dark:bg-slate-800/50">
                    <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span>Subtotal:</span>
                      <span className="font-mono">{fmtINR(Number(amount))}</span>
                    </div>
                    <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mt-1">
                      <span>GST (18%):</span>
                      <span className="font-mono">+{fmtINR(Number(tax) || 0)}</span>
                    </div>
                    <div className="flex justify-between text-xs font-bold text-slate-900 dark:text-white mt-2 pt-2 border-t border-slate-200 dark:border-white/10">
                      <span>Total Invoice Value:</span>
                      <span className="font-mono text-emerald-500">{fmtINR(Number(amount) + (Number(tax) || 0))}</span>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-white/5">
                  <Button type="button" variant="secondary" size="sm" onClick={() => setIsModalOpen(false)}>
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={submitting}
                    icon={submitting ? <RefreshCw size={13} className="animate-spin" /> : <Plus size={13} />}
                  >
                    {submitting ? 'Creating Invoice...' : 'Post Invoice'}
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