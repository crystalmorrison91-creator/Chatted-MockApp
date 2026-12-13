import React, { useState, useRef, useMemo } from 'react';
import { AppType, DeliveryStatus, Attachment } from '../types';
import {
  ArrowLeft,
  Sparkles,
  FileText,
  Users,
  Calendar,
  Image as ImageIcon,
  Upload,
  Trash2,
  RefreshCw,
  ArrowLeftRight,
  Check,
  CheckCheck,
  Plus,
  Edit3,
  GripVertical,
  ArrowUp,
  ArrowDown,
  Shuffle,
  Download,
  AlertCircle,
  CheckCircle2,
  Mic,
  Video,
  File,
  Maximize2,
  ShieldAlert,
  Copy,
  ChevronRight
} from 'lucide-react';
import {
  SmartParsedMessage,
  parseSmartConversationText,
  abbreviateDateDividerText
} from '../utils/smartConversationParser';
import { AI_CONVERSATION_PROMPTS } from '../utils/aiCopyPrompts';
import { compressImageFileToDataUrl, getRandomAvatarUrl } from '../utils/randomUsers';
import { showToast } from '../utils/toast';
import { ImageLightboxModal, isImagePlaceholderText } from './ImageLightboxModal';
import { BACK_PRIORITY, useDeviceBackHandler } from '../utils/deviceBack';

export interface UploadedQueuePhoto {
  id: string;
  url: string;
  name: string;
}

export interface ExistingChatOption {
  id: string;
  appType: AppType;
  name: string;
  avatar: string;
  subtitle?: string;
  isGroup?: boolean;
}

export interface SmartCreatorFinalPayload {
  appType: AppType;
  targetExistingChatId?: string;
  contactName: string;
  contactAvatar: string;
  contactDescription: string;
  representedName: string;
  defaultDeliveryStatus: DeliveryStatus;
  messages: Array<{
    id: string;
    sender: 'me' | 'other';
    senderName?: string;
    senderAvatar?: string;
    text: string;
    time: string;
    dateDivider?: string;
    reaction?: string;
    status: DeliveryStatus;
    attachment?: Attachment;
  }>;
}

interface SmartConversationCreatorPageProps {
  initialApp: AppType;
  existingChats?: ExistingChatOption[];
  initialTargetChat?: { appType: AppType; chatId: string } | null;
  whatsappAutoAbbreviateDivider?: boolean;
  onToggleWhatsappAutoAbbreviateDivider?: () => void;
  myAvatar: string;
  usedAvatars: string[];
  isDarkMode?: boolean;
  onClose: () => void;
  onCreateConversation: (payload: SmartCreatorFinalPayload) => void;
}

const APP_CHOICES: Array<{ id: AppType; label: string; platform: 'iPhone' | 'Android'; color: string }> = [
  { id: 'messenger', label: 'Messenger', platform: 'iPhone', color: '#0084fe' },
  { id: 'whatsapp', label: 'WhatsApp Business', platform: 'iPhone', color: '#25d366' },
  { id: 'telegram', label: 'Telegram', platform: 'iPhone', color: '#229ed9' },
  { id: 'imessage', label: 'iMessage', platform: 'iPhone', color: '#34c759' },
  { id: 'tiktok', label: 'TikTok Chat', platform: 'iPhone', color: '#fe2c55' },
  { id: 'whatsapp_android', label: 'WhatsApp', platform: 'Android', color: '#1dab61' },
  { id: 'tiktok_android', label: 'TikTok', platform: 'Android', color: '#fe2c55' },
  { id: 'telegram_android', label: 'Telegram', platform: 'Android', color: '#2481cc' }
];

export const SmartConversationCreatorPage: React.FC<SmartConversationCreatorPageProps> = ({
  initialApp,
  existingChats = [],
  initialTargetChat = null,
  whatsappAutoAbbreviateDivider = true,
  onToggleWhatsappAutoAbbreviateDivider,
  myAvatar,
  usedAvatars,
  onClose,
  onCreateConversation
}) => {
  const initialSelectedApp = initialTargetChat?.appType || initialApp;
  const initialSelectedExisting = initialTargetChat?.chatId
    ? existingChats.find(
        (c) => c.id === initialTargetChat.chatId && c.appType === initialSelectedApp
      )
    : undefined;

  const [targetApp, setTargetApp] = useState<AppType>(initialSelectedApp);
  const [creationMode, setCreationMode] = useState<'new' | 'append'>(
    initialTargetChat?.chatId ? 'append' : 'new'
  );
  const [selectedExistingChatId, setSelectedExistingChatId] = useState<string>(
    initialTargetChat?.chatId || ''
  );
  const [localAbbrevWa, setLocalAbbrevWa] = useState<boolean>(whatsappAutoAbbreviateDivider);
  const isAbbreviateOn = onToggleWhatsappAutoAbbreviateDivider
    ? whatsappAutoAbbreviateDivider
    : localAbbrevWa;
  const handleToggleAbbreviate = () => {
    if (onToggleWhatsappAutoAbbreviateDivider) {
      onToggleWhatsappAutoAbbreviateDivider();
    } else {
      setLocalAbbrevWa((v) => !v);
    }
  };

  const [rawText, setRawText] = useState<string>('');
  const [hasAnalyzed, setHasAnalyzed] = useState(false);

  // Parsed state (editable)
  const [p1Name, setP1Name] = useState('John');
  const [p1Role, setP1Role] = useState('Investor');
  const [p2Name, setP2Name] = useState('Gideon');
  const [p2Role, setP2Role] = useState('Account Manager');
  const [messages, setMessages] = useState<SmartParsedMessage[]>([]);
  const [metaStats, setMetaStats] = useState({
    startDate: '',
    endDate: '',
    daysCount: 0,
    videoPlaceholderCount: 0,
    documentPlaceholderCount: 0,
    voicePlaceholderCount: 0,
    emojiCount: 0,
    hasGeneratedTimestamps: false
  });

  // Perspective: 0 = Participant 1 is "me", 1 = Participant 2 is "me"
  const [representedIndex, setRepresentedIndex] = useState<0 | 1>(1);

  // Contact customization
  const [contactNameOverride, setContactNameOverride] = useState<string | null>(
    initialSelectedExisting ? initialSelectedExisting.name : null
  );
  const [contactAvatar, setContactAvatar] = useState<string>(
    () => initialSelectedExisting?.avatar || getRandomAvatarUrl(usedAvatars)
  );
  const [contactDescriptionOverride, setContactDescriptionOverride] = useState<string | null>(null);
  const [defaultStatus, setDefaultStatus] = useState<DeliveryStatus>('read');

  // Uploaded photo queue (chronologically matched to photo placeholders)
  const [uploadedPhotos, setUploadedPhotos] = useState<UploadedQueuePhoto[]>([]);
  const [manualPhotoAssignments, setManualPhotoAssignments] = useState<Record<string, string | 'none'>>({});
  const [draggedPhotoIdx, setDraggedPhotoIdx] = useState<number | null>(null);
  const [replacingPhotoId, setReplacingPhotoId] = useState<string | null>(null);

  // Message inline editor state
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<{ url: string; caption?: string } | null>(null);

  useDeviceBackHandler(
    Boolean(lightboxImage || editingMsgId || hasAnalyzed),
    () => {
      if (lightboxImage) {
        setLightboxImage(null);
      } else if (editingMsgId) {
        setEditingMsgId(null);
      } else if (hasAnalyzed) {
        setHasAnalyzed(false);
      }
    },
    BACK_PRIORITY.MODAL_INNER
  );

  const multiPhotoInputRef = useRef<HTMLInputElement>(null);
  const replacePhotoInputRef = useRef<HTMLInputElement>(null);
  const contactAvatarInputRef = useRef<HTMLInputElement>(null);

  const appExistingChats = useMemo(
    () => existingChats.filter((c) => c.appType === targetApp && !c.isGroup),
    [existingChats, targetApp]
  );

  const selectedExistingChat = useMemo(
    () =>
      creationMode === 'append'
        ? existingChats.find((c) => c.id === selectedExistingChatId && c.appType === targetApp) || null
        : null,
    [creationMode, existingChats, selectedExistingChatId, targetApp]
  );

  const contactParticipantIndex: 0 | 1 = representedIndex === 0 ? 1 : 0;
  const defaultContactName = contactParticipantIndex === 0 ? p1Name : p2Name;
  const defaultContactRole = contactParticipantIndex === 0 ? p1Role : p2Role;
  const effectiveContactName =
    contactNameOverride !== null
      ? contactNameOverride
      : selectedExistingChat
        ? selectedExistingChat.name
        : defaultContactName;
  const effectiveContactDescription =
    contactDescriptionOverride !== null
      ? contactDescriptionOverride
      : selectedExistingChat?.subtitle || `${defaultContactRole} · Simulated Conversation`;
  const representedName = representedIndex === 0 ? p1Name : p2Name;

  const analyzeText = (textToParse: string) => {
    const trimmed = textToParse.trim();
    if (!trimmed) {
      showToast('Paste a written conversation first.', '📝');
      return;
    }
    const parsed = parseSmartConversationText(trimmed);
    if (parsed.messages.length === 0) {
      showToast('No messages could be detected. Use format "8:32 AM — Name: Message".', '⚠️');
      return;
    }

    const p1 = parsed.participants[0];
    const p2 = parsed.participants[1];
    setP1Name(p1?.name || 'Participant 1');
    setP1Role(p1?.role || 'Contact');
    setP2Name(p2?.name || 'Participant 2');
    setP2Role(p2?.role || 'Representative');
    setMessages(parsed.messages);
    setMetaStats({
      startDate: parsed.meta.startDate,
      endDate: parsed.meta.endDate,
      daysCount: parsed.meta.daysCount,
      videoPlaceholderCount: parsed.meta.videoPlaceholderCount,
      documentPlaceholderCount: parsed.meta.documentPlaceholderCount,
      voicePlaceholderCount: parsed.meta.voicePlaceholderCount,
      emojiCount: parsed.meta.emojiCount,
      hasGeneratedTimestamps: parsed.meta.hasGeneratedTimestamps
    });
    if (creationMode === 'append' && selectedExistingChat) {
      setContactNameOverride(selectedExistingChat.name);
      if (selectedExistingChat.avatar) setContactAvatar(selectedExistingChat.avatar);
    } else {
      setContactNameOverride(null);
    }
    setContactDescriptionOverride(null);
    setManualPhotoAssignments({});
    setRepresentedIndex(parsed.participants.length > 1 ? 1 : 0);
    setHasAnalyzed(true);
    showToast(
      `Analyzed ${parsed.messages.length} messages across ${parsed.meta.daysCount} day(s)!`,
      '✨'
    );
  };

  const [activePromptIndex, setActivePromptIndex] = useState(0);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [showPromptPreview, setShowPromptPreview] = useState(false);

  const activePrompt = AI_CONVERSATION_PROMPTS[activePromptIndex] || AI_CONVERSATION_PROMPTS[0];

  const handleNextPrompt = () => {
    setActivePromptIndex((prev) => (prev + 1) % AI_CONVERSATION_PROMPTS.length);
    setCopiedPrompt(false);
  };

  const handleCopyPrompt = async () => {
    const promptObj = AI_CONVERSATION_PROMPTS[activePromptIndex] || AI_CONVERSATION_PROMPTS[0];
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(promptObj.promptText);
      } else {
        const ta = document.createElement('textarea');
        ta.value = promptObj.promptText;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2200);
      showToast(
        `Prompt ${activePromptIndex + 1}/${AI_CONVERSATION_PROMPTS.length} copied! Paste into Gemini, Claude, or ChatGPT.`,
        '📋'
      );
    } catch {
      setShowPromptPreview(true);
      showToast('Opened prompt text below — copy & paste into any AI chat editor.', '📝');
    }
  };

  const handleReset = () => {
    setRawText('');
    setMessages([]);
    setUploadedPhotos([]);
    setManualPhotoAssignments({});
    setHasAnalyzed(false);
    setContactNameOverride(null);
    setContactDescriptionOverride(null);
    setEditingMsgId(null);
  };

  // Multi-photo upload
  const handleMultiPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const added: UploadedQueuePhoto[] = [];
    for (let i = 0; i < files.length; i++) {
      try {
        const compressedUrl = await compressImageFileToDataUrl(files[i], 560, 0.72);
        added.push({
          id: `up-photo-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
          url: compressedUrl,
          name: files[i].name || `Photo ${uploadedPhotos.length + added.length + 1}`
        });
      } catch {
        // skip unreadable image
      }
    }

    if (added.length > 0) {
      setUploadedPhotos((prev) => [...prev, ...added]);
      showToast(`Uploaded ${added.length} photo(s) & matched in order`, '📷');
    } else {
      showToast('Could not read selected image file(s)', '⚠️');
    }
    e.target.value = '';
  };

  const handleReplaceSinglePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const targetId = replacingPhotoId;
    setReplacingPhotoId(null);
    if (!file || !targetId) return;
    try {
      const compressedUrl = await compressImageFileToDataUrl(file, 560, 0.72);
      setUploadedPhotos((prev) =>
        prev.map((p) => (p.id === targetId ? { ...p, url: compressedUrl, name: file.name || p.name } : p))
      );
      showToast('Photo replaced!', '🖼️');
    } catch {
      showToast('Failed to replace photo', '⚠️');
    }
    e.target.value = '';
  };

  const handleMovePhoto = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= uploadedPhotos.length || fromIndex === toIndex) return;
    setUploadedPhotos((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(fromIndex, 1);
      copy.splice(toIndex, 0, moved);
      return copy;
    });
  };

  const handleDeleteUploadedPhoto = (id: string) => {
    setUploadedPhotos((prev) => prev.filter((p) => p.id !== id));
    setManualPhotoAssignments((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((k) => {
        if (next[k] === id) delete next[k];
      });
      return next;
    });
  };

  const handleContactAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 360, 0.82);
      setContactAvatar(dataUrl);
      showToast('Contact profile picture updated', '📸');
    } catch {
      showToast('Could not upload image', '⚠️');
    }
    e.target.value = '';
  };

  // Resolve chronological mapping for all messages
  const photoPlaceholders = useMemo(
    () => messages.filter((m) => m.isPhotoPlaceholder),
    [messages]
  );

  const resolvedMessages = useMemo(() => {
    let sequentialPhotoIdx = 0;
    return messages.map((msg) => {
      const manual = manualPhotoAssignments[msg.id];
      let matchedPhoto: UploadedQueuePhoto | undefined;

      if (manual === 'none') {
        matchedPhoto = undefined;
        if (msg.isPhotoPlaceholder) sequentialPhotoIdx += 1;
      } else if (manual) {
        matchedPhoto = uploadedPhotos.find((p) => p.id === manual);
        if (msg.isPhotoPlaceholder) sequentialPhotoIdx += 1;
      } else if (msg.isPhotoPlaceholder) {
        matchedPhoto = uploadedPhotos[sequentialPhotoIdx];
        sequentialPhotoIdx += 1;
      }

      const direction: 'me' | 'other' =
        msg.participantIndex === representedIndex ? 'me' : 'other';
      const formattedDivider =
        msg.dateDivider && targetApp === 'whatsapp' && isAbbreviateOn
          ? abbreviateDateDividerText(msg.dateDivider, false)
          : msg.dateDivider;

      return {
        ...msg,
        dateDivider: formattedDivider,
        direction,
        matchedPhoto
      };
    });
  }, [messages, uploadedPhotos, manualPhotoAssignments, representedIndex, targetApp, isAbbreviateOn]);

  const unreplacedPlaceholderCount = useMemo(
    () => resolvedMessages.filter((m) => m.isPhotoPlaceholder && !m.matchedPhoto).length,
    [resolvedMessages]
  );

  const extraPhotosCount = Math.max(0, uploadedPhotos.length - photoPlaceholders.length);

  const handleUpdateMessage = (id: string, patch: Partial<SmartParsedMessage>) => {
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  };

  const handleFlipMessageDirection = (id: string) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === id
          ? {
              ...m,
              participantIndex: m.participantIndex === 0 ? 1 : 0,
              senderName: m.participantIndex === 0 ? p2Name : p1Name
            }
          : m
      )
    );
  };

  const handleDeleteMessage = (id: string) => {
    setMessages((prev) => prev.filter((m) => m.id !== id));
  };

  const handleAddCustomMessage = () => {
    const newId = `smart-custom-${Date.now()}`;
    const last = messages[messages.length - 1];
    setMessages((prev) => [
      ...prev,
      {
        id: newId,
        dateLabel: last?.dateLabel || 'Today',
        participantIndex: contactParticipantIndex,
        senderName: effectiveContactName,
        time: '12:00 PM',
        text: 'New message...',
        mediaKind: 'text',
        isPhotoPlaceholder: false,
        status: defaultStatus,
        emojiCount: 0
      }
    ]);
    setEditingMsgId(newId);
  };

  const handleExportSimulatedScript = async () => {
    if (resolvedMessages.length === 0) return;
    const lines: string[] = [
      '[SIMULATED CONVERSATION - NOT A REAL CHAT LOG]',
      `App: ${APP_CHOICES.find((a) => a.id === targetApp)?.label || targetApp}`,
      `You (${representedName}) ↔ Contact (${effectiveContactName})`,
      ''
    ];
    for (const m of resolvedMessages) {
      if (m.dateDivider) {
        lines.push(`--- ${m.dateDivider} ---`);
      }
      const speaker = m.direction === 'me' ? representedName : effectiveContactName;
      const body = m.matchedPhoto
        ? isImagePlaceholderText(m.text)
          ? `[Uploaded Image: ${m.matchedPhoto.name}]`
          : `[Uploaded Image: ${m.matchedPhoto.name}] ${m.text}`
        : m.text;
      lines.push(`${m.time} — ${speaker}: ${body}`);
    }
    try {
      await navigator.clipboard?.writeText(lines.join('\n'));
      showToast('Simulated conversation exported & copied to clipboard!', '📋');
    } catch {
      showToast('Simulated conversation prepared for export', '📋');
    }
  };

  const handleSubmitCreate = () => {
    if (resolvedMessages.length === 0) {
      showToast('Please process a conversation before creating it.', '⚠️');
      return;
    }

    if (creationMode === 'append' && !selectedExistingChat) {
      showToast('Select an existing individual chat to add messages to.', '💬');
      return;
    }

    const finalPayload: SmartCreatorFinalPayload = {
      appType: targetApp,
      targetExistingChatId:
        creationMode === 'append' && selectedExistingChat
          ? selectedExistingChat.id
          : undefined,
      contactName: effectiveContactName.trim() || 'New Contact',
      contactAvatar: contactAvatar || getRandomAvatarUrl(usedAvatars),
      contactDescription: effectiveContactDescription.trim() || 'Simulated Conversation',
      representedName,
      defaultDeliveryStatus: defaultStatus,
      messages: resolvedMessages.map((m) => {
        const hasPhoto = Boolean(m.matchedPhoto?.url);
        const cleanText = hasPhoto && isImagePlaceholderText(m.text) ? ' ' : m.text;
        return {
          id: m.id,
          sender: m.direction,
          senderName: m.direction === 'me' ? representedName : effectiveContactName,
          senderAvatar: m.direction === 'me' ? myAvatar : contactAvatar,
          text: cleanText,
          time: m.time,
          dateDivider: m.dateDivider,
          reaction: m.reaction,
          status: m.status || defaultStatus,
          attachment: hasPhoto
            ? {
                type: 'image',
                url: m.matchedPhoto!.url,
                name: m.matchedPhoto!.name
              }
            : undefined
        };
      })
    };

    onCreateConversation(finalPayload);
  };

  return (
    <div className="fixed inset-0 z-[70] bg-[#f4f6f9] dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 flex flex-col overflow-hidden select-none">
      {/* Top Header */}
      <header className="shrink-0 bg-white dark:bg-neutral-900 border-b border-neutral-200 dark:border-neutral-800 px-3 sm:px-6 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 flex items-center justify-center shrink-0 cursor-pointer transition"
            title="Back to App"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-sm sm:text-lg font-extrabold tracking-tight truncate">
                Smart Conversation Creator
              </h1>
              <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-500/12 text-indigo-600 dark:text-indigo-400 text-[10px] font-bold">
                <Sparkles className="w-3 h-3" />
                <span>Simulated Studio</span>
              </span>
            </div>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
              Paste multi-day scripts, upload &amp; replace photos automatically, customize contact, and preview live
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={handleNextPrompt}
            className="px-2 sm:px-2.5 py-1.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200 text-[11px] sm:text-xs font-bold flex items-center gap-1 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition cursor-pointer whitespace-nowrap"
            title="Switch to the next AI prompt template"
          >
            <span>Next Prompt ({activePromptIndex + 1}/{AI_CONVERSATION_PROMPTS.length})</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => void handleCopyPrompt()}
            className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-[11px] sm:text-xs font-bold flex items-center gap-1.5 hover:opacity-90 transition cursor-pointer whitespace-nowrap"
            title="Copy AI prompt to paste into Gemini, Claude, or ChatGPT"
          >
            {copiedPrompt ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedPrompt ? 'Copied!' : 'Copy Prompt'}</span>
          </button>
          {hasAnalyzed && (
            <button
              type="button"
              onClick={handleReset}
              className="px-2.5 py-1.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 text-xs font-semibold hover:bg-neutral-200 dark:hover:bg-neutral-700 transition cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </header>

      {/* Scrollable Body */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y">
        <div className="max-w-5xl mx-auto p-3 sm:p-6 space-y-5 pb-28">
          {/* Simulated Content Notice Banner */}
          <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-2xl px-4 py-2.5 flex items-center gap-2.5 text-xs text-amber-900 dark:text-amber-200">
            <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>
              <strong>Simulated Conversation Creator:</strong> Conversations created or exported here are marked clearly as simulated conversations for mockups, demos, and storytelling.
            </span>
          </div>

          {/* Step 0: Target App & Mode Selection */}
          <section className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-4 space-y-3 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                Target Messaging App &amp; Destination
              </h2>
              <span className="text-[11px] font-semibold text-neutral-500">
                Selected:{' '}
                <strong className="text-neutral-900 dark:text-white">
                  {APP_CHOICES.find((a) => a.id === targetApp)?.label} ({APP_CHOICES.find((a) => a.id === targetApp)?.platform})
                </strong>
              </span>
            </div>
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {APP_CHOICES.map((app) => {
                const selected = targetApp === app.id;
                return (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => {
                      setTargetApp(app.id);
                      const firstForApp = existingChats.find(
                        (c) => c.appType === app.id && !c.isGroup
                      );
                      if (creationMode === 'append') {
                        setSelectedExistingChatId(firstForApp?.id || '');
                        if (firstForApp) {
                          setContactNameOverride(firstForApp.name);
                          if (firstForApp.avatar) setContactAvatar(firstForApp.avatar);
                        }
                      }
                    }}
                    className={`shrink-0 px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                      selected
                        ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 border-neutral-900 dark:border-white shadow-xs'
                        : 'bg-neutral-50 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: app.color }}
                    />
                    <span>{app.label}</span>
                    <span className="text-[10px] opacity-65">({app.platform})</span>
                  </button>
                );
              })}
            </div>

            {/* New Chat vs Add to Existing Individual Chat */}
            <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center gap-2.5 justify-between">
              <div className="inline-flex p-1 rounded-xl bg-neutral-100 dark:bg-neutral-800 gap-1 self-start">
                <button
                  type="button"
                  onClick={() => {
                    setCreationMode('new');
                    setContactNameOverride(null);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    creationMode === 'new'
                      ? 'bg-white dark:bg-neutral-900 text-[#0084fe] shadow-2xs'
                      : 'text-neutral-500 dark:text-neutral-400'
                  }`}
                >
                  Create New Chat
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCreationMode('append');
                    const chosen =
                      appExistingChats.find((c) => c.id === selectedExistingChatId) ||
                      appExistingChats[0];
                    if (chosen) {
                      setSelectedExistingChatId(chosen.id);
                      setContactNameOverride(chosen.name);
                      if (chosen.avatar) setContactAvatar(chosen.avatar);
                    }
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    creationMode === 'append'
                      ? 'bg-white dark:bg-neutral-900 text-[#0084fe] shadow-2xs'
                      : 'text-neutral-500 dark:text-neutral-400'
                  }`}
                >
                  Add to Existing Chat ({appExistingChats.length})
                </button>
              </div>

              {targetApp === 'whatsapp' && (
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-neutral-700 dark:text-neutral-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={isAbbreviateOn}
                    onChange={handleToggleAbbreviate}
                    className="accent-[#25d366] w-4 h-4 rounded"
                  />
                  <span>Auto-abbreviate dividers on iPhone WhatsApp (e.g. Mar 10, 2026)</span>
                </label>
              )}
            </div>

            {creationMode === 'append' && (
              <div className="p-3 rounded-xl bg-blue-50/70 dark:bg-blue-950/25 border border-blue-200/80 dark:border-blue-800/50 space-y-2">
                <div className="text-xs font-bold text-neutral-800 dark:text-neutral-100">
                  Select an existing {APP_CHOICES.find((a) => a.id === targetApp)?.label} individual chat to append these messages to:
                </div>
                {appExistingChats.length === 0 ? (
                  <div className="text-xs text-neutral-500">
                    No existing individual chats found in this app yet. Switch to &ldquo;Create New Chat&rdquo;.
                  </div>
                ) : (
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                    {appExistingChats.map((chatItem) => {
                      const active = selectedExistingChatId === chatItem.id;
                      return (
                        <button
                          key={chatItem.id}
                          type="button"
                          onClick={() => {
                            setSelectedExistingChatId(chatItem.id);
                            setContactNameOverride(chatItem.name);
                            if (chatItem.avatar) setContactAvatar(chatItem.avatar);
                          }}
                          className={`shrink-0 flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-left transition cursor-pointer ${
                            active
                              ? 'border-[#0084fe] bg-white dark:bg-neutral-900 shadow-xs'
                              : 'border-neutral-200 dark:border-neutral-700 bg-white/70 dark:bg-neutral-800/70 hover:bg-white'
                          }`}
                        >
                          <img
                            src={chatItem.avatar}
                            alt={chatItem.name}
                            className="w-7 h-7 rounded-full object-cover shrink-0"
                          />
                          <div className="min-w-0 max-w-[140px]">
                            <div className="text-xs font-bold truncate">{chatItem.name}</div>
                            {chatItem.subtitle && (
                              <div className="text-[10px] text-neutral-500 truncate">
                                {chatItem.subtitle}
                              </div>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Step 1: Large Conversation Input */}
          <section className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-4 space-y-3 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#0084fe]/12 text-[#0084fe] flex items-center justify-center font-bold text-xs">
                  1
                </div>
                <div>
                  <h2 className="text-sm font-bold">Conversation Input</h2>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    Paste a complete conversation spanning days, weeks, or months (dates, timestamps, emojis, photos, videos, docs, voice notes)
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleNextPrompt}
                  className="px-2.5 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200 text-[11px] font-bold flex items-center gap-1 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition cursor-pointer whitespace-nowrap"
                >
                  <span>Next Prompt ({activePromptIndex + 1}/{AI_CONVERSATION_PROMPTS.length})</span>
                  <ChevronRight className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyPrompt()}
                  className="px-2.5 py-1 rounded-lg bg-[#0084fe] hover:bg-blue-600 text-white text-[11px] font-bold flex items-center gap-1 transition cursor-pointer whitespace-nowrap"
                >
                  {copiedPrompt ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedPrompt ? 'Copied!' : 'Copy Prompt'}</span>
                </button>
              </div>
            </div>

            {/* AI Prompt Generator Card (8 Scenarios, up to 2 Months) */}
            <div className="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/25 border border-indigo-200/80 dark:border-indigo-800/50 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-indigo-900 dark:text-indigo-200 flex flex-wrap items-center gap-1.5">
                    <span>AI Prompt #{activePromptIndex + 1}/{AI_CONVERSATION_PROMPTS.length}: {activePrompt.title}</span>
                    <span className="text-[10px] font-bold text-[#0084fe]">
                      · {activePrompt.durationLabel}
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-600 dark:text-neutral-400 mt-0.5">
                    {activePrompt.summary} ({activePrompt.participantsHint}) — Copy into Gemini, Claude, or ChatGPT, then paste the AI result below.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPromptPreview((v) => !v)}
                  className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer shrink-0"
                >
                  {showPromptPreview ? 'Hide Prompt' : 'View Prompt'}
                </button>
              </div>
              {showPromptPreview && (
                <pre className="p-2.5 rounded-lg bg-white dark:bg-neutral-900 border border-indigo-200/60 dark:border-indigo-800/50 text-[10.5px] font-mono whitespace-pre-wrap max-h-48 overflow-y-auto overscroll-contain select-text text-neutral-700 dark:text-neutral-300">
                  {activePrompt.promptText}
                </pre>
              )}
            </div>

            <textarea
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              rows={9}
              placeholder={`Paste your conversation here, e.g.\n\n━━━━━━━━━━━━━━━━━━━━\nMONDAY, NOVEMBER 16, 2026\n━━━━━━━━━━━━━━━━━━━━\n\n8:32 AM — John: Good morning Gideon, how are you doing?\n\n8:35 AM — Gideon: Morning John! I'm doing great.\n\n10:21 AM — Gideon: 📷 Sent a photo`}
              className="w-full rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/70 p-3.5 text-xs sm:text-sm font-mono leading-relaxed outline-none focus:border-[#0084fe] transition select-text resize-y"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                Supports `[Time] — Name: Msg`, `Name (Time): Msg`, `Name: Msg` (auto-timestamps), multi-line replies, and date dividers.
              </span>
              <button
                type="button"
                onClick={() => analyzeText(rawText)}
                className="px-4 py-2 rounded-xl bg-[#0084fe] hover:bg-blue-600 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-xs transition cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>{hasAnalyzed ? 'Re-Analyze Conversation' : 'Process Conversation'}</span>
              </button>
            </div>

            {/* Detected Conversation Summary */}
            {hasAnalyzed && messages.length > 0 && (
              <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200/70 dark:border-neutral-700/60 space-y-1">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-400 flex items-center gap-1">
                    <Users className="w-3 h-3" />
                    <span>Detected Participants</span>
                  </div>
                  <div className="text-xs font-semibold">
                    • <strong>{p1Name}</strong> — <span className="text-neutral-500 dark:text-neutral-400">{p1Role}</span>
                  </div>
                  <div className="text-xs font-semibold">
                    • <strong>{p2Name}</strong> — <span className="text-neutral-500 dark:text-neutral-400">{p2Role}</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200/70 dark:border-neutral-700/60 space-y-1">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-400 flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    <span>Timeline &amp; Duration</span>
                  </div>
                  <div className="text-xs font-semibold">
                    Duration: <strong>{metaStats.daysCount} day(s)</strong> ({messages.length} messages)
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                    Start: {metaStats.startDate}
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                    End: {metaStats.endDate}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200/70 dark:border-neutral-700/60 space-y-1">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-400 flex items-center gap-1">
                    <FileText className="w-3 h-3" />
                    <span>Detected Message Types</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
                    <span className="px-2 py-0.5 rounded-lg bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700">
                      💬 {messages.length} Total
                    </span>
                    <span className="px-2 py-0.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/60">
                      📷 {photoPlaceholders.length} Photos
                    </span>
                    {metaStats.emojiCount > 0 && (
                      <span className="px-2 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200/70">
                        😊 {metaStats.emojiCount} Emojis
                      </span>
                    )}
                    {metaStats.videoPlaceholderCount > 0 && (
                      <span className="px-2 py-0.5 rounded-lg bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300">
                        🎥 {metaStats.videoPlaceholderCount} Video
                      </span>
                    )}
                    {metaStats.documentPlaceholderCount > 0 && (
                      <span className="px-2 py-0.5 rounded-lg bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300">
                        📄 {metaStats.documentPlaceholderCount} Doc
                      </span>
                    )}
                    {metaStats.voicePlaceholderCount > 0 && (
                      <span className="px-2 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300">
                        🎤 {metaStats.voicePlaceholderCount} Voice
                      </span>
                    )}
                  </div>
                  {metaStats.hasGeneratedTimestamps && (
                    <div className="text-[10px] text-neutral-500">
                      Auto-generated realistic timestamps where missing
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>

          {hasAnalyzed && messages.length > 0 && (
            <>
              {/* Step 2: Participant Perspective Selection */}
              <section className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-4 space-y-3 shadow-2xs">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-[#0084fe]/12 text-[#0084fe] flex items-center justify-center font-bold text-xs">
                    2
                  </div>
                  <div>
                    <h2 className="text-sm font-bold">
                      Who do you want to represent in this conversation?
                    </h2>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      Your selected person appears on the right (outgoing), and the other participant becomes your contact on the left.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { idx: 0 as const, name: p1Name, role: p1Role, otherName: p2Name },
                    { idx: 1 as const, name: p2Name, role: p2Role, otherName: p1Name }
                  ].map((choice) => {
                    const active = representedIndex === choice.idx;
                    return (
                      <button
                        key={choice.idx}
                        type="button"
                        onClick={() => {
                          setRepresentedIndex(choice.idx);
                          setContactNameOverride(null);
                          setContactDescriptionOverride(null);
                        }}
                        className={`p-3.5 rounded-2xl border-2 text-left flex items-center justify-between gap-3 transition cursor-pointer ${
                          active
                            ? 'border-[#0084fe] bg-blue-50/70 dark:bg-blue-950/30 shadow-xs'
                            : 'border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800/50'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-bold flex items-center gap-1.5">
                            <span className="truncate">{choice.name}</span>
                            <span className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                              — {choice.role}
                            </span>
                          </div>
                          <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                            {choice.name} on right (You) · Contact created: <strong>{choice.otherName}</strong>
                          </div>
                        </div>
                        <div
                          className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                            active
                              ? 'bg-[#0084fe] text-white'
                              : 'border-2 border-neutral-300 dark:border-neutral-600'
                          }`}
                        >
                          {active && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Step 3: Automatic Photo Upload & Message Replacement */}
              <section className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-4 space-y-3 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-indigo-500/12 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-xs">
                      3
                    </div>
                    <div>
                      <h2 className="text-sm font-bold">
                        Automatic Photo Upload &amp; Message Replacement
                      </h2>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        Upload photos in chronological order to automatically replace detected &ldquo;📷 Sent a photo&rdquo; placeholders, drag to reorder, or assign manually.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => multiPhotoInputRef.current?.click()}
                    className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Photos ({uploadedPhotos.length})</span>
                  </button>
                  <input
                    ref={multiPhotoInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleMultiPhotoUpload}
                    className="hidden"
                  />
                  <input
                    ref={replacePhotoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleReplaceSinglePhoto}
                    className="hidden"
                  />
                </div>

                {/* Detection Status Banner */}
                <div
                  className={`rounded-xl px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2 border ${
                    photoPlaceholders.length === 0 && uploadedPhotos.length === 0
                      ? 'bg-neutral-50 dark:bg-neutral-800/50 border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300'
                      : unreplacedPlaceholderCount > 0
                        ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200'
                        : 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {unreplacedPlaceholderCount > 0 ? (
                      <AlertCircle className="w-4 h-4 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    )}
                    <span>
                      {photoPlaceholders.length === 0 ? (
                        uploadedPhotos.length > 0 ? (
                          <>
                            <strong>{uploadedPhotos.length}</strong> photo(s) uploaded. No photo placeholders detected — use the preview dropdowns below to attach them to any message.
                          </>
                        ) : (
                          'No photo placeholders detected in text. You can still upload photos to attach manually in the preview below.'
                        )
                      ) : unreplacedPlaceholderCount > 0 ? (
                        <>
                          <strong>{photoPlaceholders.length}</strong> photo placeholder(s) detected,{' '}
                          <strong>{uploadedPhotos.length}</strong> uploaded — please upload{' '}
                          <strong>{unreplacedPlaceholderCount}</strong> more photo(s) or assign one manually below.
                        </>
                      ) : (
                        <>
                          All <strong>{photoPlaceholders.length}</strong> photo placeholder(s) automatically matched in chronological order!
                          {extraPhotosCount > 0 && ` (+${extraPhotosCount} extra photo available to assign manually)`}
                        </>
                      )}
                    </span>
                  </div>
                  {unreplacedPlaceholderCount > 0 && (
                    <button
                      type="button"
                      onClick={() => multiPhotoInputRef.current?.click()}
                      className="px-2.5 py-1 rounded-lg bg-amber-600 text-white text-[11px] font-bold hover:bg-amber-700 transition cursor-pointer"
                    >
                      + Upload Remaining
                    </button>
                  )}
                </div>

                {/* Detected Placeholders Summary Chips */}
                {photoPlaceholders.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {photoPlaceholders.map((ph, idx) => {
                      const matched = resolvedMessages.find((r) => r.id === ph.id)?.matchedPhoto;
                      return (
                        <span
                          key={ph.id}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                            matched
                              ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                              : 'bg-neutral-50 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300'
                          }`}
                        >
                          <span>Slot #{idx + 1}:</span>
                          <span>{ph.participantIndex === 0 ? p1Name : p2Name}</span>
                          <span className="opacity-70">({ph.time})</span>
                          <span>→ {matched ? `✓ ${matched.name}` : 'Waiting for photo'}</span>
                        </span>
                      );
                    })}
                  </div>
                )}

                {/* Uploaded Photo Cards with Drag & Drop + Reorder + Replace + Remove */}
                {uploadedPhotos.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 pt-1">
                    {uploadedPhotos.map((photo, idx) => (
                      <div
                        key={photo.id}
                        draggable
                        onDragStart={() => setDraggedPhotoIdx(idx)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => {
                          if (draggedPhotoIdx !== null && draggedPhotoIdx !== idx) {
                            handleMovePhoto(draggedPhotoIdx, idx);
                          }
                          setDraggedPhotoIdx(null);
                        }}
                        className={`group rounded-2xl border p-2 bg-neutral-50 dark:bg-neutral-800/70 space-y-2 transition ${
                          draggedPhotoIdx === idx
                            ? 'opacity-50 border-[#0084fe]'
                            : 'border-neutral-200 dark:border-neutral-700'
                        }`}
                      >
                        <div className="relative aspect-square rounded-xl overflow-hidden bg-neutral-200 dark:bg-neutral-900">
                          <img
                            src={photo.url}
                            alt={photo.name}
                            onClick={() => setLightboxImage({ url: photo.url, caption: `Photo #${idx + 1}: ${photo.name}` })}
                            className="w-full h-full object-cover cursor-zoom-in"
                          />
                          <div className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-black/70 text-white text-[10px] font-bold flex items-center gap-1">
                            <GripVertical className="w-3 h-3" />
                            <span>#{idx + 1}</span>
                          </div>
                        </div>

                        <div className="text-[11px] font-semibold truncate text-neutral-700 dark:text-neutral-300">
                          {photo.name}
                        </div>

                        <div className="flex items-center justify-between gap-1">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMovePhoto(idx, idx - 1)}
                              className="p-1.5 rounded-lg bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 disabled:opacity-35 hover:bg-neutral-100 cursor-pointer"
                              title="Move earlier"
                            >
                              <ArrowUp className="w-3 h-3 -rotate-90" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === uploadedPhotos.length - 1}
                              onClick={() => handleMovePhoto(idx, idx + 1)}
                              className="p-1.5 rounded-lg bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 disabled:opacity-35 hover:bg-neutral-100 cursor-pointer"
                              title="Move later"
                            >
                              <ArrowDown className="w-3 h-3 -rotate-90" />
                            </button>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setReplacingPhotoId(photo.id);
                                replacePhotoInputRef.current?.click();
                              }}
                              className="p-1.5 rounded-lg bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 hover:text-[#0084fe] cursor-pointer"
                              title="Replace photo"
                            >
                              <RefreshCw className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteUploadedPhoto(photo.id)}
                              className="p-1.5 rounded-lg bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 hover:bg-red-100 cursor-pointer"
                              title="Remove photo"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Step 4: Contact Customization */}
              <section className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-4 space-y-4 shadow-2xs">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-xs">
                    4
                  </div>
                  <div>
                    <h2 className="text-sm font-bold">Contact Customization</h2>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      Customize contact profile details, avatar, description, and default read/delivery indicators
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
                  {/* Profile Picture */}
                  <div className="sm:col-span-4 flex flex-col items-center gap-2.5 p-3 rounded-2xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200/70 dark:border-neutral-700/60">
                    <img
                      src={contactAvatar}
                      alt={effectiveContactName}
                      className="w-18 h-18 rounded-full object-cover border-2 border-white dark:border-neutral-700 shadow-sm"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => contactAvatarInputRef.current?.click()}
                        className="px-2.5 py-1 rounded-lg bg-[#0084fe] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Upload className="w-3 h-3" />
                        <span>Upload Photo</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setContactAvatar(getRandomAvatarUrl([...usedAvatars, contactAvatar]))}
                        className="px-2.5 py-1 rounded-lg bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Shuffle className="w-3 h-3" />
                        <span>Random</span>
                      </button>
                      <input
                        ref={contactAvatarInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleContactAvatarUpload}
                        className="hidden"
                      />
                    </div>
                  </div>

                  {/* Contact Name, Description, Read Status */}
                  <div className="sm:col-span-8 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 block mb-1">
                          Contact Name
                        </label>
                        <input
                          type="text"
                          value={effectiveContactName}
                          onChange={(e) => setContactNameOverride(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-xs font-semibold outline-none focus:border-[#0084fe]"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 block mb-1">
                          Default Read / Delivery Status
                        </label>
                        <select
                          value={defaultStatus}
                          onChange={(e) => {
                            const nextStatus = e.target.value as DeliveryStatus;
                            setDefaultStatus(nextStatus);
                            setMessages((prev) => prev.map((m) => ({ ...m, status: nextStatus })));
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-xs font-semibold outline-none focus:border-[#0084fe]"
                        >
                          <option value="read">Read / Seen (Blue Double Check)</option>
                          <option value="delivered">Delivered (Double Check)</option>
                          <option value="sent">Sent (Single Check)</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 block mb-1">
                        Contact Description / Bio
                      </label>
                      <input
                        type="text"
                        value={effectiveContactDescription}
                        onChange={(e) => setContactDescriptionOverride(e.target.value)}
                        placeholder="e.g. Investor · Portfolio Account"
                        className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-xs outline-none focus:border-[#0084fe]"
                      />
                    </div>
                  </div>
                </div>
              </section>

              {/* Step 5: Live Editable Conversation Preview */}
              <section className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden shadow-2xs">
                <div className="px-4 py-3 border-b border-neutral-100 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-2 bg-neutral-50/70 dark:bg-neutral-900">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={contactAvatar}
                      alt={effectiveContactName}
                      className="w-9 h-9 rounded-full object-cover"
                    />
                    <div>
                      <div className="text-sm font-bold flex items-center gap-1.5">
                        <span>{effectiveContactName}</span>
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[9px] font-extrabold uppercase">
                          Simulated
                        </span>
                      </div>
                      <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        You represent: <strong>{representedName}</strong> · Live Editable Preview ({resolvedMessages.length} msgs)
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleExportSimulatedScript}
                      className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-xs font-semibold flex items-center gap-1 hover:bg-neutral-100 transition cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Export (Simulated)</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleAddCustomMessage}
                      className="px-2.5 py-1.5 rounded-xl bg-[#0084fe]/12 text-[#0084fe] text-xs font-bold flex items-center gap-1 hover:bg-[#0084fe]/20 transition cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Message</span>
                    </button>
                  </div>
                </div>

                {/* Live Chat Bubbles Preview */}
                <div className="p-3 sm:p-5 bg-[#efeae2] dark:bg-[#0b141a] space-y-3 max-h-[540px] overflow-y-auto overscroll-contain touch-pan-y">
                  {resolvedMessages.map((msg) => {
                    const isMe = msg.direction === 'me';
                    const isEditing = editingMsgId === msg.id;

                    return (
                      <div key={msg.id} className="space-y-2">
                        {msg.dateDivider && (
                          <div className="flex justify-center my-2">
                            <span className="px-3 py-1 rounded-full bg-white/90 dark:bg-[#1f2c34] text-neutral-700 dark:text-neutral-200 text-[10px] font-bold tracking-wide shadow-2xs">
                              {msg.dateDivider}
                            </span>
                          </div>
                        )}

                        <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                          <div className={`flex items-end gap-2 max-w-[90%] sm:max-w-[75%] ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                            {!isMe && (
                              <img
                                src={contactAvatar}
                                alt={effectiveContactName}
                                className="w-6 h-6 rounded-full object-cover shrink-0 mb-1"
                              />
                            )}

                            <div
                              className={`rounded-2xl px-3 py-2 shadow-2xs space-y-1.5 relative ${
                                isMe
                                  ? 'bg-[#d9fdd3] dark:bg-[#005c4b] text-neutral-900 dark:text-white rounded-br-xs'
                                  : 'bg-white dark:bg-[#202c33] text-neutral-900 dark:text-neutral-100 rounded-bl-xs'
                              }`}
                            >
                              {/* Replaced Photo Attachment */}
                              {msg.matchedPhoto && (
                                <div
                                  onClick={() =>
                                    setLightboxImage({
                                      url: msg.matchedPhoto!.url,
                                      caption: !isImagePlaceholderText(msg.text) ? msg.text : undefined
                                    })
                                  }
                                  className="rounded-xl overflow-hidden max-w-[260px] relative cursor-zoom-in group/img"
                                >
                                  <img
                                    src={msg.matchedPhoto.url}
                                    alt={msg.matchedPhoto.name}
                                    className="w-full h-auto max-h-56 object-cover rounded-xl"
                                  />
                                  <div className="absolute top-1.5 right-1.5 p-1 rounded-full bg-black/55 text-white opacity-0 group-hover/img:opacity-100 transition">
                                    <Maximize2 className="w-3 h-3" />
                                  </div>
                                </div>
                              )}

                              {/* Unmatched photo / media placeholder visual */}
                              {!msg.matchedPhoto && msg.isPhotoPlaceholder && (
                                <button
                                  type="button"
                                  onClick={() => multiPhotoInputRef.current?.click()}
                                  className="w-full min-w-[200px] p-3 rounded-xl border-2 border-dashed border-amber-400/70 bg-amber-50/70 dark:bg-amber-950/30 flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-200 cursor-pointer"
                                >
                                  <ImageIcon className="w-4 h-4 shrink-0" />
                                  <span>
                                    Photo Slot #{(msg.photoSlotIndex ?? 0) + 1} — Click to upload photo
                                  </span>
                                </button>
                              )}

                              {!msg.matchedPhoto && msg.mediaKind === 'video' && (
                                <div className="flex items-center gap-1.5 text-xs font-semibold text-purple-600 dark:text-purple-300">
                                  <Video className="w-4 h-4" />
                                  <span>{msg.text}</span>
                                </div>
                              )}

                              {!msg.matchedPhoto && msg.mediaKind === 'document' && (
                                <div className="flex items-center gap-1.5 text-xs font-semibold text-sky-600 dark:text-sky-300">
                                  <File className="w-4 h-4" />
                                  <span>{msg.text}</span>
                                </div>
                              )}

                              {!msg.matchedPhoto && msg.mediaKind === 'voice' && (
                                <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-300">
                                  <Mic className="w-4 h-4" />
                                  <span>{msg.text}</span>
                                </div>
                              )}

                              {/* Message Text (never display literal placeholder text when replaced with photo) */}
                              {!(msg.matchedPhoto && isImagePlaceholderText(msg.text)) &&
                                msg.mediaKind === 'text' && (
                                  <p className="text-[13px] leading-snug whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                                    {msg.text}
                                  </p>
                                )}

                              {!(msg.matchedPhoto && isImagePlaceholderText(msg.text)) &&
                                msg.mediaKind !== 'text' &&
                                !msg.isPhotoPlaceholder &&
                                msg.mediaKind !== 'video' &&
                                msg.mediaKind !== 'document' &&
                                msg.mediaKind !== 'voice' && (
                                  <p className="text-[13px] leading-snug whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                                    {msg.text}
                                  </p>
                                )}

                              <div className="flex items-center justify-end gap-1 text-[10px] opacity-70">
                                {msg.reaction && <span className="mr-1">{msg.reaction}</span>}
                                <span>{msg.time}</span>
                                {isMe && (
                                  msg.status === 'read' ? (
                                    <CheckCheck className="w-3 h-3 text-[#0084fe]" />
                                  ) : msg.status === 'delivered' ? (
                                    <CheckCheck className="w-3 h-3" />
                                  ) : (
                                    <Check className="w-3 h-3" />
                                  )
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Quick Per-Message Action Row */}
                          <div className="flex flex-wrap items-center gap-1 mt-1 px-1">
                            <button
                              type="button"
                              onClick={() => setEditingMsgId(isEditing ? null : msg.id)}
                              className="px-2 py-0.5 rounded-md bg-white/85 dark:bg-neutral-800/90 text-[10px] font-semibold text-neutral-700 dark:text-neutral-300 hover:text-[#0084fe] flex items-center gap-1 cursor-pointer shadow-2xs"
                            >
                              <Edit3 className="w-2.5 h-2.5" />
                              <span>{isEditing ? 'Done' : 'Edit'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleFlipMessageDirection(msg.id)}
                              className="px-2 py-0.5 rounded-md bg-white/85 dark:bg-neutral-800/90 text-[10px] font-semibold text-neutral-700 dark:text-neutral-300 hover:text-[#0084fe] flex items-center gap-1 cursor-pointer shadow-2xs"
                            >
                              <ArrowLeftRight className="w-2.5 h-2.5" />
                              <span>{isMe ? 'Move Left' : 'Move Right'}</span>
                            </button>
                            {uploadedPhotos.length > 0 && (
                              <select
                                value={manualPhotoAssignments[msg.id] ?? (msg.matchedPhoto?.id || '')}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setManualPhotoAssignments((prev) => ({
                                    ...prev,
                                    [msg.id]: val === '__none__' ? 'none' : val
                                  }));
                                }}
                                className="px-1.5 py-0.5 rounded-md bg-white/85 dark:bg-neutral-800/90 text-[10px] font-semibold text-neutral-700 dark:text-neutral-200 border border-neutral-200/70 dark:border-neutral-700 cursor-pointer"
                                title="Assign uploaded photo"
                              >
                                <option value="">Auto photo</option>
                                <option value="__none__">No photo</option>
                                {uploadedPhotos.map((up, upIdx) => (
                                  <option key={up.id} value={up.id}>
                                    Photo #{upIdx + 1}: {up.name.slice(0, 14)}
                                  </option>
                                ))}
                              </select>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDeleteMessage(msg.id)}
                              className="p-1 rounded-md bg-white/85 dark:bg-neutral-800/90 text-red-500 hover:bg-red-50 cursor-pointer shadow-2xs"
                              title="Remove message"
                            >
                              <Trash2 className="w-2.5 h-2.5" />
                            </button>
                          </div>

                          {/* Expanded Inline Message Editor */}
                          {isEditing && (
                            <div className="mt-1.5 w-full max-w-md rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 p-2.5 space-y-2 shadow-md">
                              <textarea
                                value={msg.text}
                                onChange={(e) => handleUpdateMessage(msg.id, { text: e.target.value })}
                                rows={2}
                                placeholder="Edit message or photo caption..."
                                className="w-full px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-xs outline-none focus:border-[#0084fe]"
                              />
                              <div className="grid grid-cols-3 gap-2">
                                <input
                                  type="text"
                                  value={msg.time}
                                  onChange={(e) => handleUpdateMessage(msg.id, { time: e.target.value })}
                                  placeholder="8:32 AM"
                                  className="px-2 py-1 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-[11px] font-semibold outline-none"
                                />
                                <input
                                  type="text"
                                  value={msg.dateDivider || ''}
                                  onChange={(e) =>
                                    handleUpdateMessage(msg.id, {
                                      dateDivider: e.target.value || undefined
                                    })
                                  }
                                  placeholder="Date divider (opt.)"
                                  className="px-2 py-1 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-[11px] outline-none"
                                />
                                <select
                                  value={msg.status}
                                  onChange={(e) =>
                                    handleUpdateMessage(msg.id, {
                                      status: e.target.value as DeliveryStatus
                                    })
                                  }
                                  className="px-2 py-1 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-[11px] font-semibold outline-none"
                                >
                                  <option value="read">Read</option>
                                  <option value="delivered">Delivered</option>
                                  <option value="sent">Sent</option>
                                </select>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          )}
        </div>
      </div>

      {/* Fixed Bottom Creation Bar */}
      <footer className="shrink-0 bg-white dark:bg-neutral-900 border-t border-neutral-200 dark:border-neutral-800 px-4 py-3 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 text-xs font-bold hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
        >
          Cancel
        </button>

        <div className="flex items-center gap-2">
          {hasAnalyzed && messages.length > 0 && (
            <button
              type="button"
              onClick={handleSubmitCreate}
              className="px-5 py-2.5 rounded-xl bg-[#0084fe] hover:bg-blue-600 text-white text-xs sm:text-sm font-extrabold flex items-center gap-2 shadow-md transition cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {creationMode === 'append' && selectedExistingChat
                  ? `Add Messages to ${selectedExistingChat.name}`
                  : 'Create Conversation'}
              </span>
            </button>
          )}
        </div>
      </footer>

      <ImageLightboxModal
        imageUrl={lightboxImage?.url || null}
        caption={lightboxImage?.caption}
        onClose={() => setLightboxImage(null)}
      />
    </div>
  );
};
