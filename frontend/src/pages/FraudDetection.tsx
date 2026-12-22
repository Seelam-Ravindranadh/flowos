import React from 'react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { AiPill } from '../components/InsightCard';
import { ShieldCheck, CheckCircle2, AlertTriangle, Eye } from 'lucide-react';

export function FraudDetection() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Fraud & Risk Guard"
        subtitle="Duplicate invoice detection, circular trading anomaly monitoring, and bank account verification"
        badge={<AiPill>AI Anomaly Guard Active</AiPill>}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <div className="text-[11px] text-slate-400">Circular Trading Risk</div>
          <div className="mt-1 font-display text-xl font-bold text-emerald-400">0.0% Anomaly</div>
        </Card>
        <Card className="p-4">
          <div className="text-[11px] text-slate-400">Duplicate Invoices Blocked</div>
          <div className="mt-1 font-display text-xl font-bold text-brand-400">0 Instances</div>
        </Card>
        <Card className="p-4">
          <div className="text-[11px] text-slate-400">Vendor Verification Index</div>
          <div className="mt-1 font-display text-xl font-bold text-indigo-400">100% Penny-Tested</div>
        </Card>
      </div>

      <Card>
        <CardHeader title="Audited Signals" subtitle="Real-time transaction integrity checks" icon={<ShieldCheck size={16} />} />
        <CardBody className="space-y-3 pt-2 text-xs">
          {[
            { check: 'GSTIN Reverse Taxpayer Status', status: 'ACTIVE & REGULAR', result: 'Verified against national GST portal' },
            { check: 'Beneficiary Bank Account Name Matching', status: '100% MATCH', result: 'Penny drop verified against MCA company registry' },
            { check: 'Invoice Double Financing Verification', status: 'CLEARED', result: 'Cross-referenced against TReDS registry' },
          ].map((item) => (
            <div key={item.check} className="flex items-center justify-between p-3.5 rounded-xl border border-white/5 bg-slate-900/40">
              <div>
                <p className="font-semibold text-white">{item.check}</p>
                <p className="text-[11px] text-slate-400">{item.result}</p>
              </div>
              <span className="font-bold text-emerald-400 text-[11px]">{item.status}</span>
            </div>
          ))}
        </CardBody>
      </Card>
    </div>
  );
}