import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Building2,
  Mail,
  MapPin,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Users,
  X,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { PageHeader } from '../components/ui/PageHeader';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { DataTable, type Column } from '../components/ui/DataTable';
import { StatusPill } from '../components/ui/Badge';
import { AiPill } from '../components/InsightCard';

interface CustomerItem {
  id: number;
  customerName: string;
  email: string;
  phone: string;
  company: string;
  address?: string;
  gstNumber?: string;
  status: string;
}

export function Customers() {
  const [customers, setCustomers] = useState<CustomerItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Form Fields
  const [customerName, setCustomerName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [address, setAddress] = useState('');
  const [gstNumber, setGstNumber] = useState('');

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const res = await axiosClient.get<CustomerItem[]>('/customers');
      setCustomers(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Failed to load customers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const openModal = () => {
    setCustomerName('');
    setEmail('');
    setPhone('');
    setCompany('');
    setAddress('');
    setGstNumber('');
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName || !email || !phone || !company) {
      setFormError('Please fill in all mandatory fields.');
      return;
    }

    try {
      setSubmitting(true);
      setFormError(null);
      await axiosClient.post('/customers', {
        customerName,
        email,
        phone,
        company,
        address,
        gstNumber: gstNumber.toUpperCase(),
      });
      setIsModalOpen(false);
      await fetchCustomers();
    } catch (err: any) {
      setFormError(err?.response?.data?.message || 'Failed to create customer.');
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = customers.filter((c) => {
    const q = search.toLowerCase();
    return (
      (c.customerName || '').toLowerCase().includes(q) ||
      (c.company || '').toLowerCase().includes(q) ||
      (c.email || '').toLowerCase().includes(q) ||
      (c.gstNumber || '').toLowerCase().includes(q)
    );
  });

  const columns: Column<CustomerItem>[] = [
    {
      key: 'name',
      header: 'Customer / Organization',
      render: (r) => (
        <div className="flex items-center gap-2.5">
          <div className="grid h-8 w-8 place-items-center rounded-lg bg-brand-500/10 text-xs font-bold text-brand-400">
            {(r.company || r.customerName || 'CU').slice(0, 2).toUpperCase()}
          </div>
          <div>
            <div className="text-[12.5px] font-semibold text-slate-800 dark:text-white">
              {r.company || r.customerName}
            </div>
            <div className="text-[11px] text-slate-400">Contact: {r.customerName}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'contact',
      header: 'Contact Details',
      render: (r) => (
        <div className="space-y-0.5 text-[11.5px]">
          <div className="flex items-center gap-1.5 text-slate-300">
            <Mail size={12} className="text-slate-400" />
            {r.email}
          </div>
          <div className="flex items-center gap-1.5 text-slate-400">
            <Phone size={12} />
            {r.phone}
          </div>
        </div>
      ),
    },
    {
      key: 'gst',
      header: 'GSTIN',
      render: (r) => (
        <span className="font-mono text-[12px] text-slate-300">
          {r.gstNumber || 'Unregistered'}
        </span>
      ),
    },
    {
      key: 'location',
      header: 'Location',
      render: (r) => (
        <span className="inline-flex items-center gap-1 text-[12px] text-slate-400">
          <MapPin size={12} />
          {r.address || 'India'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <StatusPill status={(r.status || 'ACTIVE').toLowerCase()} />,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customer Directory"
        subtitle="Manage corporate buyers, GST profiles, and accounts receivable counterparties"
        badge={<AiPill>PostgreSQL Live Sync</AiPill>}
        actions={
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              icon={<RefreshCw size={13} className={loading ? 'animate-spin' : ''} />}
              onClick={fetchCustomers}
            >
              Refresh
            </Button>
            <Button size="sm" icon={<Plus size={14} />} onClick={openModal}>
              New Customer
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <div className="text-[11px] text-slate-400">Total Registered Customers</div>
          <div className="mt-1 font-display text-xl font-bold tabular-nums">{customers.length}</div>
        </Card>
        <Card className="p-4">
          <div className="text-[11px] text-slate-400">Active Accounts</div>
          <div className="mt-1 font-display text-xl font-bold tabular-nums text-emerald-400">
            {customers.filter((c) => (c.status || 'ACTIVE') === 'ACTIVE').length}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-[11px] text-slate-400">GST-Verified Buyers</div>
          <div className="mt-1 font-display text-xl font-bold tabular-nums text-brand-400">
            {customers.filter((c) => Boolean(c.gstNumber)).length}
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="All Customers"
          subtitle={`${filtered.length} counterparties`}
          icon={<Users size={16} />}
          action={
            <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5">
              <Search size={13} className="text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, company, GSTIN…"
                className="w-52 bg-transparent text-[12px] outline-none placeholder:text-slate-400"
              />
            </div>
          }
        />
        <CardBody className="p-0">
          <DataTable columns={columns} rows={filtered} />
        </CardBody>
      </Card>

      {/* New Customer Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-lg rounded-2xl border border-white/10 bg-slate-900 p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-white/5 pb-4">
                <div>
                  <h3 className="text-base font-bold text-white">Add Corporate Customer</h3>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Persist buyer profile directly to PostgreSQL
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-white/5"
                >
                  <X size={18} />
                </button>
              </div>

              {formError && (
                <div className="mt-4 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-400">
                  {formError}
                </div>
              )}

              <form onSubmit={handleCreateCustomer} className="mt-4 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300">
                      Contact Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g. SaiManoj"
                      className="mt-1 block w-full rounded-xl border border-white/10 bg-slate-800 px-3 py-2 text-xs text-white outline-none focus:border-brand-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300">
                      Company Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="e.g. SMD Technologies"
                      className="mt-1 block w-full rounded-xl border border-white/10 bg-slate-800 px-3 py-2 text-xs text-white outline-none focus:border-brand-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300">
                      Email <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="accounts@company.com"
                      className="mt-1 block w-full rounded-xl border border-white/10 bg-slate-800 px-3 py-2 text-xs text-white outline-none focus:border-brand-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300">
                      Phone <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="9876543210"
                      className="mt-1 block w-full rounded-xl border border-white/10 bg-slate-800 px-3 py-2 text-xs text-white outline-none focus:border-brand-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300">
                      GST Number (GSTIN)
                    </label>
                    <input
                      type="text"
                      maxLength={15}
                      value={gstNumber}
                      onChange={(e) => setGstNumber(e.target.value)}
                      placeholder="29ABCDJ2234F1Z5"
                      className="mt-1 block w-full rounded-xl border border-white/10 bg-slate-800 px-3 py-2 font-mono text-xs uppercase text-white outline-none focus:border-brand-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300">
                      City / Address
                    </label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Hyderabad, Telangana"
                      className="mt-1 block w-full rounded-xl border border-white/10 bg-slate-800 px-3 py-2 text-xs text-white outline-none focus:border-brand-500"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-white/5 pt-3">
                  <Button type="button" variant="secondary" size="sm" onClick={() => setIsModalOpen(false)}>
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={submitting}
                    icon={submitting ? <RefreshCw size={13} className="animate-spin" /> : <Building2 size={13} />}
                  >
                    {submitting ? 'Saving...' : 'Save Customer'}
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

export default Customers;