import React from 'react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Package, ShieldCheck, ArrowUpRight } from 'lucide-react';
import { fmtINR } from '../lib/format';

export function InventoryFinance() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory Finance & Warehouse Credit"
        subtitle="Unlock non-dilutive liquidity pledged against verified warehouse stock and raw materials"
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <div className="text-[11px] text-slate-400">Pledged Inventory Value</div>
          <div className="mt-1 font-display text-xl font-bold text-white">₹42,50,000</div>
        </Card>
        <Card className="p-4">
          <div className="text-[11px] text-slate-400">Eligible Drawing Power</div>
          <div className="mt-1 font-display text-xl font-bold text-emerald-400">₹29,75,000</div>
          <span className="text-[10px] text-slate-500">70% Loan-to-Value (LTV)</span>
        </Card>
        <Card className="p-4">
          <div className="text-[11px] text-slate-400">Credit Facility Utilization</div>
          <div className="mt-1 font-display text-xl font-bold text-brand-400">0% Used</div>
        </Card>
      </div>

      <Card>
        <CardHeader title="Monitored Warehouses" subtitle="Third-party audit and collateral collateral valuation" icon={<Package size={16} />} />
        <CardBody className="p-0">
          <table className="min-w-full divide-y divide-white/5 text-left text-xs">
            <thead className="bg-slate-900/60 text-slate-400">
              <tr>
                <th className="px-6 py-3">Warehouse / Hub</th>
                <th className="px-6 py-3">Stock Description</th>
                <th className="px-6 py-3">Valuation</th>
                <th className="px-6 py-3">Audit Date</th>
                <th className="px-6 py-3 text-right">Drawing Power</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-slate-300">
              <tr>
                <td className="px-6 py-3.5 font-medium text-white">Bhiwandi Central Depot (MH)</td>
                <td className="px-6 py-3.5 text-slate-400">Cotton Bales & Organic Combed Yarn</td>
                <td className="px-6 py-3.5 font-bold">₹28,50,000</td>
                <td className="px-6 py-3.5 text-slate-400">2026-10-30</td>
                <td className="px-6 py-3.5 text-right font-bold text-emerald-400">₹19,95,000</td>
              </tr>
              <tr>
                <td className="px-6 py-3.5 font-medium text-white">Surat Processing Plant (GJ)</td>
                <td className="px-6 py-3.5 text-slate-400">Finished Greige Fabric Rolls</td>
                <td className="px-6 py-3.5 font-bold">₹14,00,000</td>
                <td className="px-6 py-3.5 text-slate-400">2026-11-01</td>
                <td className="px-6 py-3.5 text-right font-bold text-emerald-400">₹9,80,000</td>
              </tr>
            </tbody>
          </table>
        </CardBody>
      </Card>
    </div>
  );
}