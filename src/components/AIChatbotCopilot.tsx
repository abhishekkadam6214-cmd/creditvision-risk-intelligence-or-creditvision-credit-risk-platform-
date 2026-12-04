/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  Bot,
  X,
  Send,
  Sparkles,
  ArrowUpRight,
  RotateCcw,
} from 'lucide-react';
import {
  ActiveModuleId,
  ChatMessage,
  LoanRecord,
  PortfolioFilterState,
} from '../types/credit';
import { resolvePortfolioChatQuery } from '../utils/analyticsEngine';
import { CurrencyCode, formatCurrencyCompact } from '../utils/formatters';

interface AIChatbotCopilotProps {
  isOpen: boolean;
  onToggleOpen: () => void;
  records: LoanRecord[];
  currency?: CurrencyCode;
  onExecuteAction: (
    targetModule: ActiveModuleId,
    filterPatch?: Partial<PortfolioFilterState>
  ) => void;
}

const SUGGESTED_PROMPTS = [
  'Which loan grade (A–G) has the highest default rate?',
  'What is our post-default recovery rate and recovered amount?',
  'Which borrower segment has the highest overdue balance?',
  'Simulate +125 bps rate shock on PAR30 and Expected Loss',
];

export const AIChatbotCopilot: React.FC<AIChatbotCopilotProps> = ({
  isOpen,
  onToggleOpen,
  records,
  currency = 'INR',
  onExecuteAction,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const totalExposure = records.reduce(
      (s, r) => s + r.outstanding_balance,
      0
    );
    return [
      {
        id: 'MSG-INIT',
        role: 'assistant',
        content: `Welcome to the **CREDITVISION AI Credit Analytics Assistant**. I have live access to all **${records.length} facilities** (${formatCurrencyCompact(totalExposure, currency)} active exposure). Ask me about Loan Grades A–G, borrower segments, default patterns, or post-default recovery rates.`,
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
        citedMetrics: [
          {
            label: 'Active Exposure',
            value: formatCurrencyCompact(totalExposure, currency),
          },
          { label: 'Audited Facilities', value: `${records.length} Loans` },
        ],
      },
    ];
  });

  const [inputText, setInputText] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const handleSendQuery = async (queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed || isLoading) return;

    const userMsg: ChatMessage = {
      id: `MSG-U-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: trimmed, records, currency }),
      });

      if (res.ok) {
        const data = await res.json();
        const botMsg: ChatMessage = {
          id: `MSG-B-${Date.now()}`,
          role: 'assistant',
          content: data.answer,
          timestamp: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
          citedMetrics: data.citedMetrics,
          suggestedAction: data.suggestedAction,
        };
        setMessages((prev) => [...prev, botMsg]);
      } else {
        throw new Error('Fallback to local engine');
      }
    } catch {
      const fallback = resolvePortfolioChatQuery(trimmed, records, currency);
      const botMsg: ChatMessage = {
        id: `MSG-B-${Date.now()}`,
        role: 'assistant',
        content: fallback.answer,
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
        citedMetrics: fallback.citedMetrics,
        suggestedAction: fallback.suggestedAction,
      };
      setMessages((prev) => [...prev, botMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const renderFormattedText = (text: string) => {
    const parts = text.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={idx} className="font-semibold text-slate-900">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <span key={idx}>{part}</span>;
    });
  };

  return (
    <>
      {!isOpen && (
        <button
          onClick={onToggleOpen}
          className="fixed bottom-6 right-6 z-40 flex items-center gap-2.5 px-4 py-3 bg-[#0F172A] hover:bg-[#1D4ED8] text-white rounded-xl shadow-xl border border-slate-700 transition-all cursor-pointer"
        >
          <div className="w-7 h-7 rounded-lg bg-[#1D4ED8] flex items-center justify-center">
            <Bot className="w-4 h-4 text-white" />
          </div>
          <div className="text-left">
            <div className="text-xs font-bold leading-none">
              AI Credit Assistant
            </div>
            <div className="text-[10px] text-slate-300 mt-0.5">
              Ask Portfolio & Grade Queries
            </div>
          </div>
        </button>
      )}

      {isOpen && (
        <div className="fixed bottom-6 right-6 z-50 w-[92vw] sm:w-[430px] max-h-[640px] h-[80vh] bg-white border border-slate-300 rounded-xl shadow-2xl flex flex-col overflow-hidden">
          <div className="bg-[#0F172A] text-white px-4 py-3.5 flex items-center justify-between border-b border-slate-800 shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#1D4ED8] flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div>
                <div className="text-xs font-bold tracking-tight flex items-center gap-1.5">
                  <span>CREDITVISION AI Assistant</span>
                  <Sparkles className="w-3 h-3 text-teal-400" />
                </div>
                <div className="text-[10px] text-slate-300">
                  Dataset-Grounded · Non-Automated Decision Support
                </div>
              </div>
            </div>
            <button
              onClick={onToggleOpen}
              className="p-1.5 text-slate-400 hover:text-white rounded transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#F8FAFC]">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[90%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#1D4ED8] text-white font-medium'
                      : 'bg-white border border-slate-200 text-slate-700 shadow-2xs'
                  }`}
                >
                  <div>{renderFormattedText(msg.content)}</div>

                  {msg.citedMetrics && msg.citedMetrics.length > 0 && (
                    <div className="mt-2.5 pt-2.5 border-t border-slate-100 grid grid-cols-2 gap-1.5">
                      {msg.citedMetrics.map((m, idx) => (
                        <div
                          key={idx}
                          className="p-1.5 bg-slate-50 rounded border border-slate-200"
                        >
                          <div className="text-[10px] text-slate-500 truncate">
                            {m.label}
                          </div>
                          <div className="text-[11px] font-mono font-bold text-slate-900">
                            {m.value}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {msg.suggestedAction && (
                    <div className="mt-2.5 pt-2 border-t border-slate-100">
                      <button
                        onClick={() => {
                          if (msg.suggestedAction) {
                            onExecuteAction(
                              msg.suggestedAction.targetModule,
                              msg.suggestedAction.filterPatch
                            );
                          }
                        }}
                        className="w-full flex items-center justify-between px-2.5 py-1.5 bg-[#0F172A] hover:bg-[#1D4ED8] text-white text-[11px] font-semibold rounded transition-colors cursor-pointer"
                      >
                        <span>{msg.suggestedAction.label}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          <div className="px-3 py-2 bg-slate-100 border-t border-slate-200 shrink-0">
            <div className="flex flex-wrap gap-1">
              {SUGGESTED_PROMPTS.map((p, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendQuery(p)}
                  className="text-[10px] px-2 py-1 bg-white hover:bg-blue-50 text-slate-700 border border-slate-200 rounded transition-colors text-left truncate max-w-full cursor-pointer"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendQuery(inputText);
            }}
            className="p-3 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Ask about grades, segments, defaults, or recovery..."
              className="flex-1 text-xs px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:border-[#1D4ED8]"
            />
            <button
              type="submit"
              disabled={!inputText.trim() || isLoading}
              className="p-2 bg-[#1D4ED8] hover:bg-[#1E3A8A] disabled:opacity-40 text-white rounded-lg cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};
