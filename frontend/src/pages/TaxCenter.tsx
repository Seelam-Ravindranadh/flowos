import React from 'react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { AiPill } from '../components/InsightCard';
import { Calculator, CheckCircle2, AlertTriangle, FileSpreadsheet } from 'lucide-react';
import { fmtINR } from '../lib/format';

export function TaxCenter() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Tax & GST Center"
        subtitle="Real-time ITC reconciliation, GSTR-1 / GSTR-3B matching, and TDS liabilities"
        badge={<AiPill>GST Auto-Recon Active</AiPill>}
        actions={<Button size="sm" icon={<FileSpreadsheet size={14} />}>Export GST Ledger</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-4">
        <Card className="p-4">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">Net GST Payable (MTD)</div>
          <div className="mt-1 font-display text-xl font-bold text-amber-400">₹35,550</div>
        </Card>
        <Card className="p-4">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">Available ITC (2B Reconciled)</div>
          <div className="mt-1 font-display text-xl font-bold text-emerald-400">₹83,160</div>
        </Card>
        <Card className="p-4">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">TDS Deducted (Sec 194Q)</div>
          <div className="mt-1 font-display text-xl font-bold text-brand-400">₹4,280</div>
        </Card>
        <Card className="p-4">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">GST Compliance Score</div>
          <div className="mt-1 font-display text-xl font-bold text-indigo-400">98.4%</div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Filing Deadlines" subtitle="Upcoming Statutory Obligations" icon={<Calculator size={16} />} />
          <CardBody className="space-y-3 pt-2">
            {[
              { form: 'GSTR-1', period: 'October 2026', due: '11 Nov 2026', status: 'Ready for Filing', tone: 'text-emerald-400' },
              { form: 'GSTR-3B', period: 'October 2026', due: '20 Nov 2026', status: 'Computation In-Progress', tone: 'text-amber-400' },
              { form: 'TDS Payment', period: 'October 2026', due: '07 Nov 2026', status: 'Filed & Paid', tone: 'text-brand-400' },
            ].map((t) => (
              <div key={t.form} className="flex items-center justify-between p-3.5 rounded-xl border border-white/5 bg-slate-900/40 text-xs">
                <div>
                  <span className="font-bold text-white">{t.form}</span>
                  <p className="text-[11px] text-slate-400">{t.period} · Due {t.due}</p>
                </div>
                <span className={`font-semibold ${t.tone}`}>{t.status}</span>
              </div>
            ))}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="AI Input Tax Credit Reconciliation" subtitle="2A vs 2B Mismatches" icon={<CheckCircle2 size={16} />} />
          <CardBody className="pt-2 text-xs text-slate-300 space-y-3">
            <p className="leading-relaxed text-slate-400">
              FlowOS has cross-referenced 14 supplier invoices against the GST portal. 13 invoices have direct ITC eligibility matches.
            </p>
            <div className="p-3 rounded-xl border border-amber-500/20 bg-amber-500/10 text-amber-300">
              <span className="font-semibold block">1 Mismatched Invoice Flagged:</span>
              <span className="text-[11px] text-amber-200/80">Vendor Marlin Yarns filed GSTIN with ₹1,200 differential tax rate. Correction request dispatched.</span>
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}