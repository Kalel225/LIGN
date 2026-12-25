import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  RotateCcw,
  ShoppingBag,
  X,
} from 'lucide-react';
import { CartItem, Product } from '../types/lign';
import { formatFCFA } from '../utils/sonicBranding';
import { SwipeableSheet } from './SwipeableSheet';

export interface AiCartAddition {
  product: Product;
  size: string;
  quantity: number;
  isTryOn3070: boolean;
  reason: string;
}

interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  addedItems?: AiCartAddition[];
  cartAction?: 'ADD' | 'REPLACE' | 'NONE';
  suggestedPrompts?: string[];
  isError?: boolean;
}

interface AiShoppingAssistantProps {
  products: Product[];
  cart: CartItem[];
  onApplyAiCart: (items: AiCartAddition[], action: 'ADD' | 'REPLACE') => void;
  onOpenCheckout: () => void;
}

const ASSISTANT_NAME = 'Lya';
const NO_SELECTION_THRESHOLD_MS = 60 * 1000; // 1 minute sans sélection

const STARTER_PROMPTS = [
  'Compose-moi un outfit streetwear complet',
  'Tenue chic sous 100 000 FCFA',
  'Explique les thèmes et comment utiliser le site',
  'Comment fonctionne l’essai 30/70 ?',
];

const WELCOME_MESSAGE: AssistantMessage = {
  id: 'welcome-lign-ai',
  role: 'assistant',
  text: 'Décrivez-moi votre style, occasion, taille ou budget : je sélectionne les pièces en stock et les ajoute directement dans votre panier pour que vous n’ayez plus qu’à payer. Je peux aussi vous guider sur les thèmes et l’utilisation du site.',
  suggestedPrompts: STARTER_PROMPTS,
};

/**
 * Custom minimalist female assistant / personal shopper icon with refined headset silhouette
 * and subtle Gemini-inspired multi-tone stroke gradient.
 */
const LyaAssistantIcon: React.FC<{ className?: string; gradId?: string }> = ({
  className = 'w-6 h-6',
  gradId = 'lya-icon-grad',
}) => (
  <svg
    viewBox="0 0 28 28"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id={gradId} x1="3" y1="3" x2="25" y2="25" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#1A73E8" />
        <stop offset="52%" stopColor="#7C5CD6" />
        <stop offset="100%" stopColor="#D96570" />
      </linearGradient>
    </defs>
    {/* Sleek assistant headset arc */}
    <path
      d="M6.2 13.4V11.8C6.2 7.5 9.7 4 14 4C18.3 4 21.8 7.5 21.8 11.8V13.4"
      stroke={`url(#${gradId})`}
      strokeWidth="1.9"
      strokeLinecap="round"
    />
    {/* Left & right soft earpieces */}
    <rect x="4.5" y="11.6" width="2.5" height="4.4" rx="1.25" fill={`url(#${gradId})`} />
    <rect x="21" y="11.6" width="2.5" height="4.4" rx="1.25" fill={`url(#${gradId})`} />
    {/* Elegant contoured hair & face silhouette */}
    <path
      d="M10.2 12.2C10.2 9.9 11.9 8.2 14 8.2C16.1 8.2 17.8 9.9 17.8 12.2C17.8 14.7 16.1 16.6 14 16.6C11.9 16.6 10.2 14.7 10.2 12.2Z"
      stroke={`url(#${gradId})`}
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    {/* Hair sweep accent */}
    <path
      d="M10.5 11.2C11.8 10.7 13.2 9.9 14.4 8.7C15.2 9.9 16.4 10.7 17.6 11.1"
      stroke={`url(#${gradId})`}
      strokeWidth="1.45"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Delicate mic boom curving from right earpiece */}
    <path
      d="M21.8 15.8C21.4 17.5 19.8 18.4 17.4 18.5"
      stroke={`url(#${gradId})`}
      strokeWidth="1.55"
      strokeLinecap="round"
    />
    {/* Tailored shoulders */}
    <path
      d="M7.6 23.6C8.3 20.5 10.9 19 14 19C17.1 19 19.7 20.5 20.4 23.6"
      stroke={`url(#${gradId})`}
      strokeWidth="1.9"
      strokeLinecap="round"
    />
  </svg>
);

export const AiShoppingAssistant: React.FC<AiShoppingAssistantProps> = ({
  products,
  cart,
  onApplyAiCart,
  onOpenCheckout,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<AssistantMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showNoSelectionPrompt, setShowNoSelectionPrompt] = useState(false);
  const [promptDismissed, setPromptDismissed] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const totalCartItems = useMemo(
    () => cart.reduce((acc, item) => acc + item.quantity, 0),
    [cart]
  );

  // Display "Demander à Lya" if the visitor has made no selection on the site for 1 minute
  useEffect(() => {
    if (totalCartItems > 0) {
      setShowNoSelectionPrompt(false);
      return;
    }
    if (showNoSelectionPrompt || promptDismissed || isOpen) return;

    let elapsedMs = 0;
    let lastTick = Date.now();

    const tick = () => {
      const now = Date.now();
      if (document.visibilityState === 'visible') {
        const delta = Math.min(now - lastTick, 5_000);
        elapsedMs += Math.max(0, delta);
        if (elapsedMs >= NO_SELECTION_THRESHOLD_MS) {
          setShowNoSelectionPrompt(true);
        }
      }
      lastTick = now;
    };

    const handleVisibilityChange = () => {
      lastTick = Date.now();
    };

    const intervalId = window.setInterval(tick, 1_000);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [totalCartItems, showNoSelectionPrompt, promptDismissed, isOpen]);

  const totalCartFcfa = useMemo(
    () => cart.reduce((acc, item) => acc + item.product.priceFcfa * item.quantity, 0),
    [cart]
  );

  useEffect(() => {
    if (!isOpen) return;
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading, isOpen]);

  useEffect(() => {
    if (isOpen) {
      window.setTimeout(() => {
        inputRef.current?.focus();
      }, 180);
    }
  }, [isOpen]);

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isLoading) return;

    const userMsg: AssistantMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setIsLoading(true);

    try {
      const catalogPayload = products.map((p) => {
        const availableSizes = p.sizes.filter((s) => (p.stockBySize[s] ?? 0) > 0);
        return {
          id: p.id,
          sku: p.sku,
          name: p.name,
          category: p.category,
          dropLabel: p.dropLabel,
          priceFcfa: p.priceFcfa,
          sizes: p.sizes,
          availableSizes,
          description: [p.composition, p.fitNote, p.studioNote].filter(Boolean).join(' · '),
          eligibleTryOn3070: p.eligibleTryOn3070,
        };
      });

      const currentCartSummary =
        cart.length > 0
          ? cart
              .map(
                (i) =>
                  `${i.product.name} (Taille ${i.size}, Qté ${i.quantity}, ${formatFCFA(
                    i.product.priceFcfa * i.quantity
                  )})`
              )
              .join(' ; ')
          : 'Panier vide';

      const response = await fetch('/api/v1/assistant/shop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory
            .filter((m) => m.id !== 'welcome-lign-ai' && !m.isError)
            .slice(-8)
            .map((m) => ({ role: m.role, text: m.text })),
          catalog: catalogPayload,
          currentCartSummary,
        }),
      });

      const data = (await response.json()) as {
        reply?: string;
        cartAction?: 'ADD' | 'REPLACE' | 'NONE';
        itemsToAdd?: Array<{
          productId: string;
          size: string;
          quantity: number;
          isTryOn3070: boolean;
          reason: string;
        }>;
        suggestedPrompts?: string[];
        error?: string;
      };

      if (!response.ok) {
        throw new Error(data.error || "L'assistant est momentanément indisponible.");
      }

      const resolvedAdditions: AiCartAddition[] = [];
      for (const rawItem of data.itemsToAdd || []) {
        const matchedProduct = products.find((p) => p.id === rawItem.productId);
        if (!matchedProduct) continue;
        const chosenSize =
          (matchedProduct.stockBySize[rawItem.size] ?? 0) > 0
            ? rawItem.size
            : matchedProduct.sizes.find((s) => (matchedProduct.stockBySize[s] ?? 0) > 0);
        if (!chosenSize) continue;

        resolvedAdditions.push({
          product: matchedProduct,
          size: chosenSize,
          quantity: Math.max(1, Math.min(3, Number(rawItem.quantity) || 1)),
          isTryOn3070: Boolean(rawItem.isTryOn3070) && matchedProduct.eligibleTryOn3070,
          reason: rawItem.reason || '',
        });
      }

      const action: 'ADD' | 'REPLACE' | 'NONE' =
        resolvedAdditions.length > 0
          ? data.cartAction === 'REPLACE'
            ? 'REPLACE'
            : 'ADD'
          : 'NONE';

      if (resolvedAdditions.length > 0 && action !== 'NONE') {
        onApplyAiCart(resolvedAdditions, action);
      }

      const assistantMsg: AssistantMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: data.reply || 'Voici ma réponse pour vous.',
        addedItems: resolvedAdditions.length > 0 ? resolvedAdditions : undefined,
        cartAction: action,
        suggestedPrompts:
          data.suggestedPrompts && data.suggestedPrompts.length > 0
            ? data.suggestedPrompts
            : undefined,
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Impossible de joindre Lya pour le moment.';
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: msg,
          isError: true,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setMessages([WELCOME_MESSAGE]);
    setInput('');
  };

  const isFreshConversation = messages.length === 1 && messages[0].id === 'welcome-lign-ai';

  return (
    <>
      {/* FLOATING INTERACTIVE ICON-ONLY BUBBLE — WHITE THEME WITH GEMINI LUMINOUS RING */}
      {!isOpen && (
        <div className="fixed bottom-5 right-4 sm:bottom-6 sm:right-6 z-[65] flex items-center gap-2.5">
          {showNoSelectionPrompt && !promptDismissed && totalCartItems === 0 && (
            <div className="relative p-[1.5px] rounded-full bg-gradient-to-r from-[#4285F4]/55 via-[#9B72CB]/55 to-[#D96570]/55 shadow-[0_12px_30px_-8px_rgba(66,133,244,0.28)] ios-toast-enter">
              <div className="inline-flex items-center gap-1.5 pl-3.5 pr-2 py-2 rounded-full bg-white/96 backdrop-blur-xl text-[#1F1F1F]">
                <button
                  type="button"
                  onClick={() => {
                    setPromptDismissed(true);
                    setIsOpen(true);
                  }}
                  className="text-xs font-semibold tracking-tight whitespace-nowrap lya-gemini-gradient-text cursor-pointer"
                >
                  Demander à {ASSISTANT_NAME}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setPromptDismissed(true);
                  }}
                  aria-label="Masquer le message"
                  className="w-5 h-5 rounded-full inline-flex items-center justify-center text-[#5F6368] hover:bg-[#F0F4F9] hover:text-[#1F1F1F] lign-transition"
                >
                  <X className="w-3 h-3" strokeWidth={2} />
                </button>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              setPromptDismissed(true);
              setIsOpen(true);
            }}
            aria-label={`Demander à ${ASSISTANT_NAME}`}
            className="relative w-14 h-14 rounded-full p-[2px] flex items-center justify-center cursor-pointer group shrink-0 focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
          >
            {/* Soft ambient Gemini halo */}
            <span
              aria-hidden="true"
              className="absolute -inset-1.5 rounded-full blur-md lya-gemini-halo pointer-events-none"
            />
            {/* Rotating subtle iridescent prism border */}
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-full lya-gemini-ring-spin opacity-85 group-hover:opacity-100 transition-opacity"
            />
            {/* Pure white inner orb */}
            <span className="relative w-full h-full rounded-full bg-white shadow-[0_6px_20px_-6px_rgba(31,31,31,0.18)] flex items-center justify-center">
              <LyaAssistantIcon
                gradId="lya-fab-grad"
                className="w-7 h-7 group-hover:scale-105 transition-transform duration-200"
              />
            </span>
          </button>
        </div>
      )}

      {/* LYA WHITE-THEME POP-UP SHEET INSPIRED BY GEMINI — SWIPE DOWN, CLICK OUTSIDE, OR X TO CLOSE */}
      {isOpen && (
        <div
          className="fixed inset-0 z-[70] bg-[#0F172A]/28 backdrop-blur-[6px] flex items-end justify-end p-0 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="lign-ai-assistant-title"
          onClick={() => setIsOpen(false)}
        >
          <SwipeableSheet
            onClose={() => setIsOpen(false)}
            className="relative w-full sm:max-w-[440px] h-[88dvh] sm:h-[650px] sm:max-h-[86dvh] rounded-t-[28px] sm:rounded-[28px] bg-white border border-[#E3E8F0] shadow-[0_24px_64px_-12px_rgba(26,115,232,0.16),0_12px_32px_-8px_rgba(15,23,42,0.16)] ios-sheet-enter flex flex-col overflow-hidden text-[#1F1F1F]"
          >
            {/* Subtle Gemini luminous spectrum top edge */}
            <div
              aria-hidden="true"
              className="h-[2.5px] w-full bg-gradient-to-r from-[#4285F4] via-[#9B72CB] to-[#D96570] shrink-0"
            />

            {/* Header & Swipe Handle */}
            <div
              data-swipe-handle="true"
              className="bg-white/92 backdrop-blur-xl border-b border-[#EEF2F6] shrink-0 touch-none cursor-grab active:cursor-grabbing select-none"
            >
              <div className="pt-2.5 pb-0.5 flex justify-center" aria-hidden="true">
                <div className="w-9 h-1 rounded-full bg-[#D2D9E3]" />
              </div>
              <div className="px-4 sm:px-5 py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative w-10 h-10 rounded-full p-[1.5px] shrink-0">
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full lya-gemini-ring-spin opacity-80"
                    />
                    <span className="relative w-full h-full rounded-full bg-white flex items-center justify-center">
                      <LyaAssistantIcon gradId="lya-header-grad" className="w-6 h-6" />
                    </span>
                  </div>
                  <div className="min-w-0">
                    <h2
                      id="lign-ai-assistant-title"
                      className="text-[15px] font-bold tracking-[-0.015em] text-[#1F1F1F] truncate"
                    >
                      {ASSISTANT_NAME}
                    </h2>
                    <p className="text-[11.5px] text-[#5F6368] truncate">
                      Assistante shopping &amp; guide LIGN
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleReset}
                    aria-label="Nouvelle conversation"
                    title="Nouvelle conversation"
                    className="w-9 h-9 rounded-full bg-[#F0F4F9] hover:bg-[#E4EBF5] text-[#444746] hover:text-[#1F1F1F] flex items-center justify-center lign-transition"
                  >
                    <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.9} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    aria-label="Fermer Lya"
                    className="w-9 h-9 rounded-full bg-[#F0F4F9] hover:bg-[#1F1F1F] hover:text-white text-[#444746] flex items-center justify-center lign-transition"
                  >
                    <X className="w-4 h-4" strokeWidth={2} />
                  </button>
                </div>
              </div>
            </div>

            {/* Live Quick Checkout Ribbon when cart has items */}
            {totalCartItems > 0 && (
              <div className="px-4 py-2.5 bg-[#F8FAFD] border-b border-[#EEF2F6] flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2 min-w-0 text-xs">
                  <ShoppingBag className="w-3.5 h-3.5 text-[#1A73E8] shrink-0" strokeWidth={1.9} />
                  <span className="font-semibold text-[#1F1F1F] truncate">
                    Panier ({totalCartItems}) ·{' '}
                    <span className="font-mono-tabular text-[#1A73E8]">
                      {formatFCFA(totalCartFcfa)}
                    </span>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onOpenCheckout();
                  }}
                  className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#14213D] hover:bg-[#0D172B] text-white text-[11px] font-semibold shrink-0 lign-transition"
                >
                  <span>Payer</span>
                  <ArrowRight className="w-3 h-3" strokeWidth={2} />
                </button>
              </div>
            )}

            {/* Chat Messages Feed — Airy White Canvas */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-5 space-y-5 bg-white">
              {/* Gemini-inspired gradient greeting header on fresh chat */}
              {isFreshConversation && (
                <div className="pt-1 pb-2 space-y-1.5">
                  <p className="text-[22px] sm:text-[24px] font-bold tracking-[-0.025em] leading-tight lya-gemini-gradient-text">
                    Bonjour, je suis {ASSISTANT_NAME}
                  </p>
                  <p className="text-[13px] text-[#5F6368] leading-relaxed">
                    Comment puis-je composer votre panier ou vous aider aujourd’hui ?
                  </p>
                </div>
              )}

              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                const addedTotal = (msg.addedItems || []).reduce(
                  (sum, it) => sum + it.product.priceFcfa * it.quantity,
                  0
                );

                if (isUser) {
                  return (
                    <div key={msg.id} className="flex justify-end">
                      <div className="max-w-[85%] rounded-[22px] rounded-tr-[6px] bg-[#F0F4F9] px-4 py-2.5 text-[13.5px] leading-relaxed text-[#1F1F1F]">
                        <p className="whitespace-pre-line">{msg.text}</p>
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={msg.id} className="flex flex-col items-start gap-2.5">
                    <div className="flex items-start gap-3 w-full">
                      <div className="w-7 h-7 rounded-full bg-[#F8FAFD] border border-[#E3E8F0] flex items-center justify-center shrink-0 mt-0.5">
                        <LyaAssistantIcon gradId={`lya-msg-${msg.id}`} className="w-4.5 h-4.5" />
                      </div>

                      <div className="min-w-0 flex-1 space-y-3">
                        <div
                          className={`text-[13.5px] leading-relaxed ${
                            msg.isError
                              ? 'rounded-[16px] bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 text-[#991B1B]'
                              : 'text-[#1F1F1F]'
                          }`}
                        >
                          <p className="whitespace-pre-line">{msg.text}</p>
                        </div>

                        {/* Auto-added Cart Summary Card — Clean White Elevation */}
                        {msg.addedItems && msg.addedItems.length > 0 && (
                          <div className="rounded-[20px] bg-[#F8FAFD] border border-[#E3E8F0] p-3.5 space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#15803D]">
                                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                                {msg.cartAction === 'REPLACE'
                                  ? 'Nouveau panier prêt'
                                  : 'Ajouté automatiquement au panier'}
                              </span>
                              <span className="font-mono-tabular text-xs font-bold text-[#1F1F1F]">
                                {formatFCFA(addedTotal)}
                              </span>
                            </div>

                            <div className="space-y-1.5">
                              {msg.addedItems.map((entry, idx) => (
                                <div
                                  key={`${entry.product.id}-${entry.size}-${idx}`}
                                  className="flex items-center gap-2.5 p-2 rounded-[14px] bg-white border border-[#EEF2F6]"
                                >
                                  <img
                                    src={entry.product.image}
                                    alt={entry.product.name}
                                    referrerPolicy="no-referrer"
                                    className="w-10 h-12 rounded-[9px] object-cover shrink-0 bg-[#F0F4F9]"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <p className="text-xs font-semibold text-[#1F1F1F] truncate">
                                      {entry.product.name}
                                    </p>
                                    <p className="font-mono-tabular text-[10.5px] text-[#5F6368]">
                                      Taille {entry.size} · Qté {entry.quantity}
                                      {entry.isTryOn3070 ? ' · Essai 30/70' : ''}
                                    </p>
                                    {entry.reason && (
                                      <p className="text-[10.5px] text-[#5F6368] truncate mt-0.5">
                                        {entry.reason}
                                      </p>
                                    )}
                                  </div>
                                  <span className="font-mono-tabular text-[11px] font-bold text-[#1F1F1F] shrink-0">
                                    {formatFCFA(entry.product.priceFcfa * entry.quantity)}
                                  </span>
                                </div>
                              ))}
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                setIsOpen(false);
                                onOpenCheckout();
                              }}
                              className="w-full py-2.5 px-4 rounded-full bg-[#14213D] hover:bg-[#0D172B] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 shadow-[0_8px_20px_-8px_rgba(20,33,61,0.45)] lign-transition"
                            >
                              <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.9} />
                              <span>Passer au paiement</span>
                              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.9} />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Contextual Quick Prompts — Clean Gemini Suggestion Chips */}
                    {msg.suggestedPrompts && msg.suggestedPrompts.length > 0 && (
                      <div className="pl-10 flex flex-wrap gap-2 w-full">
                        {msg.suggestedPrompts.map((prompt) => (
                          <button
                            key={prompt}
                            type="button"
                            disabled={isLoading}
                            onClick={() => void sendMessage(prompt)}
                            className="px-3.5 py-2 rounded-[14px] bg-[#F8FAFD] hover:bg-[#EDF3FC] text-[#1F1F1F] border border-[#E3E8F0] hover:border-[#C2D7FA] text-[12px] font-medium lign-transition text-left"
                          >
                            {prompt}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Gemini-inspired Luminous Shimmer Thinking State */}
              {isLoading && (
                <div className="flex items-start gap-3">
                  <div className="relative w-7 h-7 rounded-full p-[1.5px] shrink-0 mt-0.5">
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full lya-gemini-ring-spin"
                    />
                    <span className="relative w-full h-full rounded-full bg-white flex items-center justify-center">
                      <LyaAssistantIcon gradId="lya-loading-grad" className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="flex-1 space-y-2 pt-1 max-w-[260px]">
                    <p className="text-[11.5px] font-medium text-[#5F6368]">
                      {ASSISTANT_NAME} prépare votre sélection…
                    </p>
                    <div className="h-2.5 w-full rounded-full lya-gemini-shimmer-bar" />
                    <div className="h-2.5 w-4/5 rounded-full lya-gemini-shimmer-bar" />
                    <div className="h-2.5 w-3/5 rounded-full lya-gemini-shimmer-bar" />
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Gemini-inspired Floating Light Composer Bar */}
            <div className="px-3.5 pt-2.5 pb-3.5 pb-safe bg-white border-t border-[#EEF2F6] shrink-0">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendMessage(input);
                }}
                className="lya-gemini-focus-shell flex items-center gap-2 rounded-full bg-[#F0F4F9] border border-[#E3E8F0] pl-4 pr-1.5 py-1.5 transition-all duration-200"
              >
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Demander à Lya un outfit, budget ou conseil…"
                  disabled={isLoading}
                  className="flex-1 min-w-0 bg-transparent text-[13px] text-[#1F1F1F] placeholder:text-[#5F6368] outline-none shadow-none focus:!shadow-none"
                />
                <button
                  type="submit"
                  disabled={isLoading || !input.trim()}
                  aria-label="Envoyer"
                  className="w-9 h-9 rounded-full bg-gradient-to-tr from-[#1A73E8] via-[#7C5CD6] to-[#D96570] hover:brightness-105 disabled:opacity-35 disabled:grayscale text-white flex items-center justify-center shrink-0 shadow-sm lign-transition"
                >
                  <ArrowUp className="w-4 h-4" strokeWidth={2.2} />
                </button>
              </form>
            </div>
          </SwipeableSheet>
        </div>
      )}
    </>
  );
};
