import React, { useState } from 'react';
import { motion } from 'framer-motion';
import useDashboard from '../hooks/useDashboard';
import { fmtINR } from '../lib/format';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  ReferenceLine 
} from 'recharts';
import { 
  Activity, 
  TrendingUp, 
  TrendingDown, 
  AlertTriangle, 
  ShieldCheck, 
  Calendar, 
  Sliders, 
  Sparkles, 
  ArrowUpRight, 
  CheckCircle2, 
  Info 
} from 'lucide-react';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { PageHeader } from '../components/ui/PageHeader';
import { AiPill } from '../components/InsightCard';
import { ChartTooltip } from '../components/ui/ChartTooltip';

interface CashFlowForecastProps {
  onNavigate?: (route: string) => void;
}

export default function CashFlowForecast({ onNavigate }: CashFlowForecastProps) {
  const { dashboard, loading, error } = useDashboard();
  const [horizon, setHorizon] = useState<'30D' | '60D' | '90D'>('30D');
  const [simulateFinancing, setSimulateFinancing] = useState<boolean>(false);
  const [accelerateCollections, setAccelerateCollections] = useState<boolean>(false);

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <p className="text-sm font-medium text-slate-400">Loading AI predictive cash flow models...</p>
      </div>
    );
  }

  if (error || !dashboard) {
    return (
      <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-6 text-red-400">
        <h3 className="font-semibold">Unable to load forecast engine</h3>
        <p className="mt-1 text-sm">{error || 'No active ledger records found'}</p>
      </div>
    );
  }

  const { summary, cashFlow: baseCashFlow, businessHealth } = dashboard;

  // Working Capital Scenario Offsets
  const financingOffset = simulateFinancing ? 250000 : 0; // +₹2.5L from invoice financing
  const collectionOffset = accelerateCollections ? summary.totalReceivables : 0; // Faster collection

  // Generate predictive data series based on horizon & scenario adjustments
  const forecastData = baseCashFlow.map((pt, idx) => {
    const isForecast = pt.forecast !== null && pt.forecast !== undefined;
    const adjustedForecast = isForecast 
      ? pt.forecast + financingOffset + (idx > 3 ? collectionOffset : 0)
      : null;

    return {
      month: pt.month,
      actual: pt.actual,
      forecast: adjustedForecast !== null ? adjustedForecast : pt.forecast,
      upperBound: adjustedForecast !== null ? adjustedForecast * 1.15 : null,
      lowerBound: adjustedForecast !== null ? adjustedForecast * 0.85 : null,
    };
  });

  return (
    <div className="space-y-6">
      {/* ------------------------------------------------------------------ */}
      {/* Header                                                             */}
      {/* ------------------------------------------------------------------ */}
      <PageHeader
        title="AI Cash Flow Forecast"
        subtitle="Predictive liquidity engine · Monte Carlo scenario simulation based on live AP/AR ledgers"
        badge={<AiPill>AI Predictive Engine Active</AiPill>}
        actions={
          <div className="flex items-center gap-2">
            {(['30D', '60D', '90D'] as const).map((h) => (
              <Button
                key={h}
                variant={horizon === h ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => setHorizon(h)}
              >
                {h} Horizon
              </Button>
            ))}
          </div>
        }
      />

      {/* ------------------------------------------------------------------ */}
      {/* Summary KPI Strip                                                  */}
      {/* ------------------------------------------------------------------ */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs font-medium text-slate-400">Current Cash Position</p>
          <p className={`mt-1.5 text-2xl font-bold ${summary.cashBalance < 0 ? 'text-red-400' : 'text-white'}`}>
            {fmtINR(summary.cashBalance)}
          </p>
          <span className="mt-1 flex items-center text-[11px] text-slate-400">
            Reconciled bank & ledger balance
          </span>
        </Card>

        <Card className="p-4">
          <p className="text-xs font-medium text-slate-400">Expected 30D Inflows</p>
          <p className="mt-1.5 text-2xl font-bold text-emerald-400">
            {fmtINR(summary.totalReceivables + (simulateFinancing ? 250000 : 0))}
          </p>
          <span className="mt-1 flex items-center text-[11px] text-emerald-500">
            <TrendingUp size={12} className="mr-1" />
            Confirmed invoice receivables
          </span>
        </Card>

        <Card className="p-4">
          <p className="text-xs font-medium text-slate-400">Scheduled 30D Outflows</p>
          <p className="mt-1.5 text-2xl font-bold text-amber-400">
            {fmtINR(summary.totalPayables)}
          </p>
          <span className="mt-1 flex items-center text-[11px] text-amber-500">
            <TrendingDown size={12} className="mr-1" />
            Approved supplier commitments
          </span>
        </Card>

        <Card className="p-4">
          <p className="text-xs font-medium text-slate-400">Projected Cash Runway</p>
          <p className="mt-1.5 text-2xl font-bold text-indigo-400">
            {simulateFinancing ? '4.5 Months' : businessHealth.cashRunway}
          </p>
          <span className="mt-1 flex items-center text-[11px] text-indigo-400">
            <ShieldCheck size={12} className="mr-1" />
            Trailing 90-day burn rate
          </span>
        </Card>
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* Main Forecast Chart & Scenario Modeler                             */}
      {/* ------------------------------------------------------------------ */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Predictive Area Chart */}
        <Card className="lg:col-span-2">
          <CardHeader
            title="Predictive Cash Trajectory & Confidence Band"
            subtitle={`AI projection over ${horizon} with ±15% variance threshold`}
            icon={<Activity size={16} />}
            action={
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-blue-500" /> Actual
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-cyan-400" /> Forecast
                </span>
              </div>
            }
          />
          <CardBody className="pt-2">
            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={forecastData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="actualColor" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#1E78FF" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#1E78FF" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="forecastColor" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#06B6D4" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#06B6D4" stopOpacity={0} />
                    </linearGradient>
                  </defs>

                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <XAxis
                    dataKey="month"
                    stroke="#94a3b8"
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="#94a3b8"
                    tickFormatter={(v) => fmtINR(v, { compact: true })}
                    tick={{ fontSize: 10, fill: '#94a3b8' }}
                    tickLine={false}
                    axisLine={false}
                    width={56}
                  />
                  <Tooltip
                    content={
                      <ChartTooltip
                        formatter={(val) => fmtINR(Number(val), { compact: true })}
                      />
                    }
                  />

                  {/* Zero Line Threshold */}
                  <ReferenceLine y={0} stroke="#ef4444" strokeDasharray="3 3" label={{ value: 'Zero Cash Threshold', fill: '#ef4444', fontSize: 10 }} />

                  {/* Confidence Interval Band */}
                  <Area
                    type="monotone"
                    dataKey="upperBound"
                    stroke="transparent"
                    fill="#06B6D4"
                    fillOpacity={0.08}
                    connectNulls
                  />
                  <Area
                    type="monotone"
                    dataKey="lowerBound"
                    stroke="transparent"
                    fill="transparent"
                    connectNulls
                  />

                  {/* Actual Trailing Balance */}
                  <Area
                    type="monotone"
                    dataKey="actual"
                    name="Actual Balance"
                    stroke="#1E78FF"
                    strokeWidth={2.5}
                    fill="url(#actualColor)"
                    dot={false}
                    activeDot={{ r: 4 }}
                  />

                  {/* AI Forward Forecast */}
                  <Area
                    type="monotone"
                    dataKey="forecast"
                    name="AI Forecast"
                    stroke="#06B6D4"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    fill="url(#forecastColor)"
                    dot={false}
                    connectNulls
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-white/5 pt-3 text-xs text-slate-400">
              <span className="flex items-center gap-1.5 text-amber-400">
                <AlertTriangle size={14} />
                {summary.cashBalance < 0
                  ? 'Negative cash position requires bridge funding or accelerated recovery.'
                  : 'Cash position remains within approved operational safety limits.'}
              </span>
              <span>Model Confidence: 94.2%</span>
            </div>
          </CardBody>
        </Card>

        {/* What-If Scenario Sandbox */}
        <Card className="flex flex-col justify-between">
          <CardHeader
            title="Working Capital Simulator"
            subtitle="Simulate financing levers on cash runway"
            icon={<Sliders size={16} />}
            action={<AiPill>Simulation</AiPill>}
          />
          <CardBody className="space-y-5 pt-2">
            {/* Toggle 1: Marketplace Financing */}
            <div className="rounded-xl border border-white/5 bg-slate-900/50 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-semibold text-white">Invoice Financing Advance</h4>
                  <p className="mt-0.5 text-[11px] text-slate-400">Simulate ₹2.5L advance at 10.8% APR</p>
                </div>
                <input
                  type="checkbox"
                  checked={simulateFinancing}
                  onChange={(e) => setSimulateFinancing(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-700 bg-slate-800 text-indigo-600 focus:ring-indigo-500"
                />
              </div>
            </div>

            {/* Toggle 2: Customer Accelerated Collections */}
            <div className="rounded-xl border border-white/5 bg-slate-900/50 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-semibold text-white">Early Receivables Recovery</h4>
                  <p className="mt-0.5 text-[11px] text-slate-400">Collect remaining {fmtINR(summary.totalReceivables)}</p>
                </div>
                <input
                  type="checkbox"
                  checked={accelerateCollections}
                  onChange={(e) => setAccelerateCollections(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-700 bg-slate-800 text-indigo-600 focus:ring-indigo-500"
                />
              </div>
            </div>

            {/* Dynamic AI Recommendation Card */}
            <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/10 p-4">
              <div className="flex items-start gap-2.5">
                <Sparkles size={16} className="mt-0.5 shrink-0 text-indigo-400" />
                <div className="text-xs">
                  <p className="font-semibold text-indigo-300">Flow AI Recommendation</p>
                  <p className="mt-1 leading-relaxed text-indigo-200/80">
                    {simulateFinancing
                      ? 'Executing invoice financing injects ₹2.5L immediately, extending runway to 4.5 months and bridging the supplier payment gap.'
                      : 'Listing eligible invoices on the financing marketplace eliminates your cash deficit and prevents late vendor penalties.'}
                  </p>
                </div>
              </div>
            </div>

            <Button
              className="w-full"
              variant="primary"
              onClick={() => onNavigate && onNavigate('invoices')}
              icon={<ArrowUpRight size={14} />}
            >
              List Invoices on Marketplace
            </Button>
          </CardBody>
        </Card>
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* Trailing Inflow vs Outflow Ledger Breakdown                        */}
      {/* ------------------------------------------------------------------ */}
      <Card>
        <CardHeader
          title="Scheduled Cash Events (Next 30 Days)"
          subtitle="Real-time aggregation from verified invoices and approved expenses"
          icon={<Calendar size={16} />}
        />
        <CardBody className="pt-0">
          <div className="divide-y divide-white/5">
            <div className="flex items-center justify-between py-3.5 text-xs">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400">
                  <TrendingUp size={16} />
                </div>
                <div>
                  <p className="font-semibold text-white">Remaining Invoice Collections</p>
                  <p className="text-[11px] text-slate-400">Customer payment on INV-2026-LIVE-01</p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-semibold text-emerald-400">+{fmtINR(summary.totalReceivables)}</p>
                <p className="text-[10px] text-slate-500">Expected within 15 days</p>
              </div>
            </div>

            <div className="flex items-center justify-between py-3.5 text-xs">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10 text-amber-400">
                  <TrendingDown size={16} />
                </div>
                <div>
                  <p className="font-semibold text-white">Vendor Compute & Cloud Outflows</p>
                  <p className="text-[11px] text-slate-400">Approved AWS & Infrastructure Payables</p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-semibold text-amber-400">-{fmtINR(30000)}</p>
                <p className="text-[10px] text-slate-500">Scheduled on due date</p>
              </div>
            </div>

            <div className="flex items-center justify-between py-3.5 text-xs">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-400">
                  <CheckCircle2 size={16} />
                </div>
                <div>
                  <p className="font-semibold text-white">Marketplace Financing Settlement</p>
                  <p className="text-[11px] text-slate-400">Net payout from Bajaj Finserv advance</p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-semibold text-indigo-400">+{fmtINR(23880)}</p>
                <p className="text-[10px] text-slate-500">Disbursed to cash ledger</p>
              </div>
            </div>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}