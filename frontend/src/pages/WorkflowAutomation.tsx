import React from 'react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { GitBranch, Plus, ToggleRight, CheckCircle2 } from 'lucide-react';

export function WorkflowAutomation() {
  const workflows = [
    { title: 'Automated Invoice Dunning Engine', trigger: 'When invoice is 5 days overdue', action: 'Send WhatsApp + Email payment link with 2% discount incentive', active: true },
    { title: 'Instant Marketplace Auction Trigger', trigger: 'When invoice > ₹50,000 is verified', action: 'Submit for institutional bank bidding automatically', active: true },
    { title: 'Three-Way Match Verification', trigger: 'When vendor bill is received', action: 'Compare against PO and Goods Receipt Note before approval', active: true },
    { title: 'Cash Buffer Auto-Deficit Alert', trigger: 'When reconciled balance drops below ₹1,00,000', action: 'Notify CFO and pause non-essential expenses', active: true },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Workflow Automation"
        subtitle="Automate liquidity triggers, collections dunning, and supplier approvals"
        actions={<Button size="sm" icon={<Plus size={14} />}>New Rule</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        {workflows.map((w) => (
          <Card key={w.title} className="p-5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-white text-sm">{w.title}</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400">ACTIVE</span>
            </div>
            <div className="mt-3 text-xs space-y-1.5 text-slate-400">
              <p><strong className="text-slate-300">Trigger:</strong> {w.trigger}</p>
              <p><strong className="text-slate-300">Action:</strong> {w.action}</p>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}