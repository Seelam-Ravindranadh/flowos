import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Building,
  Mail,
  MapPin,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Tag,
  Truck,
  X,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { PageHeader } from '../components/ui/PageHeader';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { DataTable, type Column } from '../components/ui/DataTable';
import { StatusPill } from '../components/ui/Badge';
import { AiPill } from '../components/InsightCard';

interface VendorItem {
  id: number;
  vendorName: string;
  email: string;
  phone: string;
  company: string;
  category?: string;
  address?: string;
  gstNumber?: string;
  status: string;
}

const VENDOR_CATEGORIES = [
  { value: 'CONSULTING', label: 'Consulting & Professional Services' },
  { value: 'SOFTWARE', label: 'Software & Cloud' },
  { value: 'HARDWARE', label: 'Hardware & Equipment' },
  { value: 'IT', label: 'IT Infrastructure' },
  { value: 'TRANSPORT', label: 'Transport & Logistics' },
  { value: 'OFFICE_SUPPLIES', label: 'Office Supplies' },
  { value: 'MARKETING', label: 'Marketing & Advertising' },
  { value: 'FINANCE', label: 'Finance & Accounting' },
  { value: 'LEGAL', label: 'Legal & Compliance' },
  { value: 'OTHER', label: 'Other / General' },
];

export function Vendors() {
  const [vendors, setVendors] = useState<VendorItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Form Fields
  const [vendorName, setVendorName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [category, setCategory] = useState('CONSULTING');
  const [address, setAddress] = useState('');
  const [gstNumber, setGstNumber] = useState('');

  const fetchVendors = async () => {
    try {
      setLoading(true);
      const res = await axiosClient.get<VendorItem[]>('/vendors');
      setVendors(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Failed to load vendors:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVendors();
  }, []);

  const openModal = () => {
    setVendorName('');
    setEmail('');
    setPhone('');
    setCompany('');
    setCategory('CONSULTING');
    setAddress('');
    setGstNumber('');
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleCreateVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vendorName || !email || !phone || !company) {
      setFormError('Please fill in all mandatory vendor fields.');
      return;
    }

    try {
      setSubmitting(true);
      setFormError(null);
      await axiosClient.post('/vendors', {
        vendorName,
        email,
        phone,
        company,
        category,
        address,
        gstNumber: gstNumber.toUpperCase(),
      });
      setIsModalOpen(false);
      await fetchVendors();
    } catch (err: any) {
      const msg = err?.response?.data?.message ?? 'Failed to register vendor.';
      setFormError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const formatCategoryLabel = (cat?: string) => {
    if (!cat) return 'General';
    const found = VENDOR_CATEGORIES.find((c) => c.value === cat);
    return found ? found.label : cat.replace(/_/g, ' ');
  };

  const filtered = vendors.filter((v) => {
    const q = search.toLowerCase();
    return (
      (v.vendorName ?? '').toLowerCase().includes(q) ||
      (v.company ?? '').toLowerCase().includes(q) ||
      (v.category ?? '').toLowerCase().includes(q) ||
      (v.gstNumber ?? '').toLowerCase().includes(q)
    );
  });

  const columns: Column<VendorItem>[] = [
    {
      key: 'vendor',
      header: 'Supplier / Organization',
      render: (r) => (
        <div className="flex items-center gap-2.5">
          <div className="grid h-8 w-8 place-items-center rounded-lg bg-amber-500/10 text-xs font-bold text-amber-400">
            {(r.company ?? r.vendorName ?? 'VN').slice(0, 2).toUpperCase()}
          </div>
          <div>
            <div className="text-[12.5px] font-semibold text-slate-800 dark:text-white">
              {r.company ?? r.vendorName}
            </div>
            <div className="text-[11px] text-slate-400">Contact: {r.vendorName}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (r) => (
        <span className="inline-flex items-center gap-1 rounded-md bg-white/5 px-2 py-0.5 text-[11px] text-slate-300">
          <Tag size={11} className="text-brand-400" />
          {formatCategoryLabel(r.category)}
        </span>
      ),
    },
    {
      key: 'contact',
      header: 'Contact Info',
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
      render: (r) => <StatusPill status={(r.status ?? 'ACTIVE').toLowerCase()} />,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Vendor & Supplier Directory"
        subtitle="Manage approved suppliers, procurement categories, and GST compliance"
        badge={<AiPill>PostgreSQL Live Sync</AiPill>}
        actions={
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              icon={<RefreshCw size={13} className={loading ? 'animate-spin' : ''} />}
              onClick={fetchVendors}
            >
              Refresh
            </Button>
            <Button size="sm" icon={<Plus size={14} />} onClick={openModal}>
              New Vendor
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <div className="text-[11px] text-slate-400">Registered Vendors</div>
          <div className="mt-1 font-display text-xl font-bold tabular-nums">{vendors.length}</div>
        </Card>
        <Card className="p-4">
          <div className="text-[11px] text-slate-400">Active Suppliers</div>
          <div className="mt-1 font-display text-xl font-bold tabular-nums text-emerald-400">
            {vendors.filter((v) => (v.status ?? 'ACTIVE') === 'ACTIVE').length}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-[11px] text-slate-400">ITC-Eligible (GST Registered)</div>
          <div className="mt-1 font-display text-xl font-bold tabular-nums text-brand-400">
            {vendors.filter((v) => Boolean(v.gstNumber)).length}
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Approved Vendors"
          subtitle={`${filtered.length} suppliers`}
          icon={<Truck size={16} />}
          action={
            <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5">
              <Search size={13} className="text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search vendor, category, GSTIN…"
                className="w-52 bg-transparent text-[12px] outline-none placeholder:text-slate-400"
              />
            </div>
          }
        />
        <CardBody className="p-0">
          <DataTable columns={columns} rows={filtered} />
        </CardBody>
      </Card>

      {/* New Vendor Modal */}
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
                  <h3 className="text-base font-bold text-white">Onboard New Supplier</h3>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Add vendor to Accounts Payable & Procurement ledger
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

              <form onSubmit={handleCreateVendor} className="mt-4 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300">
                      Contact Person <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={vendorName}
                      onChange={(e) => setVendorName(e.target.value)}
                      placeholder="e.g. Raghav"
                      className="mt-1 block w-full rounded-xl border border-white/10 bg-slate-800 px-3 py-2 text-xs text-white outline-none focus:border-brand-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300">
                      Vendor Company <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="e.g. NewOrigin"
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
                      placeholder="raghav@neworigin.com"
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
                      placeholder="6958755632"
                      className="mt-1 block w-full rounded-xl border border-white/10 bg-slate-800 px-3 py-2 text-xs text-white outline-none focus:border-brand-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300">Category</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="mt-1 block w-full rounded-xl border border-white/10 bg-slate-800 px-3 py-2 text-xs text-white outline-none focus:border-brand-500"
                    >
                      {VENDOR_CATEGORIES.map((cat) => (
                        <option key={cat.value} value={cat.value}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300">GSTIN</label>
                    <input
                      type="text"
                      maxLength={15}
                      value={gstNumber}
                      onChange={(e) => setGstNumber(e.target.value)}
                      placeholder="36AABCU9603R1ZN"
                      className="mt-1 block w-full rounded-xl border border-white/10 bg-slate-800 px-3 py-2 font-mono text-xs uppercase text-white outline-none focus:border-brand-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-300">Address</label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Bengaluru"
                    className="mt-1 block w-full rounded-xl border border-white/10 bg-slate-800 px-3 py-2 text-xs text-white outline-none focus:border-brand-500"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-white/5 pt-3">
                  <Button type="button" variant="secondary" size="sm" onClick={() => setIsModalOpen(false)}>
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={submitting}
                    icon={submitting ? <RefreshCw size={13} className="animate-spin" /> : <Building size={13} />}
                  >
                    {submitting ? 'Saving...' : 'Save Vendor'}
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

export default Vendors;