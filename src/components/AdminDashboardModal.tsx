import React, { useState, useEffect, useCallback } from 'react';
import {
  AuthUser,
  AppType,
  PlatformSettings,
  DepositMethod,
  DepositRequest,
  AdminChatRecord,
  CreditPackage,
  SubscriptionFeatureKey,
  SubscriptionFeaturesConfig
} from '../types';
import {
  X,
  Shield,
  Coins,
  CreditCard,
  Users,
  MessageSquare,
  Plus,
  Trash2,
  Check,
  Crown,
  Save,
  RefreshCw,
  Pencil,
  Gift,
  Ban,
  UserX,
  Sparkles,
  Clock,
  Palette,
  Video,
  Upload,
  CheckSquare,
  Link2,
  Search,
  Layers,
  Cloud
} from 'lucide-react';
import { showToast } from '../utils/toast';
import { ConfirmModal } from './ConfirmModal';
import { parseApiJson } from '../utils/api';
import { fetchFirestoreUsersForAdmin } from '../firebase';
import {
  ALL_APP_LABELS,
  ALL_SUBSCRIPTION_FEATURES,
  DEFAULT_SUBSCRIPTION_FEATURES,
  getAppDisplayLabel
} from '../utils/randomUsers';

interface AdminDashboardModalProps {
  authToken: string;
  onClose: () => void;
  onSettingsSynced: (settings: PlatformSettings, depositMethods: DepositMethod[]) => void;
}

export const AdminDashboardModal: React.FC<AdminDashboardModalProps> = ({
  authToken,
  onClose,
  onSettingsSynced
}) => {
  const [activeTab, setActiveTab] = useState<'pricing' | 'branding' | 'deposits' | 'users' | 'subscribers' | 'chats'>('pricing');
  const [loading, setLoading] = useState(true);

  const [users, setUsers] = useState<AuthUser[]>([]);
  const [cloudSyncedUids, setCloudSyncedUids] = useState<Set<string>>(new Set());
  const [cloudOnlyUids, setCloudOnlyUids] = useState<Set<string>>(new Set());
  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [depositMethods, setDepositMethods] = useState<DepositMethod[]>([]);
  const [depositRequests, setDepositRequests] = useState<DepositRequest[]>([]);
  const [chats, setChats] = useState<AdminChatRecord[]>([]);

  // Users & Subscribers filters
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [userStatusFilter, setUserStatusFilter] = useState<
    'all' | 'subscribers' | 'vip' | 'trial' | 'free' | 'expired' | 'blocked'
  >('all');

  // New deposit method form
  const [methodName, setMethodName] = useState('');
  const [accountName, setAccountName] = useState('');
  const [accountDetails, setAccountDetails] = useState('');
  const [instructions, setInstructions] = useState('');

  // Inline edit deposit method state
  const [editingMethodId, setEditingMethodId] = useState<string | null>(null);
  const [editMethodDraft, setEditMethodDraft] = useState<{
    name: string;
    accountName: string;
    accountDetails: string;
    instructions: string;
    isActive: boolean;
  }>({ name: '', accountName: '', accountDetails: '', instructions: '', isActive: true });

  // Gift credits inline state
  const [giftUserId, setGiftUserId] = useState<string | null>(null);
  const [giftAmount, setGiftAmount] = useState<number>(25);
  const [giftNote, setGiftNote] = useState<string>('');

  // Inline delete confirmation state (avoids window.confirm)
  const [confirmDeleteUserId, setConfirmDeleteUserId] = useState<string | null>(null);
  const [confirmDeleteAction, setConfirmDeleteAction] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null>(null);

  // Chat monitor filter
  const [selectedUserFilter, setSelectedUserFilter] = useState<string>('all');
  const [selectedAppFilter, setSelectedAppFilter] = useState<string>('all');
  const [expandedThreadId, setExpandedThreadId] = useState<string | null>(null);

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    try {
      const [resp, cloudUsers] = await Promise.all([
        fetch('/api/admin/overview', {
          headers: { Authorization: `Bearer ${authToken}` }
        }),
        fetchFirestoreUsersForAdmin().catch(() => [])
      ]);
      const data = await parseApiJson(resp);
      if (!resp.ok) {
        showToast(data.message || data.error || 'Failed to load admin overview', '⚠️');
        return;
      }
      const backendUsers: AuthUser[] = data.users || [];
      const seenUids = new Set(backendUsers.map((u) => u.uid));
      const seenEmails = new Set(backendUsers.map((u) => (u.email || '').trim().toLowerCase()).filter(Boolean));
      const nextCloudSynced = new Set<string>();
      const nextCloudOnly = new Set<string>();
      const mergedUsers: AuthUser[] = [...backendUsers];

      cloudUsers.forEach((cu) => {
        const lowerEmail = (cu.email || '').trim().toLowerCase();
        if (seenUids.has(cu.uid) || (lowerEmail && seenEmails.has(lowerEmail))) {
          nextCloudSynced.add(cu.uid);
          if (lowerEmail) {
            const matched = backendUsers.find((bu) => (bu.email || '').trim().toLowerCase() === lowerEmail);
            if (matched) nextCloudSynced.add(matched.uid);
          }
        } else {
          nextCloudSynced.add(cu.uid);
          nextCloudOnly.add(cu.uid);
          mergedUsers.push(cu);
        }
      });

      setUsers(mergedUsers);
      setCloudSyncedUids(nextCloudSynced);
      setCloudOnlyUids(nextCloudOnly);
      setSettings(data.settings || null);
      setDepositMethods(data.depositMethods || []);
      setDepositRequests(data.depositRequests || []);
      setChats(data.chats || []);
    } catch {
      showToast('Failed to reach admin API', '⚠️');
    } finally {
      setLoading(false);
    }
  }, [authToken]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const handleSaveSettings = async (nextSettings: PlatformSettings) => {
    try {
      const resp = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify(nextSettings)
      });
      const data = await parseApiJson(resp);
      if (!resp.ok) {
        showToast(data.message || data.error || 'Failed to update settings', '⚠️');
        return;
      }
      setSettings(data.settings);
      onSettingsSynced(data.settings, depositMethods.filter((m) => m.isActive));
      showToast('Settings & pricing saved!', '✅');
    } catch {
      showToast('Error saving settings', '⚠️');
    }
  };

  const handleAddDepositMethod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!methodName.trim() || !accountName.trim() || !accountDetails.trim()) return;
    try {
      const resp = await fetch('/api/admin/deposit-methods', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({
          name: methodName,
          accountName,
          accountDetails,
          instructions,
          isActive: true
        })
      });
      const data = await parseApiJson(resp);
      if (!resp.ok) {
        showToast(data.message || data.error || 'Failed to create deposit method', '⚠️');
        return;
      }
      setDepositMethods(data.depositMethods || []);
      if (settings) {
        onSettingsSynced(settings, (data.depositMethods || []).filter((m: DepositMethod) => m.isActive));
      }
      setMethodName('');
      setAccountName('');
      setAccountDetails('');
      setInstructions('');
      showToast('Deposit method added!', '💳');
    } catch {
      showToast('Failed to add deposit method', '⚠️');
    }
  };

  const startEditMethod = (m: DepositMethod) => {
    setEditingMethodId(m.id);
    setEditMethodDraft({
      name: m.name,
      accountName: m.accountName,
      accountDetails: m.accountDetails,
      instructions: m.instructions || '',
      isActive: m.isActive
    });
  };

  const handleSaveMethodEdit = async (id: string) => {
    try {
      const resp = await fetch(`/api/admin/deposit-methods/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify(editMethodDraft)
      });
      const data = await parseApiJson(resp);
      if (!resp.ok) {
        showToast(data.message || data.error || 'Failed to update deposit method', '⚠️');
        return;
      }
      setDepositMethods(data.depositMethods);
      if (settings) {
        onSettingsSynced(settings, data.depositMethods.filter((m: DepositMethod) => m.isActive));
      }
      setEditingMethodId(null);
      showToast('Deposit method updated!', '✅');
    } catch {
      showToast('Failed to update deposit method', '⚠️');
    }
  };

  const handleToggleMethodActive = async (method: DepositMethod) => {
    try {
      const resp = await fetch(`/api/admin/deposit-methods/${method.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({ isActive: !method.isActive })
      });
      const data = await parseApiJson(resp);
      if (resp.ok) {
        setDepositMethods(data.depositMethods);
        if (settings) {
          onSettingsSynced(settings, data.depositMethods.filter((m: DepositMethod) => m.isActive));
        }
      }
    } catch {
      showToast('Failed to update deposit method', '⚠️');
    }
  };

  const handleDeleteMethod = async (id: string) => {
    try {
      const resp = await fetch(`/api/admin/deposit-methods/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const data = await parseApiJson(resp);
      if (resp.ok) {
        setDepositMethods(data.depositMethods);
        if (settings) {
          onSettingsSynced(settings, data.depositMethods.filter((m: DepositMethod) => m.isActive));
        }
        showToast('Deposit method removed', '🗑️');
      }
    } catch {
      showToast('Failed to remove deposit method', '⚠️');
    }
  };

  const handleDepositDecision = async (id: string, decision: 'approved' | 'rejected') => {
    try {
      const resp = await fetch(`/api/admin/deposits/${id}/decision`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({ decision })
      });
      const data = await parseApiJson(resp);
      if (resp.ok) {
        setDepositRequests(data.depositRequests || []);
        setUsers(data.users || []);
        showToast(`Deposit ${decision}!`, decision === 'approved' ? '✅' : '❌');
      }
    } catch {
      showToast('Failed to process deposit decision', '⚠️');
    }
  };

  const handleUpdateUser = async (
    userId: string,
    patch: { addCredits?: number; isPremium?: boolean; isBlocked?: boolean; isDisabled?: boolean }
  ) => {
    try {
      const resp = await fetch(`/api/admin/users/${userId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify(patch)
      });
      const data = await parseApiJson(resp);
      if (!resp.ok) {
        showToast(data.message || data.error || 'Failed to update user', '⚠️');
        return;
      }
      setUsers(data.users || []);
      showToast('User account updated', '✅');
    } catch {
      showToast('Failed to update user', '⚠️');
    }
  };

  const handleGiftCredits = async (userId: string) => {
    try {
      const resp = await fetch(`/api/admin/users/${userId}/gift`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({ amount: giftAmount, note: giftNote.trim() })
      });
      const data = await parseApiJson(resp);
      if (!resp.ok) {
        showToast(data.message || data.error || 'Failed to send gift', '⚠️');
        return;
      }
      setUsers(data.users || []);
      setGiftUserId(null);
      setGiftAmount(25);
      setGiftNote('');
      showToast(`Gifted +${giftAmount} credits!`, '🎁');
    } catch {
      showToast('Failed to send gift credits', '⚠️');
    }
  };

  const handleDeleteUser = async (userId: string) => {
    try {
      const resp = await fetch(`/api/admin/users/${userId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const data = await parseApiJson(resp);
      if (!resp.ok) {
        showToast(data.message || data.error || 'Failed to delete user', '⚠️');
        return;
      }
      setUsers(data.users || []);
      setDepositRequests(data.depositRequests || []);
      setChats(data.chats || []);
      setConfirmDeleteUserId(null);
      showToast('User removed from database', '🗑️');
    } catch {
      showToast('Failed to delete user', '⚠️');
    }
  };

  const handleAddPackage = () => {
    if (!settings) return;
    const newPack: CreditPackage = {
      id: `pack_${Date.now()}`,
      label: 'New Pack (100 Credits)',
      credits: 100,
      priceUsd: 9.99,
      includesPremium: false,
      isActive: true,
      paymentLink: '',
      features: {
        freeChat: false,
        aiChatHistory: true,
        bulkScreenshots: false,
        liveStreamHost: false,
        groupDiscussions: true,
        voiceNotes: false,
        customBranding: false
      }
    };
    setSettings({ ...settings, packages: [...settings.packages, newPack] });
  };

  const currentFeaturesMap: SubscriptionFeaturesConfig = {
    ...DEFAULT_SUBSCRIPTION_FEATURES,
    ...(settings?.subscriptionFeatures || {})
  };
  const enabledFeaturesCount = ALL_SUBSCRIPTION_FEATURES.filter(
    (f) => currentFeaturesMap[f.key]
  ).length;
  const allFeaturesSelected = enabledFeaturesCount === ALL_SUBSCRIPTION_FEATURES.length;

  const handleToggleAllFeatures = (enableAll: boolean) => {
    if (!settings) return;
    const updated: SubscriptionFeaturesConfig = { ...DEFAULT_SUBSCRIPTION_FEATURES };
    ALL_SUBSCRIPTION_FEATURES.forEach((f) => {
      updated[f.key] = enableAll;
    });
    setSettings({
      ...settings,
      freeChatForPremium: enableAll,
      subscriptionFeatures: updated
    });
  };

  const handleToggleSingleFeature = (key: SubscriptionFeatureKey) => {
    if (!settings) return;
    const updated: SubscriptionFeaturesConfig = {
      ...DEFAULT_SUBSCRIPTION_FEATURES,
      ...(settings.subscriptionFeatures || {}),
      [key]: !currentFeaturesMap[key]
    };
    setSettings({
      ...settings,
      freeChatForPremium: key === 'freeChat' ? updated.freeChat : settings.freeChatForPremium,
      subscriptionFeatures: updated
    });
  };

  const handleAdminVideoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !settings) return;
    if (file.size > 12 * 1024 * 1024) {
      showToast('Video must be 12 MB or smaller, or paste a direct MP4 URL.', '⚠️');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSettings({ ...settings, defaultLiveStreamVideoUrl: reader.result });
        showToast('Default live stream video attached! Tap Save to publish.', '🎬');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const filteredChats = chats.filter((c) => {
    if (selectedUserFilter !== 'all' && c.ownerUid !== selectedUserFilter) return false;
    if (selectedAppFilter !== 'all' && c.appType !== selectedAppFilter) return false;
    return true;
  });

  const getExpiryMs = (raw?: string | null): number => {
    if (!raw) return 0;
    const ms = Date.parse(raw);
    return Number.isFinite(ms) ? ms : 0;
  };
  const nowMs = Date.now();
  const activeSubscribers = users.filter((u) => {
    const expMs = getExpiryMs(u.subscriptionExpiresAt);
    return u.isPremium && (!expMs || expMs > nowMs);
  });
  const paidVipSubscribers = activeSubscribers.filter((u) => !u.isOnTrial);
  const activeTrialSubscribers = activeSubscribers.filter((u) => Boolean(u.isOnTrial));
  const expiredSubscribers = users.filter((u) => {
    const expMs = getExpiryMs(u.subscriptionExpiresAt);
    return expMs > 0 && expMs <= nowMs;
  });
  const restrictedUsers = users.filter((u) => u.isBlocked || u.isDisabled);

  const filteredUsers = users.filter((u) => {
    if (userSearchQuery.trim()) {
      const q = userSearchQuery.trim().toLowerCase();
      const hay = `${u.displayName || ''} ${u.email || ''} ${u.uid || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    const expMs = getExpiryMs(u.subscriptionExpiresAt);
    const isSubActive = Boolean(u.isPremium && (!expMs || expMs > nowMs));
    const isExpired = Boolean(expMs > 0 && expMs <= nowMs);
    if (userStatusFilter === 'subscribers') return isSubActive;
    if (userStatusFilter === 'vip') return isSubActive && !u.isOnTrial;
    if (userStatusFilter === 'trial') return isSubActive && Boolean(u.isOnTrial);
    if (userStatusFilter === 'free') return !u.isPremium && u.role !== 'admin';
    if (userStatusFilter === 'expired') return isExpired;
    if (userStatusFilter === 'blocked') return Boolean(u.isBlocked || u.isDisabled);
    return true;
  });

  const pendingCount = depositRequests.filter((d) => d.status === 'pending').length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/70 backdrop-blur-xs select-none">
      <div className="w-full max-w-2xl bg-white dark:bg-neutral-900 rounded-3xl shadow-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-neutral-100 dark:border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#007aff]/15 text-[#007aff] flex items-center justify-center">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-neutral-900 dark:text-white leading-tight">
                Admin Control Center
              </h3>
              <p className="text-[11px] text-neutral-500">
                Pricing, Trials, Subscribers, Users, Payment Methods &amp; All Chats
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchOverview}
              className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 flex items-center justify-center hover:bg-neutral-200 cursor-pointer"
              title="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-500 hover:text-neutral-900 dark:hover:text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 py-2 border-b border-neutral-100 dark:border-neutral-800 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {[
            { id: 'pricing', label: 'Credit, Trials & Daily', icon: Coins },
            { id: 'branding', label: 'App, Video & VIP Features', icon: Palette },
            { id: 'deposits', label: `Payments${pendingCount ? ` (${pendingCount})` : ''}`, icon: CreditCard },
            { id: 'users', label: `Users (${users.length})`, icon: Users },
            { id: 'subscribers', label: `Subscribers (${activeSubscribers.length})`, icon: Crown },
            { id: 'chats', label: `All Chats (${chats.length})`, icon: MessageSquare }
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  const nextTab = tab.id as typeof activeTab;
                  setActiveTab(nextTab);
                  if (nextTab === 'subscribers') {
                    setUserStatusFilter('subscribers');
                  } else if (nextTab === 'users' && userStatusFilter === 'subscribers') {
                    setUserStatusFilter('all');
                  }
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 transition cursor-pointer ${
                  active
                    ? 'bg-[#007aff] text-white shadow-xs'
                    : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {loading || !settings ? (
            <div className="py-16 text-center text-sm text-neutral-400">
              Loading admin console...
            </div>
          ) : activeTab === 'pricing' ? (
            /* TAB 1: CREDIT GATING, SUBSCRIPTION EXPIRY, FREE TRIAL & DAILY FREE CREDITS */
            <div className="space-y-4">
              {/* Feature Toggles */}
              <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 divide-y divide-neutral-100 dark:divide-neutral-800 overflow-hidden">
                <div
                  onClick={() =>
                    handleSaveSettings({
                      ...settings,
                      creditChatEnabled: !settings.creditChatEnabled
                    })
                  }
                  className="p-3.5 flex items-center justify-between cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/40"
                >
                  <div>
                    <div className="text-sm font-bold text-neutral-900 dark:text-white">
                      Require Credits for Chatting
                    </div>
                    <p className="text-xs text-neutral-500">
                      Users can only send messages when they have enough credits.
                    </p>
                  </div>
                  <div
                    className={`w-12 h-6 rounded-full p-0.5 transition flex items-center shrink-0 ${
                      settings.creditChatEnabled ? 'bg-[#34c759] justify-end' : 'bg-neutral-300 dark:bg-neutral-700 justify-start'
                    }`}
                  >
                    <div className="w-5 h-5 rounded-full bg-white shadow-xs" />
                  </div>
                </div>

                <div
                  onClick={() =>
                    handleSaveSettings({
                      ...settings,
                      freeChatForPremium: !settings.freeChatForPremium
                    })
                  }
                  className="p-3.5 flex items-center justify-between cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/40"
                >
                  <div>
                    <div className="text-sm font-bold text-neutral-900 dark:text-white flex items-center gap-1.5">
                      <Crown className="w-4 h-4 text-amber-500" />
                      <span>Free Chatting for Premium Subscribers</span>
                    </div>
                    <p className="text-xs text-neutral-500">
                      Active VIP & Free Trial users chat without spending credits.
                    </p>
                  </div>
                  <div
                    className={`w-12 h-6 rounded-full p-0.5 transition flex items-center shrink-0 ${
                      settings.freeChatForPremium ? 'bg-[#34c759] justify-end' : 'bg-neutral-300 dark:bg-neutral-700 justify-start'
                    }`}
                  >
                    <div className="w-5 h-5 rounded-full bg-white shadow-xs" />
                  </div>
                </div>
              </div>

              {/* Unit Rates */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/50">
                  <label className="block text-xs font-bold text-neutral-600 dark:text-neutral-300 mb-1">
                    Credits Per Message
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={1000}
                    value={settings.creditsPerMessage}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        creditsPerMessage: Math.max(0, Number(e.target.value) || 0)
                      })
                    }
                    className="w-full px-3 py-1.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm font-bold"
                  />
                </div>
                <div className="p-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/50">
                  <label className="block text-xs font-bold text-neutral-600 dark:text-neutral-300 mb-1">
                    Price Per Credit (USD)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    max={1000}
                    value={settings.pricePerCreditUsd}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        pricePerCreditUsd: Math.max(0, Number(e.target.value) || 0)
                      })
                    }
                    className="w-full px-3 py-1.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm font-bold"
                  />
                </div>
              </div>

              {/* Subscription Period & Free Trial Setup */}
              <div className="p-4 rounded-2xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/50 dark:bg-amber-950/15 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Subscription Expiration & Free Trial</span>
                  </div>
                  <label className="flex items-center gap-1.5 text-xs font-bold text-neutral-700 dark:text-neutral-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.freeTrialEnabled}
                      onChange={(e) =>
                        setSettings({ ...settings, freeTrialEnabled: e.target.checked })
                      }
                    />
                    <span>Enable Free Trial</span>
                  </label>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-neutral-600 dark:text-neutral-400 mb-1">
                      VIP Price ($)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={settings.subscriptionPriceUsd}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          subscriptionPriceUsd: Math.max(0, Number(e.target.value) || 0)
                        })
                      }
                      className="w-full px-2.5 py-1.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-neutral-600 dark:text-neutral-400 mb-1">
                      VIP Period (Days)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={3650}
                      value={settings.subscriptionDurationDays}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          subscriptionDurationDays: Math.max(1, Number(e.target.value) || 1)
                        })
                      }
                      className="w-full px-2.5 py-1.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-neutral-600 dark:text-neutral-400 mb-1">
                      Trial Days
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={365}
                      value={settings.freeTrialDays}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          freeTrialDays: Math.max(1, Number(e.target.value) || 1)
                        })
                      }
                      className="w-full px-2.5 py-1.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-neutral-600 dark:text-neutral-400 mb-1">
                      Trial Credits
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={10000}
                      value={settings.freeTrialCredits}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          freeTrialCredits: Math.max(0, Number(e.target.value) || 0)
                        })
                      }
                      className="w-full px-2.5 py-1.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-neutral-600 dark:text-neutral-400 mb-1 flex items-center gap-1">
                    <Link2 className="w-3.5 h-3.5 text-amber-600" />
                    <span>VIP Subscription Payment Link (URL)</span>
                  </label>
                  <input
                    type="url"
                    value={settings.subscriptionPaymentLink || ''}
                    onChange={(e) =>
                      setSettings({ ...settings, subscriptionPaymentLink: e.target.value })
                    }
                    placeholder="https://checkout.stripe.com/... or payment gateway link for VIP Plan"
                    className="w-full px-3 py-1.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              {/* Daily Free Credit Earning Setup */}
              <div className="p-4 rounded-2xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/50 dark:bg-emerald-950/15 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Daily Free Credit Earning</span>
                  </div>
                  <label className="flex items-center gap-1.5 text-xs font-bold text-neutral-700 dark:text-neutral-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.dailyFreeCreditsEnabled}
                      onChange={(e) =>
                        setSettings({ ...settings, dailyFreeCreditsEnabled: e.target.checked })
                      }
                    />
                    <span>Enabled</span>
                  </label>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="sm:w-44">
                    <label className="block text-[11px] font-bold text-neutral-600 dark:text-neutral-400 mb-1">
                      Daily Free Credits Amount
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={10000}
                      value={settings.dailyFreeCreditsAmount}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          dailyFreeCreditsAmount: Math.max(1, Number(e.target.value) || 8)
                        })
                      }
                      className="w-full px-3 py-1.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm font-bold"
                    />
                  </div>
                  <p className="text-[11px] text-neutral-600 dark:text-neutral-400 leading-relaxed flex-1">
                    Users cannot accumulate free daily credits. They must spend all{' '}
                    <strong>{settings.dailyFreeCreditsAmount}</strong> free credits down to 0 before claiming another batch.
                  </p>
                </div>
              </div>

              {/* Packages Editor */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                    Credit Pricing Packages
                  </h4>
                  <button
                    type="button"
                    onClick={handleAddPackage}
                    className="text-xs font-bold text-[#007aff] flex items-center gap-1 hover:underline cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Package</span>
                  </button>
                </div>

                {settings.packages.map((pack, idx) => {
                  const packFeatures: SubscriptionFeaturesConfig = {
                    freeChat: false,
                    aiChatHistory: true,
                    bulkScreenshots: Boolean(pack.includesPremium),
                    liveStreamHost: Boolean(pack.includesPremium),
                    groupDiscussions: true,
                    voiceNotes: Boolean(pack.includesPremium),
                    customBranding: Boolean(pack.includesPremium),
                    ...(pack.features || {})
                  };
                  const packEnabledCount = ALL_SUBSCRIPTION_FEATURES.filter((f) => packFeatures[f.key]).length;
                  const packAllSelected = packEnabledCount === ALL_SUBSCRIPTION_FEATURES.length;

                  const updatePack = (patch: Partial<CreditPackage>) => {
                    const updated = [...settings.packages];
                    updated[idx] = { ...pack, ...patch };
                    setSettings({ ...settings, packages: updated });
                  };

                  return (
                    <div
                      key={pack.id}
                      className="p-3.5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/40 space-y-2.5"
                    >
                      <div className="grid grid-cols-12 gap-2 items-center">
                        <input
                          type="text"
                          value={pack.label}
                          onChange={(e) => updatePack({ label: e.target.value })}
                          className="col-span-5 px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs font-semibold"
                          placeholder="Plan Label"
                        />
                        <input
                          type="number"
                          min={1}
                          value={pack.credits}
                          onChange={(e) => updatePack({ credits: Math.max(1, Number(e.target.value) || 1) })}
                          className="col-span-2 px-2 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs font-bold"
                          placeholder="Credits"
                        />
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          value={pack.priceUsd}
                          onChange={(e) => updatePack({ priceUsd: Math.max(0, Number(e.target.value) || 0) })}
                          className="col-span-2 px-2 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs font-bold"
                          placeholder="USD"
                        />
                        <label className="col-span-2 flex items-center gap-1 text-[10px] font-bold text-amber-600 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(pack.includesPremium)}
                            onChange={(e) => updatePack({ includesPremium: e.target.checked })}
                          />
                          <span>VIP</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDeleteAction({
                              title: 'Delete Plan?',
                              message: `Are you sure you want to delete the "${pack.label}" plan?`,
                              confirmLabel: 'Delete Plan',
                              onConfirm: () => {
                                setSettings({
                                  ...settings,
                                  packages: settings.packages.filter((p) => p.id !== pack.id)
                                });
                                showToast(`Removed plan "${pack.label}" (click Save to apply)`, '🗑️');
                              }
                            });
                          }}
                          className="col-span-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 p-1.5 rounded-lg flex justify-center cursor-pointer"
                          title="Delete plan"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Plan Payment Link */}
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1 text-[11px] font-bold text-neutral-500 shrink-0">
                          <Link2 className="w-3.5 h-3.5 text-[#007aff]" />
                          <span>Payment Link:</span>
                        </div>
                        <input
                          type="url"
                          value={pack.paymentLink || ''}
                          onChange={(e) => updatePack({ paymentLink: e.target.value })}
                          placeholder="https://pay.example.com/plan-link (optional)"
                          className="flex-1 px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs outline-none focus:border-[#007aff]"
                        />
                        <label className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 cursor-pointer shrink-0">
                          <input
                            type="checkbox"
                            checked={pack.isActive !== false}
                            onChange={(e) => updatePack({ isActive: e.target.checked })}
                          />
                          <span>Active</span>
                        </label>
                      </div>

                      {/* Per-Plan Feature Selection */}
                      <div className="pt-2 border-t border-neutral-200/70 dark:border-neutral-700/70 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-neutral-600 dark:text-neutral-300">
                            Features This Plan Gets ({packEnabledCount}/{ALL_SUBSCRIPTION_FEATURES.length})
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              const nextAll = !packAllSelected;
                              const nextMap = { ...packFeatures };
                              ALL_SUBSCRIPTION_FEATURES.forEach((f) => {
                                nextMap[f.key] = nextAll;
                              });
                              updatePack({ features: nextMap });
                            }}
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold cursor-pointer transition ${
                              packAllSelected
                                ? 'bg-[#007aff] text-white'
                                : 'bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300'
                            }`}
                          >
                            {packAllSelected ? 'All Features ✓' : 'Select All'}
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {ALL_SUBSCRIPTION_FEATURES.map((feat) => {
                            const checked = Boolean(packFeatures[feat.key]);
                            return (
                              <label
                                key={feat.key}
                                className={`px-2 py-1.5 rounded-lg border flex items-center gap-2 cursor-pointer text-[11px] transition ${
                                  checked
                                    ? 'border-[#007aff]/50 bg-blue-50/70 dark:bg-blue-950/30 text-neutral-900 dark:text-white font-semibold'
                                    : 'border-neutral-200 dark:border-neutral-700 bg-white/70 dark:bg-neutral-900/50 text-neutral-500'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={(e) =>
                                    updatePack({
                                      features: {
                                        ...packFeatures,
                                        [feat.key]: e.target.checked
                                      }
                                    })
                                  }
                                  className="accent-[#007aff] w-3.5 h-3.5 shrink-0"
                                />
                                <span className="truncate">{feat.label}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => handleSaveSettings(settings)}
                className="w-full py-2.5 bg-[#007aff] hover:bg-[#0066d6] text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition shadow-md cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Save All Pricing, Trial & Daily Settings</span>
              </button>
            </div>
          ) : activeTab === 'branding' ? (
            /* TAB 2: APP NAME, LIVE VIDEO, WATERMARK & VIP FEATURES */
            <div className="space-y-4">
              {/* App Default Name */}
              <div className="p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/40 space-y-2">
                <label className="block text-xs font-extrabold uppercase tracking-wider text-neutral-600 dark:text-neutral-300">
                  Default App Name
                </label>
                <p className="text-[11px] text-neutral-500">
                  Shown on the sign-in screen and as the default app title unless a user sets their own custom name.
                </p>
                <input
                  type="text"
                  value={settings.defaultAppName || ''}
                  onChange={(e) => setSettings({ ...settings, defaultAppName: e.target.value })}
                  placeholder="Social Messenger"
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm font-bold text-neutral-900 dark:text-white outline-none focus:border-[#007aff]"
                />
              </div>

              {/* Default Live Stream Popup Video */}
              <div className="p-4 rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/40 dark:bg-rose-950/15 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                    <Video className="w-4 h-4" />
                    <span>Default Live Stream Video</span>
                  </div>
                  {settings.defaultLiveStreamVideoUrl && (
                    <button
                      type="button"
                      onClick={() => setSettings({ ...settings, defaultLiveStreamVideoUrl: '' })}
                      className="text-[11px] font-bold text-red-500 hover:underline cursor-pointer"
                    >
                      Clear Video
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-neutral-600 dark:text-neutral-400">
                  Set an MP4/WebM video URL or upload a clip to play automatically inside Live Streams.
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={
                      settings.defaultLiveStreamVideoUrl?.startsWith('data:')
                        ? 'Uploaded video clip attached'
                        : settings.defaultLiveStreamVideoUrl || ''
                    }
                    onChange={(e) =>
                      setSettings({ ...settings, defaultLiveStreamVideoUrl: e.target.value })
                    }
                    placeholder="https://example.com/stream-video.mp4"
                    className="flex-1 px-3 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs outline-none"
                  />
                  <label className="px-3 py-2 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Video</span>
                    <input
                      type="file"
                      accept="video/*"
                      onChange={handleAdminVideoFile}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* Chat & Website Watermark */}
              <div className="p-4 rounded-2xl border border-blue-200 dark:border-blue-900/50 bg-blue-50/40 dark:bg-blue-950/15 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-extrabold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                      Chat & Website Watermark
                    </div>
                    <p className="text-[11px] text-neutral-500">
                      Display a subtle diagonal watermark across chats and/or the website.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setSettings({ ...settings, watermarkEnabled: !settings.watermarkEnabled })
                    }
                    className={`w-12 h-6 rounded-full p-0.5 transition flex items-center shrink-0 cursor-pointer ${
                      settings.watermarkEnabled
                        ? 'bg-[#34c759] justify-end'
                        : 'bg-neutral-300 dark:bg-neutral-700 justify-start'
                    }`}
                  >
                    <div className="w-5 h-5 rounded-full bg-white shadow-xs" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-neutral-600 dark:text-neutral-400 mb-1">
                      Watermark Text
                    </label>
                    <input
                      type="text"
                      value={settings.watermarkText || ''}
                      onChange={(e) =>
                        setSettings({ ...settings, watermarkText: e.target.value })
                      }
                      placeholder="e.g. Official Verified Preview"
                      className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs font-semibold outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-neutral-600 dark:text-neutral-400 mb-1">
                      Show Watermark On
                    </label>
                    <select
                      value={settings.watermarkScope || 'both'}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          watermarkScope: e.target.value as 'both' | 'chat' | 'website'
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs font-semibold outline-none"
                    >
                      <option value="both">Chat & Website</option>
                      <option value="chat">Chats Only</option>
                      <option value="website">Website Only</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* VIP Subscription Features Matrix */}
              <div className="p-4 rounded-2xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/40 dark:bg-amber-950/15 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                      <Crown className="w-4 h-4" />
                      <span>VIP Subscription Features ({enabledFeaturesCount}/{ALL_SUBSCRIPTION_FEATURES.length})</span>
                    </div>
                    <p className="text-[11px] text-neutral-500">
                      Choose individual perks unlocked by VIP subscriptions, or grant all features at once.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleAllFeatures(!allFeaturesSelected)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shrink-0 transition ${
                      allFeaturesSelected
                        ? 'bg-amber-500 text-white shadow-xs'
                        : 'bg-white dark:bg-neutral-900 border border-amber-400 text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    <CheckSquare className="w-3.5 h-3.5" />
                    <span>{allFeaturesSelected ? 'All Features Selected' : 'Select All Features'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ALL_SUBSCRIPTION_FEATURES.map((feat) => {
                    const checked = Boolean(currentFeaturesMap[feat.key]);
                    return (
                      <label
                        key={feat.key}
                        className={`p-2.5 rounded-xl border flex items-start gap-2.5 cursor-pointer transition ${
                          checked
                            ? 'border-amber-400 bg-white dark:bg-neutral-900 shadow-2xs'
                            : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/40 opacity-75'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleToggleSingleFeature(feat.key)}
                          className="mt-0.5 accent-amber-500 w-4 h-4 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-neutral-900 dark:text-white leading-snug">
                            {feat.label}
                          </div>
                          <div className="text-[11px] text-neutral-500 leading-snug">
                            {feat.description}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleSaveSettings(settings)}
                className="w-full py-2.5 bg-[#007aff] hover:bg-[#0066d6] text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition shadow-md cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Save App Branding, Watermark & VIP Features</span>
              </button>
            </div>
          ) : activeTab === 'deposits' ? (
            /* TAB 2: PAYMENT METHODS (ADD / VIEW / EDIT / UPDATE) & DEPOSIT REQUESTS */
            <div className="space-y-5">
              {/* Add New Deposit Method */}
              <form
                onSubmit={handleAddDepositMethod}
                className="p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/40 space-y-3"
              >
                <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-600 dark:text-neutral-300">
                  Add New Payment / Deposit Method
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    required
                    value={methodName}
                    onChange={(e) => setMethodName(e.target.value)}
                    placeholder="Method Name (e.g. USDT TRC20, Bank, CashApp)"
                    className="px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs"
                  />
                  <input
                    type="text"
                    required
                    value={accountName}
                    onChange={(e) => setAccountName(e.target.value)}
                    placeholder="Account / Recipient Name"
                    className="px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs"
                  />
                </div>
                <input
                  type="text"
                  required
                  value={accountDetails}
                  onChange={(e) => setAccountDetails(e.target.value)}
                  placeholder="Wallet Address, Bank Account #, or Payment Tag"
                  className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs"
                />
                <input
                  type="text"
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="Instructions for users (optional)"
                  className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs"
                />
                <button
                  type="submit"
                  className="w-full py-2 bg-[#25d366] hover:bg-[#128c7e] text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Payment Method</span>
                </button>
              </form>

              {/* Configured Deposit Methods with View + Inline Edit/Update */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                  Configured Payment Methods ({depositMethods.length})
                </h4>
                {depositMethods.map((m) => {
                  const isEditing = editingMethodId === m.id;
                  return (
                    <div
                      key={m.id}
                      className="p-3.5 rounded-2xl border border-neutral-200 dark:border-neutral-800 space-y-2.5"
                    >
                      {isEditing ? (
                        <div className="space-y-2">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={editMethodDraft.name}
                              onChange={(e) =>
                                setEditMethodDraft({ ...editMethodDraft, name: e.target.value })
                              }
                              placeholder="Method Name"
                              className="px-2.5 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs font-semibold"
                            />
                            <input
                              type="text"
                              value={editMethodDraft.accountName}
                              onChange={(e) =>
                                setEditMethodDraft({ ...editMethodDraft, accountName: e.target.value })
                              }
                              placeholder="Account Name"
                              className="px-2.5 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs font-semibold"
                            />
                          </div>
                          <input
                            type="text"
                            value={editMethodDraft.accountDetails}
                            onChange={(e) =>
                              setEditMethodDraft({ ...editMethodDraft, accountDetails: e.target.value })
                            }
                            placeholder="Wallet Address / Account Number"
                            className="w-full px-2.5 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs font-mono"
                          />
                          <input
                            type="text"
                            value={editMethodDraft.instructions}
                            onChange={(e) =>
                              setEditMethodDraft({ ...editMethodDraft, instructions: e.target.value })
                            }
                            placeholder="Instructions"
                            className="w-full px-2.5 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs"
                          />
                          <div className="flex items-center justify-between pt-1">
                            <label className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                              <input
                                type="checkbox"
                                checked={editMethodDraft.isActive}
                                onChange={(e) =>
                                  setEditMethodDraft({ ...editMethodDraft, isActive: e.target.checked })
                                }
                              />
                              <span>Active</span>
                            </label>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingMethodId(null)}
                                className="px-3 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-xs font-semibold cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSaveMethodEdit(m.id)}
                                className="px-3 py-1 rounded-lg bg-[#007aff] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                              >
                                <Save className="w-3.5 h-3.5" />
                                <span>Update</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 space-y-0.5">
                            <div className="text-sm font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                              <span>{m.name}</span>
                              <span
                                className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                                  m.isActive ? 'bg-emerald-500/15 text-emerald-600' : 'bg-neutral-200 text-neutral-500'
                                }`}
                              >
                                {m.isActive ? 'Active' : 'Disabled'}
                              </span>
                            </div>
                            <div className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                              {m.accountName}
                            </div>
                            <div className="text-[11px] font-mono text-neutral-500 break-all">
                              {m.accountDetails}
                            </div>
                            {m.instructions && (
                              <div className="text-[11px] text-neutral-400">{m.instructions}</div>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => startEditMethod(m)}
                              className="px-2.5 py-1 rounded-lg bg-blue-500/10 text-[#007aff] text-xs font-bold flex items-center gap-1 cursor-pointer"
                              title="View & Edit Method"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleMethodActive(m)}
                              className="px-2.5 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-xs font-semibold cursor-pointer"
                            >
                              {m.isActive ? 'Disable' : 'Enable'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDeleteAction({
                                  title: 'Delete Deposit Method?',
                                  message: `Remove "${m.name}" from deposit methods? Users will no longer see it.`,
                                  confirmLabel: 'Delete Method',
                                  onConfirm: () => {
                                    void handleDeleteMethod(m.id);
                                  }
                                });
                              }}
                              className="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Deposit Requests Queue */}
              <div className="space-y-2 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                  User Deposit Requests ({depositRequests.length})
                </h4>
                {depositRequests.length === 0 ? (
                  <p className="text-xs text-neutral-400">No deposit submissions yet.</p>
                ) : (
                  depositRequests.map((dep) => (
                    <div
                      key={dep.id}
                      className="p-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div>
                        <div className="text-sm font-bold text-neutral-900 dark:text-white">
                          {dep.userName} ({dep.userEmail})
                        </div>
                        <div className="text-xs text-neutral-500">
                          {dep.includesPremium ? 'VIP + ' : ''}
                          {dep.creditsRequested} Credits (${dep.amountUsd.toFixed(2)}) via {dep.methodName}
                        </div>
                        <div className="text-[11px] font-mono text-neutral-600 dark:text-neutral-300 mt-0.5">
                          Ref: {dep.referenceNote}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {dep.status === 'pending' ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleDepositDecision(dep.id, 'approved')}
                              className="px-3 py-1.5 bg-[#34c759] text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Approve</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDepositDecision(dep.id, 'rejected')}
                              className="px-3 py-1.5 bg-red-500/15 text-red-600 rounded-lg text-xs font-bold cursor-pointer"
                            >
                              Reject
                            </button>
                          </>
                        ) : (
                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase ${
                              dep.status === 'approved'
                                ? 'bg-emerald-500/15 text-emerald-600'
                                : 'bg-red-500/15 text-red-600'
                            }`}
                          >
                            {dep.status}
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          ) : activeTab === 'users' || activeTab === 'subscribers' ? (
            /* TAB 3/4: USERS & SUBSCRIBERS DIRECTORY, GIFT CREDITS, VIP, BLOCK, DISABLE, DELETE */
            <div className="space-y-3">
              {/* Summary KPIs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="p-2.5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/40">
                  <div className="text-[10px] font-bold uppercase text-neutral-500">Total Users</div>
                  <div className="text-lg font-extrabold text-neutral-900 dark:text-white">{users.length}</div>
                </div>
                <div className="p-2.5 rounded-2xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/70 dark:bg-amber-950/20">
                  <div className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-400">Paid VIP</div>
                  <div className="text-lg font-extrabold text-amber-600 dark:text-amber-300">
                    {paidVipSubscribers.length}
                  </div>
                </div>
                <div className="p-2.5 rounded-2xl border border-sky-200 dark:border-sky-900/50 bg-sky-50/70 dark:bg-sky-950/20">
                  <div className="text-[10px] font-bold uppercase text-sky-700 dark:text-sky-400">Free Trials</div>
                  <div className="text-lg font-extrabold text-sky-600 dark:text-sky-300">
                    {activeTrialSubscribers.length}
                  </div>
                </div>
                <div className="p-2.5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/40">
                  <div className="text-[10px] font-bold uppercase text-neutral-500">Expired / Restricted</div>
                  <div className="text-lg font-extrabold text-neutral-800 dark:text-neutral-200">
                    {expiredSubscribers.length} / {restrictedUsers.length}
                  </div>
                </div>
              </div>

              {/* Search & Status Filter Chips */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/50">
                  <Search className="w-4 h-4 text-neutral-400 shrink-0" />
                  <input
                    type="text"
                    value={userSearchQuery}
                    onChange={(e) => setUserSearchQuery(e.target.value)}
                    placeholder="Search user name, email, or account ID..."
                    className="flex-1 bg-transparent text-xs outline-none text-neutral-900 dark:text-white"
                  />
                  {userSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setUserSearchQuery('')}
                      className="text-neutral-400 hover:text-neutral-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {(
                    [
                      { id: 'all', label: `All (${users.length})` },
                      { id: 'subscribers', label: `Subscribers (${activeSubscribers.length})` },
                      { id: 'vip', label: `VIP Paid (${paidVipSubscribers.length})` },
                      { id: 'trial', label: `Free Trial (${activeTrialSubscribers.length})` },
                      { id: 'free', label: 'Free Plan' },
                      { id: 'expired', label: `Expired (${expiredSubscribers.length})` },
                      { id: 'blocked', label: `Blocked/Disabled (${restrictedUsers.length})` }
                    ] as const
                  ).map((chip) => (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => setUserStatusFilter(chip.id)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 transition cursor-pointer ${
                        userStatusFilter === chip.id
                          ? 'bg-[#007aff] text-white'
                          : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200'
                      }`}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredUsers.length === 0 ? (
                <div className="py-10 text-center text-xs text-neutral-400">
                  No users or subscribers match the current filter.
                </div>
              ) : (
                filteredUsers.map((u) => {
                  const isGifting = giftUserId === u.uid;
                  const isConfirmingDelete = confirmDeleteUserId === u.uid;
                  const isCloudOnly = cloudOnlyUids.has(u.uid);
                  const isCloudSynced = cloudSyncedUids.has(u.uid);
                  const customApps = Object.keys(u.perAppProfiles || {}) as AppType[];
                  const expMs = getExpiryMs(u.subscriptionExpiresAt);
                  const isSubActive = Boolean(u.isPremium && (!expMs || expMs > nowMs));
                  const isSubExpired = Boolean(expMs > 0 && expMs <= nowMs);
                  const daysRemaining =
                    expMs > nowMs
                      ? Math.max(1, Math.ceil((expMs - nowMs) / (1000 * 60 * 60 * 24)))
                      : 0;
                  const enabledPlanFeatures = ALL_SUBSCRIPTION_FEATURES.filter(
                    (f) => u.planFeatures && u.planFeatures[f.key]
                  );

                  return (
                    <div
                      key={u.uid}
                      className="p-3.5 rounded-2xl border border-neutral-200 dark:border-neutral-800 space-y-2.5"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                        <div className="flex items-start gap-3 min-w-0">
                          {u.photoUrl ? (
                            <img
                              src={u.photoUrl}
                              alt={u.displayName}
                              className="w-11 h-11 rounded-full object-cover shrink-0 border border-neutral-200 dark:border-neutral-700"
                            />
                          ) : (
                            <div className="w-11 h-11 rounded-full bg-[#007aff]/15 text-[#007aff] font-extrabold text-sm flex items-center justify-center shrink-0">
                              {(u.displayName || u.email || 'U').slice(0, 1).toUpperCase()}
                            </div>
                          )}

                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-sm text-neutral-900 dark:text-white truncate">
                                {u.displayName}
                              </span>
                              {u.role === 'admin' && (
                                <span className="px-1.5 py-0.5 rounded bg-[#007aff]/15 text-[#007aff] text-[10px] font-extrabold">
                                  ADMIN
                                </span>
                              )}
                              {isSubActive && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 text-[10px] font-extrabold flex items-center gap-0.5">
                                  <Crown className="w-3 h-3" />
                                  <span>{u.isOnTrial ? 'TRIAL' : 'VIP'}</span>
                                </span>
                              )}
                              {!isSubActive && isSubExpired && (
                                <span className="px-1.5 py-0.5 rounded bg-orange-500/15 text-orange-600 text-[10px] font-extrabold">
                                  EXPIRED
                                </span>
                              )}
                              {!isSubActive && !isSubExpired && u.role !== 'admin' && (
                                <span className="px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-500 text-[10px] font-bold">
                                  FREE
                                </span>
                              )}
                              {customApps.length > 0 && (
                                <span
                                  className="px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-600 dark:text-purple-400 text-[10px] font-extrabold flex items-center gap-0.5"
                                  title={`Custom app profiles: ${customApps.map(getAppDisplayLabel).join(', ')}`}
                                >
                                  <Layers className="w-2.5 h-2.5" />
                                  <span>{customApps.length} CUSTOM</span>
                                </span>
                              )}
                              {isCloudSynced && (
                                <span className="px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-600 dark:text-sky-400 text-[10px] font-bold flex items-center gap-0.5">
                                  <Cloud className="w-2.5 h-2.5" />
                                  <span>{isCloudOnly ? 'CLOUD' : 'SYNCED'}</span>
                                </span>
                              )}
                              {u.isBlocked && (
                                <span className="px-1.5 py-0.5 rounded bg-red-500/15 text-red-600 text-[10px] font-extrabold">
                                  BLOCKED
                                </span>
                              )}
                              {u.isDisabled && (
                                <span className="px-1.5 py-0.5 rounded bg-neutral-500/20 text-neutral-600 dark:text-neutral-300 text-[10px] font-extrabold">
                                  DISABLED
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-neutral-500 truncate">
                              {u.email}
                              {u.createdAt ? (
                                <span className="text-neutral-400 ml-1.5">
                                  · Joined {new Date(u.createdAt).toLocaleDateString()}
                                </span>
                              ) : null}
                            </div>
                            <div className="text-xs font-bold text-emerald-600 mt-0.5">
                              {u.role === 'admin'
                                ? 'Credits: Unlimited'
                                : `Total: ${u.credits} (Paid: ${u.paidCredits ?? u.credits} · Free: ${u.freeCreditsBalance ?? 0})`}
                              {u.subscriptionExpiresAt && (
                                <span className="text-neutral-400 font-normal ml-2">
                                  · {isSubActive ? `${daysRemaining}d left (Exp ${new Date(u.subscriptionExpiresAt).toLocaleDateString()})` : `Expired ${new Date(u.subscriptionExpiresAt).toLocaleDateString()}`}
                                </span>
                              )}
                            </div>
                            {customApps.length > 0 && (
                              <div className="text-[10px] text-purple-600 dark:text-purple-400 mt-0.5">
                                Custom app profiles: {customApps.map(getAppDisplayLabel).join(', ')}
                              </div>
                            )}
                            {enabledPlanFeatures.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-1">
                                {enabledPlanFeatures.map((feat) => (
                                  <span
                                    key={feat.key}
                                    className="px-1.5 py-0.5 rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-300 text-[10px] font-semibold"
                                  >
                                    {feat.label}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>

                        {u.role !== 'admin' && !isCloudOnly && (
                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setGiftUserId(isGifting ? null : u.uid);
                                setGiftAmount(25);
                                setGiftNote('');
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 text-xs font-bold cursor-pointer flex items-center gap-1"
                            >
                              <Gift className="w-3.5 h-3.5" />
                              <span>Gift</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUpdateUser(u.uid, { isPremium: !u.isPremium })}
                              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer flex items-center gap-1 ${
                                u.isPremium
                                  ? 'bg-amber-500 text-white'
                                  : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300'
                              }`}
                            >
                              <Crown className="w-3 h-3" />
                              <span>{u.isPremium ? 'Revoke VIP' : 'Make VIP'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUpdateUser(u.uid, { isBlocked: !u.isBlocked })}
                              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer flex items-center gap-1 ${
                                u.isBlocked
                                  ? 'bg-red-600 text-white'
                                  : 'bg-red-500/10 text-red-600 dark:text-red-400'
                              }`}
                            >
                              <Ban className="w-3 h-3" />
                              <span>{u.isBlocked ? 'Unblock' : 'Block'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUpdateUser(u.uid, { isDisabled: !u.isDisabled })}
                              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer flex items-center gap-1 ${
                                u.isDisabled
                                  ? 'bg-neutral-700 text-white'
                                  : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300'
                              }`}
                            >
                              <UserX className="w-3 h-3" />
                              <span>{u.isDisabled ? 'Enable' : 'Disable'}</span>
                            </button>

                            {isConfirmingDelete ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteUser(u.uid)}
                                  className="px-2.5 py-1.5 rounded-lg bg-red-600 text-white text-xs font-extrabold cursor-pointer"
                                >
                                  Confirm Delete
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteUserId(null)}
                                  className="px-2 py-1.5 rounded-lg bg-neutral-200 dark:bg-neutral-700 text-xs font-semibold cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteUserId(u.uid)}
                                className="p-1.5 rounded-lg bg-red-500/10 text-red-600 hover:bg-red-500/20 cursor-pointer"
                                title="Delete user from database"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Inline Gift Form */}
                      {isGifting && (
                        <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/50 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                          <input
                            type="number"
                            min={1}
                            max={1000000}
                            value={giftAmount}
                            onChange={(e) => setGiftAmount(Math.max(1, Number(e.target.value) || 1))}
                            className="sm:w-28 px-2.5 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs font-bold"
                            placeholder="Credits"
                          />
                          <input
                            type="text"
                            value={giftNote}
                            onChange={(e) => setGiftNote(e.target.value)}
                            className="flex-1 px-2.5 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs"
                            placeholder="Optional gift message (e.g. Bonus reward!)"
                          />
                          <button
                            type="button"
                            onClick={() => handleGiftCredits(u.uid)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer shrink-0"
                          >
                            Send Gift
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            /* TAB 5: ALL CHATS MONITOR ACROSS ALL USERS & APPS */
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={selectedUserFilter}
                  onChange={(e) => setSelectedUserFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-xs font-semibold"
                >
                  <option value="all">All Users ({users.length})</option>
                  {users.map((u) => (
                    <option key={u.uid} value={u.uid}>
                      {u.displayName} ({u.email})
                    </option>
                  ))}
                </select>
                <select
                  value={selectedAppFilter}
                  onChange={(e) => setSelectedAppFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-xs font-semibold"
                >
                  <option value="all">All Apps (8)</option>
                  {ALL_APP_LABELS.map((appMeta) => (
                    <option key={appMeta.id} value={appMeta.id}>
                      {appMeta.label}
                    </option>
                  ))}
                </select>
              </div>

              {filteredChats.length === 0 ? (
                <div className="py-12 text-center text-xs text-neutral-400">
                  No logged user chat threads yet. Send a message or switch apps to sync threads.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredChats.map((thread) => {
                    const isOpen = expandedThreadId === thread.threadId;
                    return (
                      <div
                        key={thread.threadId}
                        className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden"
                      >
                        <div
                          onClick={() => setExpandedThreadId(isOpen ? null : thread.threadId)}
                          className="p-3.5 bg-neutral-50 dark:bg-neutral-800/50 flex items-center justify-between cursor-pointer hover:bg-neutral-100 dark:hover:bg-neutral-800"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                                  thread.appType === 'whatsapp' || thread.appType === 'whatsapp_android'
                                    ? 'bg-[#25d366]/15 text-[#128c7e]'
                                    : thread.appType === 'telegram' || thread.appType === 'telegram_android'
                                      ? 'bg-[#229ed9]/15 text-[#229ed9]'
                                      : thread.appType === 'imessage'
                                        ? 'bg-[#34c759]/15 text-[#1d9f3e]'
                                        : thread.appType === 'tiktok' || thread.appType === 'tiktok_android'
                                          ? 'bg-[#fe2c55]/15 text-[#fe2c55]'
                                          : 'bg-[#0084fe]/15 text-[#0084fe]'
                                }`}
                              >
                                {getAppDisplayLabel(thread.appType as AppType)}
                              </span>
                              <span className="font-bold text-sm text-neutral-900 dark:text-white truncate">
                                {thread.ownerName} ↔ {thread.contactName}
                              </span>
                            </div>
                            <p className="text-xs text-neutral-500 truncate mt-0.5">
                              {thread.ownerEmail} · {thread.messages.length} msgs · Last: {thread.lastMessage}
                            </p>
                          </div>
                          <span className="text-xs font-bold text-[#007aff] shrink-0 ml-2">
                            {isOpen ? 'Hide' : 'View'}
                          </span>
                        </div>

                        {isOpen && (
                          <div className="p-3 space-y-2 bg-white dark:bg-neutral-900 max-h-64 overflow-y-auto border-t border-neutral-100 dark:border-neutral-800">
                            {thread.messages.map((m) => (
                              <div
                                key={m.id}
                                className={`p-2 rounded-xl text-xs ${
                                  m.sender === 'me'
                                    ? 'bg-blue-50 dark:bg-blue-950/30 text-neutral-900 dark:text-neutral-100 ml-6'
                                    : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 mr-6'
                                }`}
                              >
                                <div className="flex items-center justify-between text-[10px] text-neutral-400 mb-0.5">
                                  <span className="font-bold uppercase">
                                    {m.sender === 'me' ? thread.ownerName : thread.contactName}
                                  </span>
                                  <span>
                                    {m.time}
                                    {m.creditsUsed ? ` · -${m.creditsUsed} cr` : ''}
                                  </span>
                                </div>
                                <div className="break-words">{m.text}</div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        isOpen={Boolean(confirmDeleteAction)}
        title={confirmDeleteAction?.title || 'Confirm Delete'}
        message={confirmDeleteAction?.message || ''}
        confirmLabel={confirmDeleteAction?.confirmLabel || 'Delete'}
        onConfirm={() => {
          confirmDeleteAction?.onConfirm();
          setConfirmDeleteAction(null);
        }}
        onCancel={() => setConfirmDeleteAction(null)}
      />
    </div>
  );
};
