import { motion } from "framer-motion";
import useDashboard from "../hooks/useDashboard";

import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Brain,
  Calendar,
  CreditCard,
  FileText,
  HeartPulse,
  Landmark,
  Plus,
  Receipt,
  Shield,
  Sparkles,
  TrendingUp,
  Wallet,
} from "lucide-react";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Card, CardBody, CardHeader } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import { KpiCard } from "../components/ui/KpiCard";
import { ScoreRing } from "../components/ui/ScoreRing";
import { PageHeader } from "../components/ui/PageHeader";
import { ChartTooltip } from "../components/ui/ChartTooltip";
import { AiPill } from "../components/InsightCard";
import { fmtINR } from "../lib/format";

/* -------------------------------------------------------------------------- */
/* Palette Constants & Sparkline Generator                                    */
/* -------------------------------------------------------------------------- */

const CATEGORY_COLORS: Record<string, string> = {
  TECHNOLOGY: "#1E78FF",
  SOFTWARE: "#1E78FF",
  PAYROLL: "#10B981",
  MARKETING: "#F59E0B",
  OPERATIONS: "#06B6D4",
  RENT: "#8B5CF6",
  UTILITIES: "#EC4899",
  OTHER: "#64748B",
};

const spark = (seed: number, n = 12) =>
  Array.from({ length: n }, (_, i) => ({
    value: Math.sin(i / 2 + seed) * 20 + 60 + i * 2,
  }));

/* -------------------------------------------------------------------------- */
/* Dashboard Component                                                        */
/* -------------------------------------------------------------------------- */

interface DashboardProps {
  onNavigate: (route: string) => void;
}

export default function Dashboard({ onNavigate }: DashboardProps) {
  const { dashboard, loading, error } = useDashboard();

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <p className="text-sm font-medium text-slate-500">Reconciling ledger data...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-danger-200 bg-danger-50 p-6 text-danger-700">
        <h3 className="font-semibold">Unable to load dashboard</h3>
        <p className="mt-1 text-sm">{error}</p>
      </div>
    );
  }

  if (!dashboard) {
    return (
      <div className="rounded-xl border border-slate-200 p-6 text-slate-500">
        <h3>No Dashboard Data Available</h3>
      </div>
    );
  }

  const {
    summary,
    cashFlow: cashFlowSeries,
    revenueProfit: revenueSeries,
    expenseBreakdown,
    receivableAging,
    recentInvoices: invoices,
    fundingRequests,
    businessHealth,
  } = dashboard;

  return (
    <div className="space-y-6">
      {/* ------------------------------------------------------------------ */}
      {/* Page Header                                                        */}
      {/* ------------------------------------------------------------------ */}
      <PageHeader
        title="Financial Dashboard"
        subtitle="FlowOS Live Operating Ledger · Cash position, forecasts and analytics"
        badge={<AiPill>Flow AI Active</AiPill>}
        actions={
          <>
            <Button variant="secondary" size="sm" icon={<Calendar size={14} />}>
              Last 30 Days
            </Button>
            <Button
              size="sm"
              icon={<Plus size={14} />}
              onClick={() => onNavigate("/invoices/new")}
            >
              New Invoice
            </Button>
          </>
        }
      />

      {/* ------------------------------------------------------------------ */}
      {/* KPI Cards                                                          */}
      {/* ------------------------------------------------------------------ */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <KpiCard
          label="Cash Available"
          value={fmtINR(summary.cashBalance)}
          delta={summary.cashBalance >= 0 ? 8.2 : -15.4}
          deltaLabel="Reconciled Ledger"
          tone={summary.cashBalance >= 0 ? "brand" : "danger"}
          icon={<Wallet size={18} />}
          spark={spark(1).map((d) => d.value)}
        />

        <KpiCard
          label="Working Capital"
          value={fmtINR(summary.totalReceivables - summary.totalPayables)}
          delta={12.4}
          deltaLabel="Receivables vs Payables"
          tone="accent"
          icon={<TrendingUp size={18} />}
          spark={spark(2).map((d) => d.value)}
        />

        <KpiCard
          label="Total Revenue"
          value={fmtINR(summary.totalRevenue)}
          delta={summary.revenueGrowth}
          deltaLabel={`+${summary.revenueGrowth.toFixed(1)}% MoM`}
          tone="success"
          icon={<ArrowUpRight size={18} />}
          spark={spark(3).map((d) => d.value)}
        />



        <KpiCard
          label="Outstanding Receivables"
          value={fmtINR(summary.totalReceivables)}
          delta={summary.overdueInvoices > 0 ? -summary.overdueInvoices : 0}
          deltaLabel={`${summary.overdueInvoices} overdue invoices`}
          tone="warning"
          icon={<FileText size={18} />}
          spark={spark(4).map((d) => d.value)}
        />
        <KpiCard
          label="Open Receivables"
          value={fmtINR(summary.totalReceivables, { compact: true })}
          delta={summary.overdueInvoices}
          deltaLabel={`${summary.overdueInvoices} overdue`}
          tone="warning"
          icon={<FileText size={18} />}
          spark={spark(4).map((d) => d.value)}
        />

      </motion.div>

      {/* ------------------------------------------------------------------ */}
      {/* Cash Flow + Business Health                                        */}
      {/* ------------------------------------------------------------------ */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Cash Flow Chart */}
        <Card className="lg:col-span-2">
          <CardHeader
            title="Cash Position & Forecast"
            subtitle="Trailing performance + forecast projection"
            icon={<Activity size={16} />}
            action={
              <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5 text-[11px] font-medium dark:bg-white/5">
                {["30D", "60D", "90D", "180D"].map((range, index) => (
                  <button
                    key={range}
                    className={`rounded-md px-2 py-1 ${
                      index === 0
                        ? "bg-white text-slate-900 shadow-sm dark:bg-ink-700 dark:text-white"
                        : "text-slate-500"
                    }`}
                  >
                    {range}
                  </button>
                ))}
              </div>
            }
          />

          <CardBody className="pt-2">
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={cashFlowSeries}
                  margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="cashBalance" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#1E78FF" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#1E78FF" stopOpacity={0} />
                    </linearGradient>

                    <linearGradient id="cashForecast" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#06B6D4" stopOpacity={0.25} />
                      <stop offset="100%" stopColor="#06B6D4" stopOpacity={0} />
                    </linearGradient>
                  </defs>

                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="currentColor"
                    className="text-slate-200 dark:text-white/5"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="month"
                    stroke="currentColor"
                    className="text-slate-400"
                    tick={{ fontSize: 10, fill: "currentColor" }}
                    tickLine={false}
                    axisLine={false}
                  />

                  <YAxis
                    width={56}
                    stroke="currentColor"
                    className="text-slate-400"
                    tickFormatter={(value) => fmtINR(value, { compact: true })}
                    tick={{ fontSize: 10, fill: "currentColor" }}
                    tickLine={false}
                    axisLine={false}
                  />

                  <Tooltip
                    content={
                      <ChartTooltip
                        formatter={(value) => fmtINR(Number(value), { compact: true })}
                      />
                    }
                  />

                  <Area
                    type="monotone"
                    dataKey="actual"
                    name="Actual Balance"
                    stroke="#1E78FF"
                    strokeWidth={2.5}
                    fill="url(#cashBalance)"
                    dot={false}
                    activeDot={{ r: 4 }}
                  />

                  <Area
                    type="monotone"
                    dataKey="forecast"
                    name="AI Forecast"
                    stroke="#06B6D4"
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    fill="url(#cashForecast)"
                    dot={false}
                    connectNulls
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-4 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-brand-500" />
                Actual Balance
              </span>

              <span className="inline-flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-accent-500" />
                Forecast
              </span>

              <span className="ml-auto inline-flex items-center gap-2 text-danger-600 dark:text-danger-400">
                <AlertTriangle size={13} />
                Runway: {businessHealth.cashRunway}
              </span>
            </div>
          </CardBody>
        </Card>

        {/* Business Health */}
        <Card>
          <CardHeader
            title="Business Health"
            subtitle="Composite intelligence score"
            icon={<HeartPulse size={16} />}
            action={<AiPill>AI</AiPill>}
          />

          <CardBody className="flex flex-col items-center">
            <ScoreRing
              score={businessHealth.score}
              min={0}
              max={100}
              label="Health"
              size={140}
            />

            <div className="mt-5 grid w-full grid-cols-2 gap-2">
              {[
                { label: "Liquidity", value: businessHealth.score > 700 ? 82 : 45, color: "#10B981" },
                { label: "Profitability", value: 68, color: "#1E78FF" },
                { label: "Efficiency", value: 74, color: "#06B6D4" },
                { label: "Stability", value: 71, color: "#F59E0B" },
              ].map((metric) => (
                <div
                  key={metric.label}
                  className="rounded-xl bg-slate-50 px-3 py-2.5 dark:bg-white/[0.03]"
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-500 dark:text-slate-400">
                      {metric.label}
                    </span>
                    <span className="font-semibold tabular-nums text-slate-900 dark:text-white">
                      {metric.value}
                    </span>
                  </div>

                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${metric.value}%` }}
                      transition={{ duration: 1, ease: "easeOut" }}
                      className="h-full rounded-full"
                      style={{ background: metric.color }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 w-full rounded-xl border border-success-200 bg-success-50 px-4 py-3 dark:border-success-500/20 dark:bg-success-500/10">
              <div className="flex items-start gap-2">
                <TrendingUp
                  size={16}
                  className="mt-0.5 text-success-600 dark:text-success-400"
                />
                <div>
                  <p className="text-[12px] font-semibold text-success-700 dark:text-success-300">
                    Health Status: {businessHealth.status}
                  </p>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-success-700/90 dark:text-success-200">
                    Cash runway is estimated at {businessHealth.cashRunway}. Receivables
                    aging is monitored against your approved ledger limits.
                  </p>
                </div>
              </div>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* Bottom Analytics                                                   */}
      {/* ------------------------------------------------------------------ */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Revenue vs Profit */}
        <Card>
          <CardHeader
            title="Revenue vs Profit"
            subtitle="Trailing 6-month performance"
            icon={<TrendingUp size={16} />}
          />
          <CardBody className="pt-2">
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={revenueSeries}
                  margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="currentColor"
                    className="text-slate-200 dark:text-white/5"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 11, fill: "currentColor" }}
                    className="text-slate-400"
                    stroke="currentColor"
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    tickFormatter={(v) => fmtINR(v, { compact: true })}
                    tick={{ fontSize: 10, fill: "currentColor" }}
                    className="text-slate-400"
                    stroke="currentColor"
                    tickLine={false}
                    axisLine={false}
                    width={52}
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(148,163,184,0.08)" }}
                    content={
                      <ChartTooltip
                        formatter={(value) => fmtINR(Number(value), { compact: true })}
                      />
                    }
                  />
                  <Bar
                    dataKey="revenue"
                    name="Revenue"
                    fill="#1E78FF"
                    radius={[5, 5, 0, 0]}
                    maxBarSize={26}
                  />
                  <Bar
                    dataKey="profit"
                    name="Profit"
                    fill="#10B981"
                    radius={[5, 5, 0, 0]}
                    maxBarSize={26}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardBody>
        </Card>

        {/* Receivables Aging */}
        <Card>
          <CardHeader
            title="Receivables Aging"
            subtitle={`${fmtINR(summary.totalReceivables, { compact: true })} outstanding`}
            icon={<Receipt size={16} />}
          />
          <CardBody className="pt-2">
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={receivableAging}
                  layout="vertical"
                  margin={{ top: 4, right: 12, left: 8, bottom: 4 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="currentColor"
                    className="text-slate-200 dark:text-white/5"
                    horizontal={false}
                  />
                  <XAxis
                    type="number"
                    tickFormatter={(value) => fmtINR(value, { compact: true })}
                    tick={{ fontSize: 10, fill: "currentColor" }}
                    className="text-slate-400"
                    stroke="currentColor"
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="agingBucket"
                    width={70}
                    tick={{ fontSize: 11, fill: "currentColor" }}
                    className="text-slate-500 dark:text-slate-400"
                    stroke="currentColor"
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(148,163,184,0.08)" }}
                    content={
                      <ChartTooltip
                        formatter={(value) => fmtINR(Number(value), { compact: true })}
                      />
                    }
                  />
                  <Bar
                    dataKey="amount"
                    name="Outstanding"
                    radius={[0, 5, 5, 0]}
                    maxBarSize={22}
                  >
                    {receivableAging.map((item, index) => (
  <Cell
    key={`aging-cell-${item.agingBucket || index}`}
    fill={
      index === 0
        ? "#10B981"
        : index === 1
        ? "#1E78FF"
        : index === 2
        ? "#06B6D4"
        : index === 3
        ? "#F59E0B"
        : "#EF4444"
    }
  />
))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardBody>
        </Card>

        {/* Expense Breakdown */}
        <Card>
          <CardHeader
            title="Expense Breakdown"
            subtitle="Categorized outflows"
            icon={<CreditCard size={16} />}
          />
          <CardBody className="pt-2">
            <div className="flex items-center gap-4">
              <div className="h-[180px] w-[180px] shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={expenseBreakdown}
                      dataKey="amount"
                      nameKey="category"
                      innerRadius={48}
                      outerRadius={80}
                      paddingAngle={2}
                    >
                      {expenseBreakdown.map((item) => (
                        <Cell
                          key={item.category}
                          fill={CATEGORY_COLORS[item.category] || "#64748B"}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      content={<ChartTooltip formatter={(value) => fmtINR(Number(value))} />}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="flex-1 space-y-2">
                {expenseBreakdown.map((item) => (
                  <div
                    key={item.category}
                    className="flex items-center justify-between text-[12px]"
                  >
                    <span className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-300">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{
                          backgroundColor:
                            CATEGORY_COLORS[item.category] || "#64748B",
                        }}
                      />
                      {item.category}
                    </span>
                    <span className="font-semibold tabular-nums text-slate-900 dark:text-white">
                      {item.percentage.toFixed(1)}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* Recent Invoices + Funding Requests                                 */}
      {/* ------------------------------------------------------------------ */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Recent Invoices */}
        <Card>
          <CardHeader
            title="Recent Invoices"
            subtitle="Latest invoices across customers"
            icon={<FileText size={16} />}
            action={
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onNavigate("receivables")}
              >
                View All →
              </Button>
            }
          />
          <CardBody className="pt-0">
            <div className="divide-y divide-slate-100 dark:divide-white/[0.05]">
              {invoices.slice(0, 6).map((invoice) => (
                <div
                  key={invoice.invoiceNumber}
                  className="flex items-center justify-between py-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[12.5px] font-semibold text-slate-900 dark:text-white">
                        {invoice.invoiceNumber}
                      </span>
                      <StatusBadge status={invoice.status} />
                    </div>
                    <p className="mt-1 truncate text-[12px] text-slate-500 dark:text-slate-400">
                      {invoice.customerName}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Due{" "}
                      {new Date(invoice.dueDate).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="font-display text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                      {fmtINR(invoice.amount, { compact: true })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>

        {/* Funding Requests */}
        <Card>
          <CardHeader
            title="Active Funding Requests"
            subtitle="Invoice financing marketplace"
            icon={<Sparkles size={16} />}
            action={
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onNavigate("invoices")}
              >
                View All →
              </Button>
            }
          />
          <CardBody className="pt-0">
            <div className="divide-y divide-slate-100 dark:divide-white/[0.05]">
              {fundingRequests.map((request) => (
                <div
                  key={request.requestNumber}
                  className="flex items-center justify-between py-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[12.5px] font-semibold text-slate-900 dark:text-white">
                        {request.requestNumber}
                      </span>
                      <StatusBadge status={request.status} />
                    </div>
                    <p className="mt-1 truncate text-[12px] text-slate-500 dark:text-slate-400">
                      {request.lenderName || "Open for Bids"}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {request.interestRate
                        ? `Rate: ${request.interestRate}% APR`
                        : "Competitive bidding"}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="font-display text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                      {fmtINR(
                        request.approvedAmount > 0
                          ? request.approvedAmount
                          : request.requestedAmount,
                        { compact: true }
                      )}
                    </div>
                    <div className="mt-1 text-[11px] text-brand-600 dark:text-brand-400">
                      Advance Offer
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <Button
              className="mt-5 w-full"
              variant="secondary"
              onClick={() => onNavigate("assistant")}
              icon={<Brain size={16} />}
            >
              Get AI Funding Recommendations
            </Button>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}

/* -------------------  ------------------------------------------------------- */
/* Status Badge                                                               */
/* -------------------------------------------------------------------------- */

function StatusBadge({ status }: { status: string }) {
  const statusMap: Record<string, { label: string; className: string }> = {
    paid: {
      label: "Paid",
      className: "bg-success-500/10 text-success-700 dark:bg-success-500/20 dark:text-success-400",
    },
    overdue: {
      label: "Overdue",
      className: "bg-danger-500/10 text-danger-700 dark:bg-danger-500/20 dark:text-danger-400",
    },
    draft: {
      label: "Draft",
      className: "bg-slate-200 text-slate-700 dark:bg-white/10 dark:text-slate-300",
    },
    partially_paid: {
      label: "Partially Paid",
      className: "bg-warning-500/10 text-warning-700 dark:bg-warning-500/20 dark:text-warning-400",
    },
    open_for_bids: {
      label: "Open for Bids",
      className: "bg-accent-500/10 text-accent-700 dark:bg-accent-500/20 dark:text-accent-400",
    },
    bids_received: {
      label: "Bids Received",
      className: "bg-brand-500/10 text-brand-700 dark:bg-brand-500/20 dark:text-brand-400",
    },
    funded: {
      label: "Funded",
      className: "bg-success-500/10 text-success-700 dark:bg-success-500/20 dark:text-success-400",
    },
  };

  const key = status?.toLowerCase() || "draft";
  const current = statusMap[key] ?? {
    label: status ? status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : "Draft",
    className: "bg-slate-200 text-slate-700 dark:bg-white/10 dark:text-slate-300",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10.5px] font-medium ${current.className}`}
    >
      {current.label}
    </span>
  );
}