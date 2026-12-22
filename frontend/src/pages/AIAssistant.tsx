import React, { useState } from 'react';
import { Bot, Send, Sparkles, User, RefreshCw } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { PageHeader } from '../components/ui/PageHeader';
import { Card, CardBody } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { AiPill } from '../components/InsightCard';
import { fmtINR } from '../lib/format';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  source?: string;
  snapshot?: {
    cashBalance: number;
    openReceivables: number;
    unpaidPayables: number;
  };
}

const SUGGESTED_PROMPTS = [
  'What is my current cash balance and working liquidity?',
  'How much working capital can I unlock from open receivables?',
  'Which vendor bills should I prioritize paying this week?',
  'Analyze my receivables vs payables coverage ratio.',
];

export function AIAssistant() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hello! I am Flow AI, connected directly to your live PostgreSQL ledger. Ask me about your cash position, eligible invoices for marketplace discounting, or supplier payment priorities.',
      source: 'live-connected',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const sendMessage = async (promptText?: string) => {
    const query = (promptText ?? input).trim();
    if (!query || sending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: query,
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!promptText) setInput('');
    setSending(true);

    try {
      const res = await axiosClient.post('/assistant/chat', {
        companyId: 1,
        message: query,
      });

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: res.data.reply,
        source: res.data.source,
        snapshot: res.data.ledgerSnapshot,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: err?.response?.data?.message || 'Unable to reach Flow AI Copilot service.',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Flow AI Financial Copilot"
        subtitle="Real-time CFO intelligence grounded in your live PostgreSQL receivables, payables, and cash ledger"
        badge={<AiPill>Live Ledger Grounded</AiPill>}
      />

      {/* Quick Prompt Chips */}
      <div className="flex flex-wrap gap-2">
        {SUGGESTED_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={sending}
            onClick={() => sendMessage(prompt)}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-slate-900/80 px-3.5 py-1.5 text-xs text-slate-300 transition hover:border-brand-500 hover:text-white disabled:opacity-50"
          >
            <Sparkles size={12} className="text-brand-400" />
            {prompt}
          </button>
        ))}
      </div>

      {/* Chat Container */}
      <Card className="flex h-[540px] flex-col">
        <CardBody className="flex-1 space-y-4 overflow-y-auto p-5">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex items-start gap-3 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}
            >
              <div
                className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl ${
                  m.role === 'user'
                    ? 'bg-brand-600 text-white'
                    : 'bg-emerald-500/15 text-emerald-400'
                }`}
              >
                {m.role === 'user' ? <User size={15} /> : <Bot size={16} />}
              </div>

              <div
                className={`max-w-2xl rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-brand-600 text-white'
                    : 'border border-white/10 bg-slate-800/80 text-slate-200'
                }`}
              >
                <div className="whitespace-pre-line">{m.text}</div>

                {m.snapshot && (
                  <div className="mt-3 grid grid-cols-3 gap-2 border-t border-white/10 pt-2.5 text-[11px]">
                    <div>
                      <span className="block text-slate-400">Cash Ledger</span>
                      <span className="font-mono font-bold text-white">
                        {fmtINR(m.snapshot.cashBalance, { compact: true })}
                      </span>
                    </div>
                    <div>
                      <span className="block text-slate-400">Open AR</span>
                      <span className="font-mono font-bold text-brand-400">
                        {fmtINR(m.snapshot.openReceivables, { compact: true })}
                      </span>
                    </div>
                    <div>
                      <span className="block text-slate-400">Unpaid AP</span>
                      <span className="font-mono font-bold text-amber-400">
                        {fmtINR(m.snapshot.unpaidPayables, { compact: true })}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}

          {sending && (
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <RefreshCw size={13} className="animate-spin text-brand-400" />
              Querying live PostgreSQL ledger & generating CFO analysis...
            </div>
          )}
        </CardBody>

        {/* Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="flex items-center gap-3 border-t border-white/10 p-4"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Flow AI about cash flow, invoice discounting, or payables..."
            className="flex-1 rounded-xl border border-white/10 bg-slate-800 px-4 py-2.5 text-xs text-white outline-none focus:border-brand-500"
          />
          <Button
            type="submit"
            size="sm"
            disabled={sending || !input.trim()}
            icon={<Send size={13} />}
          >
            Ask AI
          </Button>
        </form>
      </Card>
    </div>
  );
}

export default AIAssistant;