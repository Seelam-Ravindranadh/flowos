import React from 'react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { CreditCard, CheckCircle2, ShieldCheck, Zap } from 'lucide-react';
import { fmtINR } from '../lib/format';

export function PaymentGateway() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Payment Gateway & Collections"
        subtitle="UPI, e-NACH auto-debit mandates, and virtual collection accounts"
        actions={<Button size="sm" icon={<Zap size={14} />}>Generate Payment Link</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <div className="text-[11px] text-slate-400">Instant Collections (MTD)</div>
          <div className="mt-1 font-display text-xl font-bold text-emerald-400">{fmtINR(197500)}</div>
        </Card>
        <Card className="p-4">
          <div className="text-[11px] text-slate-400">Active e-NACH Mandates</div>
          <div className="mt-1 font-display text-xl font-bold text-brand-400">18 Corporate Clients</div>
        </Card>
        <Card className="p-4">
          <div className="text-[11px] text-slate-400">Gateway Success Rate</div>
          <div className="mt-1 font-display text-xl font-bold text-indigo-400">99.7%</div>
        </Card>
      </div>

      <Card>
        <CardHeader title="Payment Rails Status" subtitle="Multi-provider gateway connectivity" icon={<CreditCard size={16} />} />
        <CardBody className="space-y-3 pt-2 text-xs">
          {[
            { name: 'Razorpay Commercial', channel: 'UPI / NetBanking / Cards', fee: '1.2%', status: 'Active' },
            { name: 'Cashfree AutoCollect', channel: 'Virtual Accounts & RTGS Webhooks', fee: '₹5 / txn', status: 'Active' },
            { name: 'NPCI e-NACH Engine', channel: 'Recurring Subscription Debits', fee: '₹3 / debit', status: 'Active' },
          ].map((g) => (
            <div key={g.name} className="flex items-center justify-between p-3.5 rounded-xl border border-white/5 bg-slate-900/40">
              <div>
                <p className="font-bold text-white">{g.name}</p>
                <p className="text-[11px] text-slate-400">{g.channel} · Platform fee: {g.fee}</p>
              </div>
              <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                {g.status}
              </span>
            </div>
          ))}
        </CardBody>
      </Card>
    </div>
  );
}