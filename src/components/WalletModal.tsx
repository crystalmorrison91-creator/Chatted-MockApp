import React, { useState } from 'react';
import { AuthUser, CreditPackage, DepositMethod, DepositRequest, PlatformSettings } from '../types';
import { X, Coins, Crown, Copy, CheckCircle2, Clock, XCircle, Send, Check, ExternalLink } from 'lucide-react';
import { showToast } from '../utils/toast';
import { parseApiJson } from '../utils/api';
import { formatAccountContact } from '../utils/savedAccounts';
import { ALL_SUBSCRIPTION_FEATURES, DEFAULT_SUBSCRIPTION_FEATURES } from '../utils/randomUsers';

interface WalletModalProps {
  authToken: string;
  user: AuthUser;
  settings: PlatformSettings;
  depositMethods: DepositMethod[];
  myDeposits: DepositRequest[];
  initialMode?: 'credits' | 'vip';
  onClose: () => void;
  onDepositsUpdated: (deposits: DepositRequest[]) => void;
}

export const WalletModal: React.FC<WalletModalProps> = ({
  authToken,
  user,
  settings,
  depositMethods,
  myDeposits,
  initialMode = 'credits',
  onClose,
  onDepositsUpdated
}) => {
  const activePackages = settings.packages.filter((p) => p.isActive);
  const [purchaseType, setPurchaseType] = useState<'pack' | 'custom' | 'vip'>(
    initialMode === 'vip' ? 'vip' : activePackages.length > 0 ? 'pack' : 'custom'
  );
  const [selectedPackage, setSelectedPackage] = useState<CreditPackage | null>(activePackages[0] || null);
  const [customCredits, setCustomCredits] = useState<number>(50);
  const [selectedMethodId, setSelectedMethodId] = useState<string>(depositMethods[0]?.id || '');
  const [referenceNote, setReferenceNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const selectedMethod = depositMethods.find((m) => m.id === selectedMethodId) || depositMethods[0];
  const isFreeUnlimited =
    user.role === 'admin' ||
    !settings.creditChatEnabled ||
    (settings.freeChatForPremium && user.isPremium);

  const vipPrice = Number(settings.subscriptionPriceUsd ?? 15);
  const vipDays = Math.max(1, settings.subscriptionDurationDays ?? 30);

  const computedCredits =
    purchaseType === 'vip'
      ? 0
      : purchaseType === 'custom'
        ? Math.max(1, customCredits)
        : selectedPackage?.credits || 50;
  const computedPrice =
    purchaseType === 'vip'
      ? vipPrice
      : purchaseType === 'custom'
        ? Number((computedCredits * settings.pricePerCreditUsd).toFixed(2))
        : selectedPackage?.priceUsd || 5;

  const freeBalance = user.freeCreditsBalance ?? 0;
  const paidBalance = user.paidCredits ?? Math.max(0, user.credits - freeBalance);

  const handleCopyDetails = (text: string) => {
    try {
      navigator.clipboard?.writeText(text);
      showToast('Payment details copied!', '📋');
    } catch {
      showToast('Ready to copy', '📋');
    }
  };

  const activePlanPaymentLink =
    purchaseType === 'vip'
      ? settings.subscriptionPaymentLink?.trim() || ''
      : purchaseType === 'pack'
        ? selectedPackage?.paymentLink?.trim() || ''
        : '';

  const handleSubmitDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMethod && !activePlanPaymentLink) {
      showToast('No active deposit method or payment link configured by Admin yet.', '⚠️');
      return;
    }
    if (!referenceNote.trim()) {
      showToast('Enter payment reference / transaction ID', '⚠️');
      return;
    }

    setSubmitting(true);
    try {
      const resp = await fetch('/api/deposits', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({
          methodId: selectedMethod ? selectedMethod.id : 'direct-payment-link',
          packageId:
            purchaseType === 'vip'
              ? 'vip-subscription'
              : purchaseType === 'pack'
                ? selectedPackage?.id
                : undefined,
          amountUsd: computedPrice,
          creditsRequested: computedCredits,
          includesPremium:
            purchaseType === 'vip' ||
            (purchaseType === 'pack' && Boolean(selectedPackage?.includesPremium)),
          referenceNote: referenceNote.trim()
        })
      });
      const data = await parseApiJson(resp);
      if (!resp.ok) {
        showToast(data.message || data.error || 'Could not submit deposit request.', '⚠️');
        return;
      }
      onDepositsUpdated(data.myDeposits || []);
      setReferenceNote('');
      showToast(
        purchaseType === 'vip'
          ? 'VIP Subscription payment submitted! Waiting for Admin approval.'
          : 'Coin payment submitted! Waiting for Admin approval.',
        '✅'
      );
    } catch {
      showToast('Network error submitting payment.', '⚠️');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs select-none overflow-y-auto overscroll-contain">
      <div className="w-full max-w-md bg-white dark:bg-neutral-900 rounded-3xl shadow-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden flex flex-col max-h-[90dvh]">
        {/* Header */}
        <div className="shrink-0 px-5 py-4 border-b border-neutral-100 dark:border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Coins className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-neutral-900 dark:text-white leading-tight">
                Chat Credits & VIP Top Up
              </h3>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                {formatAccountContact(user)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-500 hover:text-neutral-900 dark:hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y no-scrollbar">
          {/* Balance Banner */}
          <div className="p-4 rounded-2xl bg-gradient-to-tr from-[#007aff] to-[#25d366] text-white shadow-md flex items-center justify-between">
            <div>
              <span className="text-[11px] uppercase tracking-wider font-bold text-white/80">
                Available Balance
              </span>
              <div className="text-3xl font-extrabold mt-0.5 flex items-baseline gap-1.5">
                <span>{user.role === 'admin' ? 'Unlimited' : user.credits}</span>
                {user.role !== 'admin' && (
                  <span className="text-xs font-semibold text-white/85">credits</span>
                )}
              </div>
              {user.role !== 'admin' && (
                <p className="text-[10px] text-white/85 mt-0.5">
                  Paid: {paidBalance} · Free Daily: {freeBalance}
                </p>
              )}
              <p className="text-[11px] text-white/90 mt-1">
                {isFreeUnlimited
                  ? user.isPremium && settings.freeChatForPremium
                    ? 'Premium Free Chatting Active'
                    : 'Free Chat Mode Active'
                  : `${settings.creditsPerMessage} credit${settings.creditsPerMessage === 1 ? '' : 's'} per message sent`}
              </p>
            </div>

            {user.isPremium && (
              <div className="px-3 py-1.5 rounded-xl bg-white/20 backdrop-blur-xs flex items-center gap-1.5 text-xs font-bold">
                <Crown className="w-4 h-4 text-amber-300" />
                <span>{user.isOnTrial ? 'Trial' : 'Premium'}</span>
              </div>
            )}
          </div>

          {/* Mode Selector Tabs */}
          <div className="grid grid-cols-3 gap-1.5 bg-neutral-100 dark:bg-neutral-800 p-1 rounded-xl text-xs font-bold">
            <button
              type="button"
              onClick={() => setPurchaseType('pack')}
              className={`py-1.5 rounded-lg transition cursor-pointer ${
                purchaseType === 'pack'
                  ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-xs'
                  : 'text-neutral-500'
              }`}
            >
              Credit Packs
            </button>
            <button
              type="button"
              onClick={() => setPurchaseType('custom')}
              className={`py-1.5 rounded-lg transition cursor-pointer ${
                purchaseType === 'custom'
                  ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-xs'
                  : 'text-neutral-500'
              }`}
            >
              Custom Amount
            </button>
            <button
              type="button"
              onClick={() => setPurchaseType('vip')}
              className={`py-1.5 rounded-lg transition cursor-pointer flex items-center justify-center gap-1 ${
                purchaseType === 'vip'
                  ? 'bg-amber-500 text-white shadow-xs'
                  : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              <Crown className="w-3.5 h-3.5" />
              <span>VIP Plan</span>
            </button>
          </div>

          {/* Selection Body */}
          {purchaseType === 'vip' ? (
            <div className="p-4 rounded-2xl border-2 border-amber-400 bg-amber-50/70 dark:bg-amber-950/25 space-y-3">
              <div className="flex items-center justify-between">
                <div className="font-extrabold text-sm text-neutral-900 dark:text-white flex items-center gap-1.5">
                  <Crown className="w-4 h-4 text-amber-500" />
                  <span>VIP Subscription ({vipDays} Days)</span>
                </div>
                <span className="text-base font-extrabold text-amber-600 tabular-nums">
                  ${vipPrice.toFixed(2)}
                </span>
              </div>
              <p className="text-xs text-neutral-600 dark:text-neutral-300">
                {settings.freeChatForPremium
                  ? `Full VIP membership & unlimited free chatting for ${vipDays} days upon Admin approval.`
                  : `VIP badge and subscription plan features for ${vipDays} days upon Admin approval.`}
              </p>

              {/* Complete App Features Checklist (All 13 Features Listed) */}
              <div className="pt-2 border-t border-amber-300/60 dark:border-amber-800/50 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-bold text-amber-800 dark:text-amber-300">
                  <span>All App Features in VIP Plan ({ALL_SUBSCRIPTION_FEATURES.length})</span>
                  <span>
                    {
                      ALL_SUBSCRIPTION_FEATURES.filter((feat) => {
                        const map = settings.subscriptionFeatures || DEFAULT_SUBSCRIPTION_FEATURES;
                        if (feat.key === 'freeChat') {
                          return Boolean(settings.freeChatForPremium && (map.freeChat ?? true));
                        }
                        return Boolean(map[feat.key] ?? true);
                      }).length
                    }{' '}
                    / {ALL_SUBSCRIPTION_FEATURES.length} Active
                  </span>
                </div>
                <div className="space-y-1">
                  {ALL_SUBSCRIPTION_FEATURES.map((feat) => {
                    const map = settings.subscriptionFeatures || DEFAULT_SUBSCRIPTION_FEATURES;
                    const enabled =
                      feat.key === 'freeChat'
                        ? Boolean(settings.freeChatForPremium && (map.freeChat ?? true))
                        : Boolean(map[feat.key] ?? true);
                    return (
                      <div
                        key={feat.key}
                        className={`px-2.5 py-1.5 rounded-lg border flex items-start gap-2 text-[11px] ${
                          enabled
                            ? 'border-amber-300/70 dark:border-amber-800/60 bg-white/80 dark:bg-neutral-900/70 text-neutral-900 dark:text-white'
                            : 'border-neutral-200/80 dark:border-neutral-800 bg-neutral-100/60 dark:bg-neutral-900/40 text-neutral-400'
                        }`}
                      >
                        {enabled ? (
                          <Check className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 text-neutral-400 shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="font-bold leading-snug">{feat.label}</div>
                          <div className="text-[10px] opacity-75 leading-snug">{feat.description}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {settings.subscriptionPaymentLink?.trim() && (
                <a
                  href={settings.subscriptionPaymentLink.trim()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 w-full py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-xs transition"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Pay VIP Subscription Online</span>
                </a>
              )}
            </div>
          ) : purchaseType === 'pack' && activePackages.length > 0 ? (
            <div className="space-y-2.5">
              {activePackages.map((pack) => {
                const selected = selectedPackage?.id === pack.id;
                const getPackFeatEnabled = (key: (typeof ALL_SUBSCRIPTION_FEATURES)[number]['key']) => {
                  if (pack.features && typeof pack.features[key] === 'boolean') {
                    return Boolean(pack.features[key]);
                  }
                  if (pack.includesPremium) return true;
                  return (
                    key === 'allMessagingApps' ||
                    key === 'smartConversationCreator' ||
                    key === 'aiChatHistory' ||
                    key === 'mediaAndMessageEditing' ||
                    key === 'automatedReplies' ||
                    key === 'groupDiscussions' ||
                    key === 'storiesAndTikTokProfile' ||
                    key === 'navAndPwaControls'
                  );
                };
                const enabledCount = ALL_SUBSCRIPTION_FEATURES.filter((feat) =>
                  getPackFeatEnabled(feat.key)
                ).length;

                return (
                  <div
                    key={pack.id}
                    onClick={() => setSelectedPackage(pack)}
                    className={`p-3.5 rounded-xl border-2 cursor-pointer transition space-y-2.5 ${
                      selected
                        ? 'border-[#007aff] bg-blue-50/70 dark:bg-blue-950/30'
                        : 'border-neutral-200 dark:border-neutral-800 hover:border-neutral-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-neutral-900 dark:text-white flex items-center gap-1.5">
                          <span>{pack.label}</span>
                          {pack.includesPremium && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[10px] font-extrabold">
                              VIP ({vipDays}d)
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-neutral-500 tabular-nums">
                          {pack.credits} Coins · {enabledCount}/{ALL_SUBSCRIPTION_FEATURES.length} Features Included
                        </div>
                      </div>
                      <span className="text-sm font-extrabold text-[#007aff] shrink-0 tabular-nums">
                        ${pack.priceUsd.toFixed(2)}
                      </span>
                    </div>

                    {/* All 13 App Features Shown Inside This Plan */}
                    <div className="pt-2 border-t border-neutral-200/70 dark:border-neutral-800 space-y-1">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                        All App Features ({ALL_SUBSCRIPTION_FEATURES.length})
                      </div>
                      <div className="grid grid-cols-1 gap-1">
                        {ALL_SUBSCRIPTION_FEATURES.map((feat) => {
                          const included = getPackFeatEnabled(feat.key);
                          return (
                            <div
                              key={feat.key}
                              className={`px-2 py-1 rounded-md flex items-center justify-between gap-2 text-[10.5px] ${
                                included
                                  ? 'bg-blue-500/8 text-neutral-900 dark:text-neutral-100 font-semibold'
                                  : 'bg-neutral-100/70 dark:bg-neutral-800/40 text-neutral-400'
                              }`}
                            >
                              <span className="flex items-center gap-1.5 min-w-0">
                                {included ? (
                                  <Check className="w-3 h-3 text-[#007aff] shrink-0" />
                                ) : (
                                  <XCircle className="w-3 h-3 text-neutral-400 shrink-0" />
                                )}
                                <span className="truncate">{feat.label}</span>
                              </span>
                              <span
                                className={`text-[9.5px] font-bold shrink-0 ${
                                  included ? 'text-[#007aff]' : 'text-amber-600/80 dark:text-amber-400/80'
                                }`}
                              >
                                {included ? 'Included' : 'VIP / Higher Tier'}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {pack.paymentLink?.trim() && (
                      <a
                        href={pack.paymentLink.trim()}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="w-full py-1.5 px-3 rounded-lg bg-[#007aff] hover:bg-[#0066d6] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Pay via Payment Link (${pack.priceUsd.toFixed(2)})</span>
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/50 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1.5">
                  Coins to Buy (${settings.pricePerCreditUsd.toFixed(2)} / coin)
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min={1}
                    max={100000}
                    value={customCredits}
                    onChange={(e) => setCustomCredits(Math.max(1, Number(e.target.value) || 1))}
                    className="flex-1 px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm font-bold tabular-nums"
                  />
                  <span className="text-sm font-extrabold text-[#007aff] tabular-nums">
                    = ${computedPrice.toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Complete 13 App Features Reference for Custom Coin Top-Up */}
              <div className="pt-2 border-t border-neutral-200 dark:border-neutral-700 space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                  All App Features ({ALL_SUBSCRIPTION_FEATURES.length})
                </div>
                <div className="grid grid-cols-1 gap-1">
                  {ALL_SUBSCRIPTION_FEATURES.map((feat) => {
                    const coinIncluded =
                      feat.key !== 'freeChat' &&
                      feat.key !== 'bulkScreenshots' &&
                      feat.key !== 'liveStreamHost';
                    return (
                      <div
                        key={feat.key}
                        className={`px-2 py-1 rounded-md flex items-center justify-between gap-2 text-[10.5px] ${
                          coinIncluded
                            ? 'bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-100 font-semibold'
                            : 'bg-neutral-100/70 dark:bg-neutral-900/40 text-neutral-400'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 min-w-0">
                          {coinIncluded ? (
                            <Check className="w-3 h-3 text-emerald-600 shrink-0" />
                          ) : (
                            <Crown className="w-3 h-3 text-amber-500 shrink-0" />
                          )}
                          <span className="truncate">{feat.label}</span>
                        </span>
                        <span
                          className={`text-[9.5px] font-bold shrink-0 ${
                            coinIncluded ? 'text-emerald-600' : 'text-amber-600'
                          }`}
                        >
                          {coinIncluded ? 'With Coins' : 'VIP Plan'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Deposit Method Selection */}
          <form onSubmit={handleSubmitDeposit} className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1.5">
                Payment / Deposit Method
              </label>
              {depositMethods.length === 0 && !activePlanPaymentLink ? (
                <div className="p-3 rounded-xl border border-amber-200 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-900 text-xs text-amber-700 dark:text-amber-300">
                  No deposit methods are active yet. Ask Admin to configure a deposit method or payment link.
                </div>
              ) : depositMethods.length === 0 && activePlanPaymentLink ? (
                <div className="p-3 rounded-xl border border-blue-200 bg-blue-50 dark:bg-blue-950/30 dark:border-blue-900 text-xs text-blue-700 dark:text-blue-300">
                  Pay using the plan payment link above, then paste your receipt/transaction reference below.
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-1.5">
                    {depositMethods.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setSelectedMethodId(m.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                          selectedMethod?.id === m.id
                            ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 border-neutral-900'
                            : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700'
                        }`}
                      >
                        {m.name}
                      </button>
                    ))}
                  </div>

                  {selectedMethod && (
                    <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/70 border border-neutral-200 dark:border-neutral-700 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-neutral-900 dark:text-white">
                          {selectedMethod.accountName}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyDetails(selectedMethod.accountDetails)}
                          className="text-[#007aff] font-semibold flex items-center gap-1 hover:underline cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </button>
                      </div>
                      <p className="font-mono text-[11px] bg-white dark:bg-neutral-900 px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 break-all select-text">
                        {selectedMethod.accountDetails}
                      </p>
                      {selectedMethod.instructions && (
                        <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                          {selectedMethod.instructions}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                Transaction ID / Payment Reference *
              </label>
              <input
                type="text"
                required
                value={referenceNote}
                onChange={(e) => setReferenceNote(e.target.value)}
                placeholder="Paste payment reference or receipt ID..."
                className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-sm outline-none focus:border-[#007aff]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || (depositMethods.length === 0 && !activePlanPaymentLink)}
              className="w-full py-2.5 bg-[#25d366] hover:bg-[#128c7e] disabled:opacity-50 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition shadow-md cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>
                {submitting
                  ? 'Submitting...'
                  : purchaseType === 'vip'
                    ? `Submit VIP Upgrade ($${computedPrice.toFixed(2)} for ${vipDays}d)`
                    : `Submit Deposit ($${computedPrice.toFixed(2)} for ${computedCredits} Credits)`}
              </span>
            </button>
          </form>

          {/* My Deposit History */}
          {myDeposits.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-neutral-100 dark:border-neutral-800">
              <h4 className="text-xs font-bold text-neutral-700 dark:text-neutral-300">
                Your Recent Payments
              </h4>
              <div className="space-y-1.5">
                {myDeposits.slice(0, 6).map((dep) => {
                  const isSub = Boolean(
                    dep.includesPremium ||
                      dep.packageId === 'vip-subscription' ||
                      dep.paymentType === 'subscription' ||
                      dep.paymentType === 'bundle'
                  );
                  const isDeclined = dep.status === 'rejected' || dep.status === 'declined';
                  const daysLabel = dep.subscriptionDurationDays || vipDays;
                  const titleText =
                    isSub && dep.creditsRequested > 0
                      ? `VIP (${daysLabel}d) + ${dep.creditsRequested} Coins`
                      : isSub
                        ? `VIP Subscription (${daysLabel}d)`
                        : `${dep.creditsRequested} Coins`;

                  return (
                    <div
                      key={dep.id}
                      className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-200/70 dark:border-neutral-800 flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-bold text-neutral-900 dark:text-white tabular-nums">
                          {titleText} · ${dep.amountUsd.toFixed(2)}
                        </div>
                        <div className="text-[11px] text-neutral-500 truncate max-w-[210px]">
                          {dep.methodName} · Ref: {dep.referenceNote}
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold text-[10px] uppercase flex items-center gap-1 ${
                          dep.status === 'approved'
                            ? 'bg-emerald-500/15 text-emerald-600'
                            : isDeclined
                              ? 'bg-red-500/15 text-red-600'
                              : 'bg-amber-500/15 text-amber-600'
                        }`}
                      >
                        {dep.status === 'approved' ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : isDeclined ? (
                          <XCircle className="w-3 h-3" />
                        ) : (
                          <Clock className="w-3 h-3" />
                        )}
                        <span>{isDeclined ? 'Declined' : dep.status}</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
