import React, { useRef, useState } from 'react';
import { X, Sparkles, ImagePlus, Trash2, Loader2, Lock, Users, User as UserIcon, Search, Check } from 'lucide-react';
import { AppType } from '../types';
import { compressImageFileToDataUrl } from '../utils/randomUsers';
import {
  fetchGeneratedChatHistory,
  fetchInternetImageSearch,
  GeneratedHistoryTurn,
  RecentMessageSnippet,
  WebImageResult
} from '../utils/autoReply';
import { showToast } from '../utils/toast';

export interface CreateGeneratedChatPayload {
  appType: AppType;
  contactName?: string;
  suggestedTopic?: string;
  isGroup: boolean;
  turns: GeneratedHistoryTurn[];
  members?: string[];
}

export interface AppChatGeneratorContext {
  contactName: string;
  isGroup: boolean;
  members: string[];
  hasActiveChat: boolean;
  existingMessages: RecentMessageSnippet[];
  existingContactNames: string[];
}

interface ChatHistoryGeneratorModalProps {
  authToken?: string | null;
  appType: AppType;
  contactName: string;
  isGroup?: boolean;
  members?: string[];
  hasActiveChat?: boolean;
  chatContextByApp?: Partial<Record<AppType, AppChatGeneratorContext>>;
  defaultCreateNew?: boolean;
  canBulkScreenshots: boolean;
  onRequireUpgrade?: () => void;
  onClose: () => void;
  onInsertTurns: (turns: GeneratedHistoryTurn[], targetApp?: AppType) => void;
  onCreateNewChat?: (payload: CreateGeneratedChatPayload) => void;
  onQuickAutoGenerate?: (targetApp: AppType | 'all') => void;
}

export const ChatHistoryGeneratorModal: React.FC<ChatHistoryGeneratorModalProps> = ({
  authToken,
  appType,
  contactName,
  isGroup = false,
  members = [],
  hasActiveChat = true,
  chatContextByApp,
  defaultCreateNew = false,
  canBulkScreenshots,
  onRequireUpgrade,
  onClose,
  onInsertTurns,
  onCreateNewChat,
  onQuickAutoGenerate
}) => {
  const [selectedApp, setSelectedApp] = useState<AppType>(appType);
  const initialCtx = chatContextByApp?.[appType];
  const initialHasActive = initialCtx ? initialCtx.hasActiveChat : hasActiveChat;
  const initialName = initialCtx ? initialCtx.contactName : contactName;

  const [mode, setMode] = useState<'new' | 'append'>(
    defaultCreateNew || !initialHasActive ? 'new' : 'append'
  );
  const [createAsGroup, setCreateAsGroup] = useState<boolean>(false);
  const [customName, setCustomName] = useState<string>(
    defaultCreateNew || !initialHasActive ? '' : initialName
  );
  const [prompt, setPrompt] = useState('');
  const [referenceMessage, setReferenceMessage] = useState('');
  const [includeReferenceImages, setIncludeReferenceImages] = useState<boolean>(true);
  const [autoSearchImages, setAutoSearchImages] = useState<boolean>(false);
  const [webImageQuery, setWebImageQuery] = useState('');
  const [searchingImages, setSearchingImages] = useState(false);
  const [webImages, setWebImages] = useState<WebImageResult[]>([]);
  const [selectedWebImages, setSelectedWebImages] = useState<string[]>([]);
  const [count, setCount] = useState<number>(8);
  const [screenshots, setScreenshots] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const submittingRef = useRef(false);

  const selectedCtx = chatContextByApp?.[selectedApp];
  const effectiveHasActiveChat = selectedCtx ? selectedCtx.hasActiveChat : hasActiveChat;
  const effectiveContactName = selectedCtx ? selectedCtx.contactName : contactName;
  const effectiveMembers = selectedCtx ? selectedCtx.members : members;
  const effectiveIsGroup =
    mode === 'new' ? createAsGroup : (selectedCtx ? selectedCtx.isGroup : isGroup);
  const effectiveName =
    mode === 'new'
      ? customName.trim()
      : customName.trim() || effectiveContactName;
  const effectiveExistingMessages =
    mode === 'append' ? (selectedCtx?.existingMessages || []) : [];
  const effectiveExistingNames = selectedCtx?.existingContactNames || [];

  const handleSelectTargetApp = (nextApp: AppType) => {
    setSelectedApp(nextApp);
    const nextCtx = chatContextByApp?.[nextApp];
    if (nextCtx) {
      if (mode === 'append') {
        if (!nextCtx.hasActiveChat) {
          setMode('new');
          setCustomName('');
        } else {
          setCustomName(nextCtx.contactName);
        }
      }
    }
  };

  const handleSearchWebImages = async () => {
    const q = webImageQuery.trim() || prompt.trim();
    if (!q) {
      showToast('Enter keywords to search internet images.', '🔍');
      return;
    }
    setSearchingImages(true);
    try {
      const results = await fetchInternetImageSearch(authToken, q);
      setWebImages(results);
      if (results.length === 0) {
        showToast('No direct images found. Try different search words.', '⚠️');
      }
    } finally {
      setSearchingImages(false);
    }
  };

  const toggleWebImage = (url: string) => {
    setSelectedWebImages((prev) =>
      prev.includes(url) ? prev.filter((u) => u !== url) : [...prev, url].slice(0, 4)
    );
  };

  const handleSelectScreenshots = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    if (!canBulkScreenshots && (files.length > 1 || screenshots.length >= 1)) {
      showToast('Bulk screenshot uploads (2+) require a VIP plan with Bulk Screenshots enabled.', '🔒');
      onRequireUpgrade?.();
      e.target.value = '';
      return;
    }

    const limit = canBulkScreenshots ? Math.max(0, 6 - screenshots.length) : 1 - screenshots.length;
    const picked = files.slice(0, limit);
    try {
      const converted = await Promise.all(
        picked.map((file) => compressImageFileToDataUrl(file, 900, 0.8))
      );
      setScreenshots((prev) => [...prev, ...converted]);
    } catch {
      showToast('Could not read one of the selected reference images.', '⚠️');
    }
    e.target.value = '';
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current || loading) return;
    if (!prompt.trim() && !referenceMessage.trim() && screenshots.length === 0) {
      showToast('Enter a prompt, reference message, or attach an image reference.', '✍️');
      return;
    }

    submittingRef.current = true;
    setLoading(true);
    try {
      const result = await fetchGeneratedChatHistory({
        authToken,
        prompt: prompt.trim(),
        referenceMessage: referenceMessage.trim(),
        images: screenshots,
        includeReferenceImages,
        searchImages: autoSearchImages,
        selectedWebImages,
        appType: selectedApp,
        contactName: effectiveName,
        isGroup: effectiveIsGroup,
        members: mode === 'append' ? effectiveMembers : [],
        existingMessages: effectiveExistingMessages,
        existingContactNames: effectiveExistingNames,
        count
      });
      if (!result?.turns || result.turns.length === 0) {
        showToast('Could not generate chat. Try adjusting your prompt or image.', '⚠️');
        return;
      }

      if (mode === 'new' && onCreateNewChat) {
        onCreateNewChat({
          appType: selectedApp,
          contactName: customName.trim() || result.suggestedName || undefined,
          suggestedTopic: result.suggestedTopic,
          isGroup: createAsGroup,
          turns: result.turns,
          members: Array.from(
            new Set(
              result.turns
                .map((t) => t.senderName)
                .filter((n): n is string => Boolean(n && n.trim()))
            )
          )
        });
      } else {
        onInsertTurns(result.turns, selectedApp);
      }
      onClose();
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[105] bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto overscroll-contain">
      <div className="w-full max-w-md max-h-[90dvh] flex flex-col bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-t-3xl sm:rounded-3xl shadow-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden">
        <div className="shrink-0 flex items-center justify-between px-4 py-3.5 border-b border-neutral-200 dark:border-neutral-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold">Generate Chat History</h3>
              <p className="text-[11px] text-neutral-500">
                Create from prompt or image reference in any app
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-center text-neutral-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleGenerate} className="p-4 space-y-3.5 flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y no-scrollbar">
          {/* 1-Tap Instant Auto-Generate Users & Chats across Current or All Apps */}
          {onQuickAutoGenerate && (
            <div className="p-2.5 rounded-2xl bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-rose-500/10 border border-indigo-500/20 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-indigo-700 dark:text-indigo-300 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Instant Auto-Generate Users &amp; Chats</span>
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onQuickAutoGenerate(selectedApp);
                    onClose();
                  }}
                  className="py-1.5 px-2.5 rounded-xl bg-white dark:bg-neutral-800 border border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold cursor-pointer hover:opacity-85 transition"
                >
                  Auto-Generate Here
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onQuickAutoGenerate('all');
                    onClose();
                  }}
                  className="py-1.5 px-2.5 rounded-xl bg-indigo-600 text-white text-[11px] font-bold cursor-pointer hover:bg-indigo-700 transition"
                >
                  Generate All 8 Apps
                </button>
              </div>
            </div>
          )}

          {/* App Selector: Any App */}
          <div>
            <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1.5">
              Target App
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5">
              {[
                { id: 'messenger' as AppType, label: 'Messenger', active: 'bg-[#0084fe] text-white border-[#0084fe]' },
                { id: 'whatsapp' as AppType, label: 'WhatsApp', active: 'bg-[#25d366] text-white border-[#25d366]' },
                { id: 'telegram' as AppType, label: 'Telegram', active: 'bg-[#2481cc] text-white border-[#2481cc]' },
                { id: 'imessage' as AppType, label: 'iMessage', active: 'bg-[#34c759] text-white border-[#34c759]' },
                { id: 'tiktok' as AppType, label: 'TikTok', active: 'bg-[#fe2c55] text-white border-[#fe2c55]' },
                { id: 'whatsapp_android' as AppType, label: 'WA Android', active: 'bg-[#1dab61] text-white border-[#1dab61]' },
                { id: 'tiktok_android' as AppType, label: 'TT Android', active: 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 border-neutral-900' },
                { id: 'telegram_android' as AppType, label: 'TG Android', active: 'bg-[#2481cc] text-white border-[#2481cc]' }
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTargetApp(item.id)}
                  className={`py-2 px-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                    selectedApp === item.id
                      ? item.active
                      : 'bg-neutral-50 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Mode Selector: Create New Chat vs Add to Current */}
          {onCreateNewChat && (
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-neutral-100 dark:bg-neutral-800">
              <button
                type="button"
                onClick={() => {
                  setMode('new');
                  setCustomName('');
                }}
                className={`py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  mode === 'new'
                    ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-2xs'
                    : 'text-neutral-500'
                }`}
              >
                Create New Chat
              </button>
              <button
                type="button"
                disabled={!effectiveHasActiveChat}
                onClick={() => {
                  setMode('append');
                  setCustomName(effectiveContactName);
                }}
                className={`py-1.5 rounded-lg text-xs font-bold transition cursor-pointer disabled:opacity-40 ${
                  mode === 'append'
                    ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-2xs'
                    : 'text-neutral-500'
                }`}
              >
                Add to Current Chat
              </button>
            </div>
          )}

          {/* Direct vs Group & Optional Name */}
          {mode === 'new' && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setCreateAsGroup(false)}
                  className={`py-1.5 px-2.5 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 cursor-pointer transition ${
                    !createAsGroup
                      ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-400 text-indigo-700 dark:text-indigo-300'
                      : 'bg-neutral-50 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300'
                  }`}
                >
                  <UserIcon className="w-3.5 h-3.5" />
                  <span>Direct 1-on-1</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCreateAsGroup(true)}
                  className={`py-1.5 px-2.5 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 cursor-pointer transition ${
                    createAsGroup
                      ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-400 text-indigo-700 dark:text-indigo-300'
                      : 'bg-neutral-50 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Group Chat</span>
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1">
                  {createAsGroup ? 'Group Name (Optional)' : 'Contact Name (Optional)'}
                </label>
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Leave blank to auto-add realistic name & photo"
                  className="w-full rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1.5">
              Conversation Prompt
            </label>
            <textarea
              rows={2}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe the conversation or leave brief when attaching an image or message reference..."
              className="w-full rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1">
              Reference Message / Sample Text (Optional)
            </label>
            <textarea
              rows={2}
              value={referenceMessage}
              onChange={(e) => setReferenceMessage(e.target.value)}
              placeholder="Paste an example message or chat excerpt so AI mimics its exact style, formatting & tone..."
              className="w-full rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-neutral-600 dark:text-neutral-300 flex items-center gap-1.5">
                <span>Screenshot / Image Reference ({screenshots.length}/{canBulkScreenshots ? 6 : 1})</span>
                {!canBulkScreenshots && (
                  <span className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 font-semibold">
                    <Lock className="w-2.5 h-2.5" /> 1 image (VIP for bulk)
                  </span>
                )}
              </label>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                <span>{canBulkScreenshots ? 'Add Image(s)' : 'Add Image Ref'}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple={canBulkScreenshots}
                onChange={handleSelectScreenshots}
                className="hidden"
              />
            </div>

            {screenshots.length > 0 ? (
              <div className="space-y-2">
                <div className="grid grid-cols-3 gap-2">
                  {screenshots.map((src, idx) => (
                    <div
                      key={idx}
                      className="relative aspect-square rounded-xl overflow-hidden border border-neutral-200 dark:border-neutral-700 bg-neutral-100 dark:bg-neutral-800"
                    >
                      <img src={src} alt={`Reference ${idx + 1}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setScreenshots((prev) => prev.filter((_, i) => i !== idx))}
                        className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/70 text-white flex items-center justify-center cursor-pointer"
                        title="Remove image"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
                <label className="flex items-center gap-2 text-[11px] font-semibold text-neutral-700 dark:text-neutral-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeReferenceImages}
                    onChange={(e) => setIncludeReferenceImages(e.target.checked)}
                    className="accent-indigo-600 w-3.5 h-3.5"
                  />
                  <span>Also attach uploaded screenshot/image as-is inside chat</span>
                </label>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-3 border border-dashed border-neutral-300 dark:border-neutral-700 rounded-xl text-xs text-neutral-500 hover:bg-neutral-50 dark:hover:bg-neutral-800/60 transition flex flex-col items-center gap-1 cursor-pointer"
              >
                <ImagePlus className="w-5 h-5 text-indigo-500" />
                <span>
                  Upload screenshot or image reference to replicate a similar conversation
                </span>
              </button>
            )}
          </div>

          {/* Search Internet & Add Images */}
          <div className="p-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-800/40 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-neutral-700 dark:text-neutral-200 flex items-center gap-1.5">
                <Search className="w-3.5 h-3.5 text-indigo-500" />
                <span>Internet Image Search</span>
              </span>
              <label className="flex items-center gap-1.5 text-[11px] font-semibold text-neutral-600 dark:text-neutral-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoSearchImages}
                  onChange={(e) => setAutoSearchImages(e.target.checked)}
                  className="accent-indigo-600 w-3.5 h-3.5"
                />
                <span>Auto-add web photos</span>
              </label>
            </div>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={webImageQuery}
                onChange={(e) => setWebImageQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void handleSearchWebImages();
                  }
                }}
                placeholder="Search internet images to attach in chat..."
                className="flex-1 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-1.5 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="button"
                onClick={() => void handleSearchWebImages()}
                disabled={searchingImages}
                className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1 disabled:opacity-60 cursor-pointer shrink-0"
              >
                {searchingImages ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                <span>Search</span>
              </button>
            </div>

            {webImages.length > 0 && (
              <div className="space-y-1.5">
                <div className="grid grid-cols-3 gap-1.5">
                  {webImages.map((img, i) => {
                    const isPicked = selectedWebImages.includes(img.url);
                    return (
                      <button
                        key={`${img.url}-${i}`}
                        type="button"
                        onClick={() => toggleWebImage(img.url)}
                        className={`relative aspect-square rounded-xl overflow-hidden border-2 transition cursor-pointer ${
                          isPicked
                            ? 'border-indigo-500 ring-2 ring-indigo-500/30'
                            : 'border-neutral-200 dark:border-neutral-700'
                        }`}
                        title={img.title}
                      >
                        <img src={img.url} alt={img.title} className="w-full h-full object-cover" />
                        {isPicked && (
                          <span className="absolute top-1 right-1 w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow">
                            <Check className="w-3 h-3" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                {selectedWebImages.length > 0 && (
                  <p className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                    {selectedWebImages.length} internet image{selectedWebImages.length === 1 ? '' : 's'} selected to insert in chat
                  </p>
                )}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1.5">
              Messages to Generate
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[6, 10, 14].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setCount(num)}
                  className={`py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    count === num
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-neutral-50 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700'
                  }`}
                >
                  {num} Messages
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl text-xs font-semibold border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center gap-1.5 disabled:opacity-60 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Generating...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>{mode === 'new' ? 'Create & Open Chat' : 'Generate History'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
