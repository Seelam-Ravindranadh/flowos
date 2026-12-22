import React from 'react';
import { motion } from 'framer-motion';
import { 
  ShieldCheck, 
  TrendingUp, 
  AlertCircle, 
  CheckCircle2, 
  ArrowUpRight, 
  Building2, 
  Activity, 
  FileCheck 
} from 'lucide-react';
import { ScoreRing } from '../components/ui/ScoreRing';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { fmtINR } from '../lib/format';

interface CreditScoreProps {
  onNavigate: (route: string) => void;
}

export default function CreditScore({ onNavigate }: CreditScoreProps) {
  const creditData = {
    score: 750,
    rating: 'Excellent',
    percentile: 62,
    factors: [
      { name: 'Repayment Track Record', impact: 'High', score: 92, status: 'positive' },
      { name: 'Credit Utilization Ratio', impact: 'High', score: 68, status: 'warning' },
      { name: 'Operating Runway & Cash Flow', impact: 'Medium', score: 74, status: 'positive' },
      { name: 'Trade Invoice Disputes (DSO)', impact: 'Medium', score: 85, status: 'positive' },
    ],
    recommendations: [
      {
        title: 'Clear Current Negative Cash Position',
        desc: 'Accelerate recovery on your ₹5.5K outstanding receivables to improve liquidity reserves.',
        impact: '+18 pts',
      },
      {
        title: 'Maintain Supplier Terms on Approved Payables',
        desc: 'Settle ₹5.52L in payables on schedule to prevent commercial bureau downgrades.',
        impact: '+12 pts',
      },
    ],
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">Commercial Credit Health</h1>
        <p className="text-sm text-slate-400">
          FlowOS Bureau Scoring Engine · Bureau-grade SME assessment for institutional financing
        </p>
      </div>

      {/* Top Banner Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        {/* Score Ring */}
        <Card className="flex flex-col items-center justify-center p-6 text-center">
          <ScoreRing score={creditData.score} size={150} min={300} max={900} label="Bureau Score" />
          <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400">
            <CheckCircle2 size={13} /> {creditData.rating} Tier
          </span>
          <p className="mt-2 text-xs text-slate-400">
            Top {creditData.percentile}% of companies in Manufacturing & Retail
          </p>
        </Card>

        {/* Credit Limits & Eligibility */}
        <Card className="p-6">
          <CardHeader title="Financing Eligibility" icon={<Building2 size={16} />} />
          <CardBody className="space-y-4 pt-2">
            <div>
              <p className="text-xs text-slate-400">Pre-Approved Working Capital</p>
              <p className="text-xl font-bold text-white">₹25,00,000</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Benchmark Discount Rate</p>
              <p className="text-lg font-semibold text-indigo-400">10.5% – 11.5% APR</p>
            </div>
            <button
              onClick={() => onNavigate('invoices')}
              className="mt-2 inline-flex w-full items-center justify-center gap-1 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
            >
              Explore Financing Offers <ArrowUpRight size={13} />
            </button>
          </CardBody>
        </Card>

        {/* Bureau Status */}
        <Card className="p-6">
          <CardHeader title="Reporting Bureaus" icon={<ShieldCheck size={16} />} />
          <CardBody className="space-y-3 pt-2 text-xs text-slate-300">
            <div className="flex justify-between border-b border-white/5 pb-2">
              <span>CIBIL Commercial:</span>
              <span className="font-semibold text-emerald-400">750 (Sync Active)</span>
            </div>
            <div className="flex justify-between border-b border-white/5 pb-2">
              <span>Experian Business:</span>
              <span className="font-semibold text-emerald-400">82/100 (Tier 1)</span>
            </div>
            <div className="flex justify-between">
              <span>GST Compliance Score:</span>
              <span className="font-semibold text-indigo-400">98.4% (Filing Up-to-Date)</span>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Credit Drivers & Action Items */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Core Drivers */}
        <Card className="p-6">
          <CardHeader title="Score Factors & Drivers" icon={<Activity size={16} />} />
          <CardBody className="space-y-4 pt-3">
            {creditData.factors.map((factor) => (
              <div key={factor.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300">{factor.name}</span>
                  <span className="font-semibold text-white">{factor.score}/100</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full ${
                      factor.score >= 80 ? 'bg-emerald-500' : 'bg-indigo-500'
                    }`}
                    style={{ width: `${factor.score}%` }}
                  />
                </div>
              </div>
            ))}
          </CardBody>
        </Card>

        {/* AI Recommendations */}
        <Card className="p-6">
          <CardHeader title="AI Score Improvement Plan" icon={<TrendingUp size={16} />} />
          <CardBody className="space-y-3 pt-3">
            {creditData.recommendations.map((rec) => (
              <div
                key={rec.title}
                className="flex items-start justify-between rounded-xl border border-white/5 bg-slate-900/60 p-3.5"
              >
                <div>
                  <h4 className="text-xs font-semibold text-white">{rec.title}</h4>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{rec.desc}</p>
                </div>
                <span className="ml-3 shrink-0 rounded bg-emerald-500/10 px-2 py-0.5 text-xs font-bold text-emerald-400">
                  {rec.impact}
                </span>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}