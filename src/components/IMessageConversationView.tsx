import React, { useState, useRef, useEffect } from 'react';
import {
  IMessageChat,
  IMessageMessage,
  AutoReplyMode,
  User,
  Attachment,
  ReplyReference
} from '../types';
import { VoiceNoteBubble } from './VoiceNoteBubble';
import { ImageLightboxModal, isImagePlaceholderText } from './ImageLightboxModal';
import { BACK_PRIORITY, useDeviceBackHandler } from '../utils/deviceBack';
import {
  ChevronLeft,
  ChevronRight,
  Video,
  Plus,
  Mic,
  Square,
  ArrowUp,
  Lock,
  Edit2,
  Trash2,
  Calendar,
  Upload,
  X,
  Reply,
  Sparkles,
  Bot,
  Users,
  BookmarkCheck,
  Palette,
  Copy,
  Pin,
  Image as ImageIcon
} from 'lucide-react';
import { showToast } from '../utils/toast';
import { MemberManager } from './MemberManager';
import { ProfileTwoSideSwitcher, ChatProfileFunctionsTable } from './ChatProfileFunctionsTable';
import {
  SAMPLE_GROUP_TOPICS,
  compressImageFileToDataUrl
} from '../utils/randomUsers';

interface IMessageConversationViewProps {
  chat: IMessageChat;
  totalUnreadCount?: number;
  usedAvatars?: string[];
  onBack: () => void;
  onSendMessage: (
    text: string,
    sender?: 'me' | 'other',
    attachment?: Attachment,
    replyTo?: ReplyReference
  ) => void;
  onEditMessage: (messageId: string | number, updates: Partial<IMessageMessage>) => void;
  onDeleteMessage: (messageId: string | number) => void;
  onDeleteChat?: () => void;
  onAddDateDivider: (dateText: string) => void;
  onUpdateChat?: (updates: Partial<IMessageChat>) => void;
  onSaveChat?: () => void;
  onOpenHistoryGenerator?: () => void;
  onOpenSmartCreator?: () => void;
  onEnsureGroupInvite?: () => Promise<string | null>;
  onStartCall?: (isVideo: boolean) => void;
  onStartGroupCall?: () => void;
  isDarkMode?: boolean;
  showStatusBar?: boolean;
  watermarkText?: string;
}

export const IMessageConversationView: React.FC<IMessageConversationViewProps> = ({
  chat,
  totalUnreadCount = 21,
  usedAvatars = [],
  onBack,
  onSendMessage,
  onEditMessage,
  onDeleteMessage,
  onDeleteChat,
  onAddDateDivider,
  onUpdateChat,
  onSaveChat,
  onOpenHistoryGenerator,
  onOpenSmartCreator,
  onEnsureGroupInvite,
  onStartCall,
  onStartGroupCall,
  isDarkMode = false,
  showStatusBar = true,
  watermarkText
}) => {
  const [inputText, setInputText] = useState('');
  const [activeSenderSide, setActiveSenderSide] = useState<'me' | 'other'>('me');
  const [profileModalSide, setProfileModalSide] = useState<'profile' | 'functions'>('profile');
  const [replyingTo, setReplyingTo] = useState<ReplyReference | null>(null);
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const [audioTimer, setAudioTimer] = useState(0);
  const [lightboxImage, setLightboxImage] = useState<{ url: string; caption?: string } | null>(null);

  // Action sheet / Modals
  const [showPlusMenu, setShowPlusMenu] = useState(false);
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoCaption, setPhotoCaption] = useState('');
  const [photoSender, setPhotoSender] = useState<'me' | 'other'>('me');
  const photoInputRef = useRef<HTMLInputElement>(null);

  const [editingMessage, setEditingMessage] = useState<IMessageMessage | null>(null);
  const [editText, setEditText] = useState('');
  const [editTime, setEditTime] = useState('');
  const [editSender, setEditSender] = useState<'me' | 'other' | 'system'>('me');
  const [editStatus, setEditStatus] = useState<'sent' | 'delivered' | 'read'>('delivered');
  const [editAttachment, setEditAttachment] = useState<Attachment | undefined>(undefined);
  const editPhotoInputRef = useRef<HTMLInputElement>(null);

  const [showDividerModal, setShowDividerModal] = useState(false);
  const [dividerText, setDividerText] = useState('Today');

  const [showProfileModal, setShowProfileModal] = useState(false);
  const [editName, setEditName] = useState(chat.name);
  const [editAvatar, setEditAvatar] = useState(chat.avatarUrl || '');
  const [editIsUnknown, setEditIsUnknown] = useState(Boolean(chat.isUnknownSender));
  const [editDeliveryStatus, setEditDeliveryStatus] = useState<'sent' | 'delivered' | 'read'>(
    chat.defaultDeliveryStatus || 'delivered'
  );
  const [editAutoReplyEnabled, setEditAutoReplyEnabled] = useState(Boolean(chat.autoReply?.enabled));
  const [editAutoReplyMode, setEditAutoReplyMode] = useState<AutoReplyMode>(
    chat.autoReply?.mode || 'friend'
  );
  const [editAutoReplyDelay, setEditAutoReplyDelay] = useState<number>(
    chat.autoReply?.delayMs ?? 1400
  );
  const [editCustomReply, setEditCustomReply] = useState(chat.autoReply?.customReply || '');
  const [editGroupActive, setEditGroupActive] = useState(Boolean(chat.groupActive));
  const [editGroupTopic, setEditGroupTopic] = useState(chat.groupTopic || SAMPLE_GROUP_TOPICS[0]);
  const [editVoiceNotes, setEditVoiceNotes] = useState(Boolean(chat.voiceNotesEnabled ?? true));
  const [editGroupMembers, setEditGroupMembers] = useState<User[]>(chat.groupMembers || []);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const wallpaperInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useDeviceBackHandler(
    Boolean(
      lightboxImage ||
        editingMessage ||
        showPhotoModal ||
        showDividerModal ||
        showProfileModal ||
        showPlusMenu ||
        replyingTo
    ),
    () => {
      if (lightboxImage) {
        setLightboxImage(null);
      } else if (editingMessage) {
        setEditingMessage(null);
      } else if (showPhotoModal) {
        setShowPhotoModal(false);
      } else if (showDividerModal) {
        setShowDividerModal(false);
      } else if (showProfileModal) {
        setShowProfileModal(false);
      } else if (showPlusMenu) {
        setShowPlusMenu(false);
      } else if (replyingTo) {
        setReplyingTo(null);
      }
    },
    BACK_PRIORITY.INBOX_SUBMODAL
  );

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chat.messages.length]);

  useEffect(() => {
    setEditName(chat.name);
    setEditAvatar(chat.avatarUrl || '');
    setEditIsUnknown(Boolean(chat.isUnknownSender));
    setEditDeliveryStatus(chat.defaultDeliveryStatus || 'delivered');
    setEditAutoReplyEnabled(Boolean(chat.autoReply?.enabled));
    setEditAutoReplyMode(chat.autoReply?.mode || 'friend');
    setEditAutoReplyDelay(chat.autoReply?.delayMs ?? 1400);
    setEditCustomReply(chat.autoReply?.customReply || '');
    setEditGroupActive(Boolean(chat.groupActive));
    setEditGroupTopic(chat.groupTopic || SAMPLE_GROUP_TOPICS[0]);
    setEditVoiceNotes(Boolean(chat.voiceNotesEnabled ?? true));
    setEditGroupMembers(chat.groupMembers || []);
  }, [chat]);

  useEffect(() => {
    if (!isRecordingAudio) {
      setAudioTimer(0);
      return;
    }
    const timer = setInterval(() => setAudioTimer((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [isRecordingAudio]);

  const firstName = chat.name.split(' ')[0] || 'Contact';

  const lastOutgoingIdx = (() => {
    for (let i = chat.messages.length - 1; i >= 0; i--) {
      if (chat.messages[i].sender === 'me' && !chat.messages[i].dateDivider) return i;
    }
    return -1;
  })();

  const handleSend = (overrideSender?: 'me' | 'other') => {
    const trimmed = inputText.trim();
    if (!trimmed) return;
    onSendMessage(trimmed, overrideSender || activeSenderSide, undefined, replyingTo || undefined);
    setInputText('');
    setReplyingTo(null);
  };

  const handleOpenEdit = (msg: IMessageMessage) => {
    setEditingMessage(msg);
    setEditText(msg.dateDivider || msg.text);
    setEditTime(msg.time || '');
    setEditSender(msg.sender);
    setEditStatus(msg.status || chat.defaultDeliveryStatus || 'delivered');
    setEditAttachment(msg.attachment);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMessage) return;
    if (editingMessage.dateDivider) {
      onEditMessage(editingMessage.id, { dateDivider: editText.trim() || 'Today' });
    } else {
      if (!editText.trim() && !editAttachment) {
        showToast('Enter message text or attach a photo', '⚠️');
        return;
      }
      onEditMessage(editingMessage.id, {
        text: editText.trim(),
        time: editTime.trim(),
        sender: editSender,
        status: editSender === 'me' ? editStatus : undefined,
        attachment: editAttachment,
        isEdited: true
      });
    }
    setEditingMessage(null);
  };

  const handleEditAttachmentUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await compressImageFileToDataUrl(file, 720, 0.78);
      setEditAttachment({ type: 'image', url });
      showToast('Image attached to message', '🖼️');
    } catch {
      showToast('Could not load image', '⚠️');
    }
    e.target.value = '';
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateChat?.({
      name: editName.trim() || chat.name,
      avatarUrl: editAvatar,
      isUnknownSender: editIsUnknown,
      defaultDeliveryStatus: editDeliveryStatus,
      autoReply: chat.isGroup
        ? undefined
        : {
            enabled: editAutoReplyEnabled,
            mode: editAutoReplyMode,
            delayMs: editAutoReplyDelay,
            customReply: editCustomReply.trim()
          },
      groupActive: chat.isGroup ? editGroupActive : undefined,
      groupTopic: chat.isGroup ? editGroupTopic.trim() : undefined,
      voiceNotesEnabled: chat.isGroup ? editVoiceNotes : undefined,
      groupMembers: chat.isGroup ? editGroupMembers : undefined
    });
    setShowProfileModal(false);
    showToast('iMessage settings saved', '✅');
  };

  const handleUploadImage = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'photo' | 'avatar' | 'wallpaper'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(
        file,
        target === 'wallpaper' ? 1080 : 600,
        0.85
      );
      if (target === 'photo') setPhotoUrl(dataUrl);
      else if (target === 'avatar') setEditAvatar(dataUrl);
      else {
        onUpdateChat?.({ wallpaper: dataUrl });
        showToast('Wallpaper updated', '🖼️');
      }
    } catch {
      showToast('Failed to load image', '⚠️');
    }
    e.target.value = '';
  };

  const bgStyle: React.CSSProperties = chat.wallpaper
    ? {
        backgroundImage: `url(${chat.wallpaper})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center'
      }
    : {};

  return (
    <div
      className={`flex-1 flex flex-col h-full select-none overflow-hidden relative font-sans transition-colors ${
        isDarkMode ? 'bg-[#000000] text-white' : 'bg-white text-black'
      }`}
    >
      {/* 1. iOS Status Bar */}
      {showStatusBar && (
        <div
          className={`px-6 pt-3 pb-1 flex justify-between items-center text-[15px] font-semibold z-20 ${
            isDarkMode ? 'bg-[#000000] text-white' : 'bg-white text-black'
          }`}
        >
          <span className="font-bold tracking-tight flex items-center gap-1">
            1:42 <span className="text-xs">🌙</span>
          </span>
          <div className="flex items-center gap-1.5">
            <div className="flex items-end gap-0.5 h-3">
              <span className={`w-1 h-1.5 rounded-xs ${isDarkMode ? 'bg-white' : 'bg-black'}`} />
              <span className={`w-1 h-2 rounded-xs ${isDarkMode ? 'bg-white' : 'bg-black'}`} />
              <span className={`w-1 h-2.5 rounded-xs ${isDarkMode ? 'bg-white' : 'bg-black'}`} />
              <span className={`w-1 h-3 rounded-xs ${isDarkMode ? 'bg-white/40' : 'bg-black/30'}`} />
            </div>
            <svg className="w-4 h-4 fill-current ml-0.5" viewBox="0 0 24 24">
              <path d="M12 4C7.31 4 3.07 5.9 0 8.98L12 21 24 8.98A16.88 16.88 0 0 0 12 4z" />
            </svg>
            <div
              className={`w-6 h-3 rounded-xs border p-0.5 flex items-center ml-0.5 ${
                isDarkMode ? 'border-white/50' : 'border-black/40'
              }`}
            >
              <div className={`w-3/5 h-full rounded-[1px] ${isDarkMode ? 'bg-white' : 'bg-neutral-500'}`} />
            </div>
          </div>
        </div>
      )}

      {/* 2. Floating iOS Messages Header (matching reference screenshot) */}
      <div
        className={`px-4 ${
          showStatusBar ? 'pt-1 pb-2' : 'pt-[max(0.85rem,env(safe-area-inset-top))] pb-2'
        } flex items-center justify-between relative z-20`}
      >
        {/* Left: Back Pill with unread badge */}
        <button
          type="button"
          onClick={onBack}
          className={`flex items-center gap-1.5 pl-2 pr-2.5 py-1.5 rounded-full border backdrop-blur-md shadow-2xs cursor-pointer active:scale-95 transition ${
            isDarkMode
              ? 'bg-[#1c1c1e]/90 border-white/10 text-white'
              : 'bg-[#f4f4f6]/90 border-black/5 text-black'
          }`}
        >
          <ChevronLeft className="w-5 h-5 stroke-[2.2]" />
          <span className="px-1.5 py-0.5 rounded-full bg-black dark:bg-white text-white dark:text-black text-[11px] font-bold leading-none">
            {totalUnreadCount}
          </span>
        </button>

        {/* Center: Avatar overlapping Name/Number Pill */}
        <div
          onClick={() => setShowProfileModal(true)}
          className="flex flex-col items-center cursor-pointer hover:opacity-90 transition -mt-1 max-w-[60%]"
          title="Tap to edit contact, group, auto-reply & settings"
        >
          {chat.avatarUrl ? (
            <img
              src={chat.avatarUrl}
              alt={chat.name}
              className="w-11 h-11 rounded-full aspect-square object-cover border-2 border-white dark:border-black shadow-xs z-10"
            />
          ) : (
            <div className="w-11 h-11 rounded-full bg-gradient-to-b from-[#9aa5c4] to-[#7f89ab] flex items-center justify-center border-2 border-white dark:border-black shadow-xs z-10 overflow-hidden">
              <svg viewBox="0 0 24 24" className="w-7 h-7 fill-white/95 translate-y-0.5">
                <path d="M12 12c2.48 0 4.5-2.02 4.5-4.5S14.48 3 12 3 7.5 5.02 7.5 7.5 9.52 12 12 12zm0 2.25c-3.04 0-9 1.52-9 4.5V21h18v-2.25c0-2.98-5.96-4.5-9-4.5z" />
              </svg>
            </div>
          )}
          <div
            className={`-mt-2 px-3 pt-1.5 pb-1 rounded-full border backdrop-blur-md shadow-2xs flex items-center gap-0.5 max-w-full ${
              isDarkMode
                ? 'bg-[#1c1c1e]/95 border-white/10 text-white'
                : 'bg-[#f8f8fa]/95 border-black/5 text-black'
            }`}
          >
            <span className="text-[13px] font-semibold truncate">{chat.name}</span>
            <ChevronRight className="w-3.5 h-3.5 text-[#8e8e93] shrink-0" />
          </div>
        </div>

        {/* Right: Video Call button */}
        <button
          type="button"
          onClick={() => (chat.isGroup && onStartGroupCall ? onStartGroupCall() : onStartCall?.(true))}
          className={`w-10 h-10 rounded-full border backdrop-blur-md flex items-center justify-center shadow-2xs cursor-pointer active:scale-95 transition ${
            isDarkMode
              ? 'bg-[#1c1c1e]/90 border-white/10 text-white'
              : 'bg-[#f4f4f6]/90 border-black/5 text-black'
          }`}
          title="FaceTime / Video Call"
        >
          <Video className="w-5 h-5 stroke-[1.8]" />
        </button>
      </div>

      {/* 3. Messages Flow */}
      <div className="flex-1 overflow-y-auto px-3.5 pt-2 pb-4 relative" style={bgStyle}>
        {chat.wallpaper && <div className="absolute inset-0 bg-black/15 pointer-events-none" />}

        {watermarkText && (
          <div className="pointer-events-none sticky top-1/2 -translate-y-1/2 z-30 flex items-center justify-center h-0 overflow-visible opacity-20 select-none">
            <span className="-rotate-12 text-xl font-black tracking-widest uppercase text-neutral-700 dark:text-white px-4 py-1 border-2 border-current rounded-xl">
              {watermarkText}
            </span>
          </div>
        )}

        {/* Top iMessage Encrypted label */}
        <div className="relative z-10 flex flex-col items-center text-center my-2 select-none">
          <span className="text-[11px] font-semibold text-[#8e8e93]">iMessage</span>
          <span className="text-[11px] text-[#8e8e93] flex items-center gap-1">
            <Lock className="w-2.5 h-2.5" />
            <span>Encrypted</span>
          </span>
        </div>

        <div className="relative z-10 flex flex-col space-y-1.5">
          {chat.messages.map((msg, idx) => {
            if (msg.dateDivider) {
              return (
                <div key={msg.id} className="flex justify-center my-2">
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(msg)}
                    className="text-[11px] font-medium text-[#8e8e93] hover:text-[#007aff] transition cursor-pointer"
                    title="Tap to edit timestamp divider"
                  >
                    {msg.dateDivider}
                  </button>
                </div>
              );
            }

            if (msg.sender === 'system') {
              return (
                <div key={msg.id} className="flex justify-center my-1.5">
                  <span className="text-[11px] text-[#8e8e93] bg-black/5 dark:bg-white/10 px-2.5 py-0.5 rounded-full">
                    {msg.text}
                  </span>
                </div>
              );
            }

            const isMe = msg.sender === 'me';
            const nextMsg = chat.messages[idx + 1];
            const isLastInRun =
              !nextMsg || Boolean(nextMsg.dateDivider) || nextMsg.sender !== msg.sender;
            const showGroupSender = !isMe && chat.isGroup && Boolean(msg.senderName);
            const isAudio = msg.attachment?.type === 'audio';
            const showDelivery = isMe && idx === lastOutgoingIdx;
            const deliveryLabel =
              (msg.status || chat.defaultDeliveryStatus || 'delivered') === 'read'
                ? 'Read'
                : (msg.status || chat.defaultDeliveryStatus || 'delivered') === 'sent'
                  ? 'Sent'
                  : 'Delivered';

            return (
              <div key={msg.id} className="flex flex-col">
                <div
                  className={`flex items-end gap-1.5 group/immsg ${
                    isMe ? 'justify-end' : 'justify-start'
                  }`}
                >
                  {showGroupSender && msg.senderAvatar && (
                    <img
                      src={msg.senderAvatar}
                      alt={msg.senderName}
                      className="w-6 h-6 rounded-full aspect-square object-cover shrink-0 mb-0.5"
                    />
                  )}

                  {isAudio ? (
                    <div
                      onClick={() => handleOpenEdit(msg)}
                      className="max-w-[82%] cursor-pointer space-y-1 relative"
                    >
                      {showGroupSender && (
                        <span className="block text-[11px] font-semibold text-[#8e8e93] px-2">
                          {msg.senderName}
                        </span>
                      )}
                      <VoiceNoteBubble
                        id={String(msg.id)}
                        duration={
                          typeof msg.attachment?.duration === 'number'
                            ? `0:${String(msg.attachment.duration).padStart(2, '0')}`
                            : msg.attachment?.duration || '0:12'
                        }
                        spokenText={msg.text}
                        time={msg.time}
                        isMe={isMe}
                        isDarkSurface={isDarkMode}
                        variant="imessage"
                      />
                    </div>
                  ) : (
                    <div
                      onClick={() => handleOpenEdit(msg)}
                      className={`relative max-w-[78%] px-3.5 py-2 cursor-pointer transition active:scale-[0.98] ${
                        isMe
                          ? 'bg-[#1992fe] text-white rounded-[20px] rounded-br-[6px]'
                          : isDarkMode
                            ? 'bg-[#262629] text-white rounded-[20px] rounded-bl-[6px]'
                            : 'bg-[#e9e9eb] text-black rounded-[20px] rounded-bl-[6px]'
                      }`}
                      title="Tap to edit text, status, side, or reply"
                    >
                      {showGroupSender && (
                        <span className="block text-[11px] font-semibold text-[#8e8e93] mb-0.5">
                          {msg.senderName}
                        </span>
                      )}

                      {msg.replyTo && (
                        <div
                          className={`mb-1.5 rounded-xl px-2.5 py-1 text-[11px] border-l-2 ${
                            isMe
                              ? 'bg-white/15 border-white/80 text-white'
                              : 'bg-black/5 dark:bg-white/10 border-[#007aff]'
                          }`}
                        >
                          <span className="font-bold block truncate">{msg.replyTo.sender}</span>
                          <span className="line-clamp-1 opacity-85">{msg.replyTo.text}</span>
                        </div>
                      )}

                      {msg.attachment?.type === 'image' && msg.attachment.url && (
                        <div
                          onClick={(e) => {
                            e.stopPropagation();
                            setLightboxImage({ url: msg.attachment!.url, caption: msg.text });
                          }}
                          className="mb-1 rounded-xl overflow-hidden max-h-60 cursor-zoom-in"
                        >
                          <img
                            src={msg.attachment.url}
                            alt="Attachment"
                            className="w-full object-cover rounded-xl"
                          />
                        </div>
                      )}

                      {!(msg.attachment?.type === 'image' && isImagePlaceholderText(msg.text)) && (
                        <p className="text-[16px] leading-[1.32] whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                          {msg.text}
                        </p>
                      )}

                      {/* Classic iMessage bottom corner tail SVG */}
                      {isLastInRun && (
                        <svg
                          viewBox="0 0 12 16"
                          className={`w-3 h-4 absolute bottom-0 ${
                            isMe ? '-right-1.5 fill-[#1992fe]' : `-left-1.5 -scale-x-100 ${isDarkMode ? 'fill-[#262629]' : 'fill-[#e9e9eb]'}`
                          }`}
                        >
                          <path d="M0 16 C4 16 8 12 8 6 L8 0 L12 16 Z" />
                        </svg>
                      )}

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setReplyingTo({
                            id: msg.id,
                            sender: isMe ? 'You' : msg.senderName || chat.name,
                            text: msg.text
                          });
                        }}
                        className={`absolute top-1.5 ${
                          isMe ? '-left-7' : '-right-7'
                        } opacity-0 group-hover/immsg:opacity-100 transition-opacity p-1 text-[#8e8e93] hover:text-[#007aff] cursor-pointer`}
                        title="Reply"
                      >
                        <Reply className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {showDelivery && (
                  <span className="text-[11px] font-semibold text-[#8e8e93] text-right pr-1.5 mt-0.5">
                    {deliveryLabel}
                  </span>
                )}
              </div>
            );
          })}

          {/* Unknown Sender Spam Prompt (matching reference screenshot) */}
          {chat.isUnknownSender && !chat.isGroup && (
            <div className="pt-4 pb-2 flex flex-col items-center text-center px-4 space-y-2.5">
              <p className="text-[12px] text-[#8e8e93] leading-snug max-w-[280px]">
                If you did not expect this message from an unknown sender, it may be spam.
              </p>
              <button
                type="button"
                onClick={() => {
                  const next = !chat.spamReported;
                  onUpdateChat?.({ spamReported: next });
                  showToast(next ? 'Marked as reported spam' : 'Spam report cleared', '🛡️');
                }}
                className={`px-4 py-1.5 rounded-full text-[13px] font-semibold transition cursor-pointer ${
                  chat.spamReported
                    ? 'bg-red-500/15 text-red-500'
                    : isDarkMode
                      ? 'bg-[#2c2c2e] text-[#3b99fc]'
                      : 'bg-[#f2f2f7] text-[#007aff]'
                }`}
              >
                {chat.spamReported ? 'Spam Reported ✓' : 'Report Spam'}
              </button>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Reply Bar */}
      {replyingTo && (
        <div
          className={`px-3.5 py-1.5 border-t flex items-center justify-between gap-2 z-20 ${
            isDarkMode ? 'bg-[#1c1c1e] border-white/10' : 'bg-[#f4f4f6] border-neutral-200'
          }`}
        >
          <div className="border-l-2 border-[#007aff] pl-2 min-w-0 flex-1">
            <span className="text-[11px] font-bold text-[#007aff] block truncate">
              Replying to {replyingTo.sender}
            </span>
            <span className="text-xs text-[#8e8e93] truncate block">{replyingTo.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setReplyingTo(null)}
            className="text-[#8e8e93] hover:text-[#007aff] p-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 4. Bottom Composer Bar */}
      {isRecordingAudio ? (
        <div className="px-3.5 pt-2 pb-[max(0.85rem,env(safe-area-inset-bottom))] border-t border-red-500/20 bg-red-50 dark:bg-red-950/60 flex items-center gap-3 z-20">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping" />
          <span className="flex-1 text-xs font-bold text-red-600 dark:text-red-300">
            Recording Audio Message 0:{String(audioTimer).padStart(2, '0')}
          </span>
          <button
            type="button"
            onClick={() => setIsRecordingAudio(false)}
            className="text-xs font-semibold text-[#8e8e93] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              const dur = Math.max(2, audioTimer);
              const formattedDur = `${Math.floor(dur / 60)}:${String(dur % 60).padStart(2, '0')}`;
              setIsRecordingAudio(false);
              onSendMessage(
                `Audio message (${dur}s)`,
                activeSenderSide,
                { type: 'audio', url: 'voice-note', duration: formattedDur },
                replyingTo || undefined
              );
              setReplyingTo(null);
            }}
            className="px-3 py-1.5 rounded-full bg-[#1992fe] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <Square className="w-3 h-3 fill-current" />
            <span>Send</span>
          </button>
        </div>
      ) : (
        <div
          className={`w-full max-w-full overflow-hidden px-2.5 sm:px-3.5 pt-2 pb-[max(0.85rem,env(safe-area-inset-bottom))] flex items-center gap-2 z-20 ${
            isDarkMode ? 'bg-black' : 'bg-white'
          }`}
        >
          <button
            type="button"
            onClick={() => setShowPlusMenu((prev) => !prev)}
            className={`w-9 h-9 rounded-full border flex items-center justify-center shrink-0 cursor-pointer active:scale-95 transition ${
              isDarkMode
                ? 'bg-[#1c1c1e] border-white/10 text-white'
                : 'bg-[#f4f4f6] border-black/5 text-black'
            }`}
            title="Apps, Photos, Voice Note & AI"
          >
            <Plus className="w-5 h-5 stroke-[2]" />
          </button>

          <div
            className={`flex-1 min-w-0 overflow-hidden flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-1.5 rounded-full border ${
              isDarkMode
                ? 'bg-[#1c1c1e] border-white/15 text-white'
                : 'bg-white border-neutral-300/90 text-black'
            }`}
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="iMessage"
              className="flex-1 bg-transparent text-[16px] placeholder-[#8e8e93] focus:outline-hidden min-w-0 w-full"
            />

            {inputText.trim() ? (
              <div className="flex items-center gap-1 shrink-0 relative z-10">
                <button
                  type="button"
                  onClick={() => handleSend('other')}
                  className={`max-w-[72px] sm:max-w-[96px] px-2 py-1 rounded-full text-[11px] font-bold cursor-pointer flex items-center gap-1 shrink-0 whitespace-nowrap ${
                    isDarkMode ? 'bg-[#2c2c2e] text-white' : 'bg-[#e9e9eb] text-black'
                  }`}
                  title={`Send as ${chat.name}`}
                >
                  <span className="shrink-0">◀</span>
                  <span className="truncate">{firstName}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSend('me')}
                  className="w-7 h-7 rounded-full bg-[#1992fe] text-white flex items-center justify-center shadow-xs cursor-pointer active:scale-95 transition shrink-0"
                  title="Send iMessage"
                >
                  <ArrowUp className="w-4 h-4 stroke-[2.5]" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsRecordingAudio(true)}
                className="text-[#8e8e93] hover:text-[#1992fe] p-0.5 cursor-pointer shrink-0 relative z-10"
                title="Record voice note"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                  <rect x="3" y="10" width="2" height="4" rx="1" />
                  <rect x="7" y="7" width="2" height="10" rx="1" />
                  <rect x="11" y="4" width="2" height="16" rx="1" />
                  <rect x="15" y="7" width="2" height="10" rx="1" />
                  <rect x="19" y="10" width="2" height="4" rx="1" />
                </svg>
              </button>
            )}
          </div>
        </div>
      )}

      {/* (+) Action Sheet Menu */}
      {showPlusMenu && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs p-4 overflow-y-auto overscroll-contain"
          onClick={() => setShowPlusMenu(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-sm max-h-[80dvh] overflow-y-auto overscroll-contain touch-pan-y no-scrollbar rounded-3xl p-4 space-y-2 border shadow-2xl ${
              isDarkMode ? 'bg-[#1c1c1e] text-white border-white/10' : 'bg-white text-black border-neutral-200'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                setShowPlusMenu(false);
                setShowPhotoModal(true);
              }}
              className="w-full py-2.5 px-3 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-3 text-sm font-semibold cursor-pointer"
            >
              <Upload className="w-4 h-4 text-[#007aff]" />
              <span>Attach Photo</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setShowPlusMenu(false);
                setIsRecordingAudio(true);
              }}
              className="w-full py-2.5 px-3 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-3 text-sm font-semibold cursor-pointer"
            >
              <Mic className="w-4 h-4 text-rose-500" />
              <span>Record Audio Message</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setShowPlusMenu(false);
                setShowDividerModal(true);
              }}
              className="w-full py-2.5 px-3 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-3 text-sm font-semibold cursor-pointer"
            >
              <Calendar className="w-4 h-4 text-[#34c759]" />
              <span>Insert Date Divider</span>
            </button>
            {onOpenHistoryGenerator && (
              <button
                type="button"
                onClick={() => {
                  setShowPlusMenu(false);
                  onOpenHistoryGenerator();
                }}
                className="w-full py-2.5 px-3 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-3 text-sm font-semibold cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-indigo-500" />
                <span>Generate AI Chat History</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Photo Modal */}
      {showPhotoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs overflow-y-auto overscroll-contain">
          <div
            className={`w-full max-w-sm max-h-[88dvh] overflow-y-auto overscroll-contain touch-pan-y no-scrollbar rounded-3xl p-5 space-y-3 border shadow-2xl ${
              isDarkMode ? 'bg-[#1c1c1e] text-white border-white/10' : 'bg-white text-black border-neutral-200'
            }`}
          >
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-white/10 pb-2">
              <h3 className="font-bold text-base">Send Photo</h3>
              <button type="button" onClick={() => setShowPhotoModal(false)} className="cursor-pointer">
                <X className="w-5 h-5 text-[#8e8e93]" />
              </button>
            </div>
            {photoUrl ? (
              <div className="relative rounded-xl overflow-hidden max-h-52">
                <img src={photoUrl} alt="Preview" className="w-full object-cover" />
                <button
                  type="button"
                  onClick={() => setPhotoUrl('')}
                  className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/70 text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="w-full py-6 border-2 border-dashed border-neutral-300 dark:border-white/20 rounded-xl flex flex-col items-center gap-2 text-xs text-[#8e8e93] cursor-pointer"
              >
                <Upload className="w-6 h-6 text-[#007aff]" />
                <span>Choose photo from device</span>
              </button>
            )}
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => handleUploadImage(e, 'photo')}
              className="hidden"
            />
            <input
              type="text"
              value={photoCaption}
              onChange={(e) => setPhotoCaption(e.target.value)}
              placeholder="Optional caption"
              className={`w-full rounded-xl border px-3 py-2 text-sm ${
                isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-neutral-50 border-neutral-200'
              }`}
            />
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPhotoSender('me')}
                className={`py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                  photoSender === 'me' ? 'bg-[#1992fe] text-white' : 'bg-neutral-100 dark:bg-white/5 text-[#8e8e93]'
                }`}
              >
                You ▶
              </button>
              <button
                type="button"
                onClick={() => setPhotoSender('other')}
                className={`py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                  photoSender === 'other' ? 'bg-[#1992fe] text-white' : 'bg-neutral-100 dark:bg-white/5 text-[#8e8e93]'
                }`}
              >
                ◀ {firstName}
              </button>
            </div>
            <button
              type="button"
              disabled={!photoUrl}
              onClick={() => {
                onSendMessage(
                  photoCaption.trim(),
                  photoSender,
                  { type: 'image', url: photoUrl },
                  replyingTo || undefined
                );
                setPhotoUrl('');
                setPhotoCaption('');
                setShowPhotoModal(false);
                setReplyingTo(null);
              }}
              className="w-full py-2.5 rounded-xl bg-[#1992fe] disabled:opacity-50 text-white text-sm font-bold cursor-pointer"
            >
              Send
            </button>
          </div>
        </div>
      )}

      {/* Edit Message Modal */}
      {editingMessage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs overflow-y-auto overscroll-contain">
          <div
            className={`w-full max-w-sm max-h-[88dvh] overflow-y-auto overscroll-contain touch-pan-y no-scrollbar rounded-3xl p-5 space-y-3 border shadow-2xl ${
              isDarkMode ? 'bg-[#1c1c1e] text-white border-white/10' : 'bg-white text-black border-neutral-200'
            }`}
          >
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-white/10 pb-2">
              <h3 className="font-bold text-base flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-[#007aff]" />
                <span>Edit Message</span>
              </h3>
              <button type="button" onClick={() => setEditingMessage(null)} className="cursor-pointer">
                <X className="w-5 h-5 text-[#8e8e93]" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="space-y-3">
              <textarea
                rows={3}
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                placeholder={editAttachment?.type === 'image' ? 'Image caption (optional)' : 'Enter message text...'}
                className={`w-full rounded-xl border px-3 py-2 text-sm ${
                  isDarkMode ? 'bg-[#2c2c2e] border-white/10 text-white' : 'bg-neutral-50 border-neutral-200'
                }`}
              />
              {!editingMessage.dateDivider && (
                <>
                  {/* Convert Message <-> Image */}
                  <div
                    className={`p-3 rounded-2xl border space-y-2 ${
                      isDarkMode ? 'bg-[#242428] border-white/10' : 'bg-neutral-50 border-neutral-200'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold flex items-center gap-1.5">
                        <ImageIcon className="w-3.5 h-3.5 text-[#1992fe]" />
                        <span>Message Photo / Media</span>
                      </span>
                      <span className="text-[10px] font-semibold text-[#8e8e93]">
                        {editAttachment?.type === 'image' ? 'Image Message' : 'Text Message'}
                      </span>
                    </div>
                    <input
                      ref={editPhotoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleEditAttachmentUpload}
                      className="hidden"
                    />
                    {editAttachment?.type === 'image' ? (
                      <div className="space-y-2">
                        <img
                          src={editAttachment.url}
                          alt="Message attachment"
                          className="w-full max-h-36 object-cover rounded-xl border border-black/10 dark:border-white/10"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => editPhotoInputRef.current?.click()}
                            className={`py-1.5 px-2.5 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                              isDarkMode ? 'bg-[#2c2c2e] border-white/10 text-white' : 'bg-white border-neutral-200 text-black'
                            }`}
                          >
                            <Upload className="w-3.5 h-3.5 text-[#1992fe]" />
                            <span>Replace Photo</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditAttachment(undefined);
                              if (isImagePlaceholderText(editText)) setEditText('');
                            }}
                            className="py-1.5 px-2.5 rounded-xl bg-red-500/15 text-red-500 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove Photo (Text Only)</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => editPhotoInputRef.current?.click()}
                        className={`w-full py-2 px-3 rounded-xl border border-dashed text-xs font-bold text-[#1992fe] flex items-center justify-center gap-1.5 hover:border-[#1992fe] transition cursor-pointer ${
                          isDarkMode ? 'bg-[#1c1c1e] border-white/20' : 'bg-white border-neutral-300'
                        }`}
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Convert to Image (Upload Photo)</span>
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={editTime}
                      onChange={(e) => setEditTime(e.target.value)}
                      placeholder="Time"
                      className={`rounded-xl border px-3 py-2 text-xs ${
                        isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-neutral-50 border-neutral-200'
                      }`}
                    />
                    <select
                      value={editSender}
                      onChange={(e) => setEditSender(e.target.value as any)}
                      className={`rounded-xl border px-2 py-2 text-xs ${
                        isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-neutral-50 border-neutral-200'
                      }`}
                    >
                      <option value="me">You (Right)</option>
                      <option value="other">{firstName} (Left)</option>
                    </select>
                  </div>
                  {editSender === 'me' && (
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as any)}
                      className={`w-full rounded-xl border px-3 py-2 text-xs ${
                        isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-neutral-50 border-neutral-200'
                      }`}
                    >
                      <option value="sent">Sent</option>
                      <option value="delivered">Delivered</option>
                      <option value="read">Read</option>
                    </select>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setReplyingTo({
                        id: editingMessage.id,
                        sender: editingMessage.sender === 'me' ? 'You' : editingMessage.senderName || chat.name,
                        text: editingMessage.text
                      });
                      setEditingMessage(null);
                    }}
                    className="w-full py-2 rounded-xl bg-[#007aff]/10 text-[#007aff] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Reply className="w-3.5 h-3.5" />
                    <span>Reply</span>
                  </button>
                </>
              )}
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onDeleteMessage(editingMessage.id);
                    setEditingMessage(null);
                  }}
                  className="px-3 py-2 rounded-xl bg-red-500/15 text-red-500 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-[#1992fe] text-white text-sm font-bold cursor-pointer"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Divider Modal */}
      {showDividerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs overflow-y-auto overscroll-contain">
          <div
            className={`w-full max-w-sm max-h-[88dvh] overflow-y-auto overscroll-contain touch-pan-y no-scrollbar rounded-3xl p-5 space-y-3 border shadow-2xl ${
              isDarkMode ? 'bg-[#1c1c1e] text-white border-white/10' : 'bg-white text-black border-neutral-200'
            }`}
          >
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-white/10 pb-2">
              <h3 className="font-bold text-base">Insert Timestamp Divider</h3>
              <button type="button" onClick={() => setShowDividerModal(false)} className="cursor-pointer">
                <X className="w-5 h-5 text-[#8e8e93]" />
              </button>
            </div>
            <input
              type="text"
              value={dividerText}
              onChange={(e) => setDividerText(e.target.value)}
              placeholder="e.g. Thu, Nov 5 at 4:28 PM"
              className={`w-full rounded-xl border px-3 py-2 text-sm ${
                isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-neutral-50 border-neutral-200'
              }`}
            />
            <div className="flex flex-wrap gap-1.5">
              {['Today', 'Yesterday', 'Thu, Nov 5 at 4:28 PM'].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setDividerText(p)}
                  className="text-xs px-2.5 py-1 rounded-full bg-neutral-100 dark:bg-white/10 cursor-pointer"
                >
                  {p}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                if (dividerText.trim()) onAddDateDivider(dividerText.trim());
                setShowDividerModal(false);
              }}
              className="w-full py-2.5 rounded-xl bg-[#1992fe] text-white text-sm font-bold cursor-pointer"
            >
              Insert
            </button>
          </div>
        </div>
      )}

      {/* Contact / Group Profile & Settings Modal */}
      {showProfileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs">
          <div
            className={`w-full max-w-sm rounded-3xl p-5 space-y-3.5 border shadow-2xl max-h-[90vh] overflow-y-auto no-scrollbar ${
              isDarkMode ? 'bg-[#1c1c1e] text-white border-white/10' : 'bg-white text-black border-neutral-200'
            }`}
          >
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-white/10 pb-2">
              <h3 className="font-bold text-base">iMessage Info &amp; Settings</h3>
              <button
                type="button"
                onClick={() => {
                  setShowProfileModal(false);
                  setProfileModalSide('profile');
                }}
                className="cursor-pointer"
              >
                <X className="w-5 h-5 text-[#8e8e93]" />
              </button>
            </div>

            <ProfileTwoSideSwitcher
              activeSide={profileModalSide}
              onChangeSide={setProfileModalSide}
              accentHex="#1992fe"
            />

            <input
              ref={avatarInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => handleUploadImage(e, 'avatar')}
              className="hidden"
            />
            <input
              ref={wallpaperInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => handleUploadImage(e, 'wallpaper')}
              className="hidden"
            />

            {profileModalSide === 'functions' ? (
              <ChatProfileFunctionsTable
                accentHex="#1992fe"
                onOpenSmartCreator={
                  onOpenSmartCreator
                    ? () => {
                        setShowProfileModal(false);
                        setProfileModalSide('profile');
                        onOpenSmartCreator();
                      }
                    : undefined
                }
                onChangePhoto={() => avatarInputRef.current?.click()}
                onAddDateDivider={() => {
                  setShowProfileModal(false);
                  setProfileModalSide('profile');
                  setShowDividerModal(true);
                }}
                autoCreateDivider={Boolean(chat.autoCreateDivider)}
                onToggleAutoCreateDivider={() =>
                  onUpdateChat?.({ autoCreateDivider: !chat.autoCreateDivider })
                }
                sendingAs={activeSenderSide}
                contactName={firstName}
                onToggleSendingAs={() =>
                  setActiveSenderSide((prev) => (prev === 'me' ? 'other' : 'me'))
                }
                isPinned={Boolean(chat.isPinned)}
                onTogglePin={
                  onUpdateChat
                    ? () => {
                        onUpdateChat({ isPinned: !chat.isPinned });
                        showToast(chat.isPinned ? 'Unpinned chat' : 'Pinned chat to top', '📌');
                      }
                    : undefined
                }
                hasWallpaper={Boolean(chat.wallpaper)}
                onChangeWallpaper={() => wallpaperInputRef.current?.click()}
                onResetWallpaper={
                  chat.wallpaper ? () => onUpdateChat?.({ wallpaper: '' }) : undefined
                }
                onStartAudioCall={
                  onStartCall
                    ? () => {
                        setShowProfileModal(false);
                        onStartCall(false);
                      }
                    : undefined
                }
                onStartVideoCall={
                  onStartCall
                    ? () => {
                        setShowProfileModal(false);
                        onStartCall(true);
                      }
                    : undefined
                }
                onSaveChat={onSaveChat ? () => onSaveChat() : undefined}
                onDeleteChat={
                  onDeleteChat
                    ? () => {
                        setShowProfileModal(false);
                        setProfileModalSide('profile');
                        onDeleteChat();
                      }
                    : undefined
                }
              />
            ) : (
            <form onSubmit={handleSaveProfile} className="space-y-3">
              <div className="flex items-center gap-2 flex-wrap">
                {editAvatar ? (
                  <img src={editAvatar} alt={editName} className="w-12 h-12 rounded-full object-cover shrink-0" />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-[#9aa5c4] flex items-center justify-center text-white font-bold shrink-0">
                    {editName.slice(0, 1).toUpperCase()}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-xl bg-[#007aff]/10 text-[#007aff] text-xs font-bold cursor-pointer"
                >
                  Upload Photo
                </button>
                {editAvatar && (
                  <button
                    type="button"
                    onClick={() => setEditAvatar('')}
                    className="text-xs text-red-500 font-semibold cursor-pointer"
                  >
                    Silhouette
                  </button>
                )}
                {onDeleteChat && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowProfileModal(false);
                      setProfileModalSide('profile');
                      onDeleteChat();
                    }}
                    className="px-2.5 py-1.5 rounded-xl bg-red-500/12 hover:bg-red-500/20 text-red-500 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Chat</span>
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#8e8e93] mb-1">Name / Phone</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className={`w-full rounded-xl border px-3 py-2 text-sm ${
                    isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-neutral-50 border-neutral-200'
                  }`}
                />
              </div>

              <div className="flex items-center justify-between text-xs font-semibold">
                <span>Delivery Label</span>
                <select
                  value={editDeliveryStatus}
                  onChange={(e) => setEditDeliveryStatus(e.target.value as any)}
                  className={`rounded-lg border px-2 py-1 text-xs ${
                    isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-neutral-50 border-neutral-200'
                  }`}
                >
                  <option value="sent">Sent</option>
                  <option value="delivered">Delivered</option>
                  <option value="read">Read</option>
                </select>
              </div>

              {!chat.isGroup && (
                <label className="flex items-center justify-between text-xs font-semibold cursor-pointer">
                  <span>Show &ldquo;Report Spam&rdquo; Unknown Sender Box</span>
                  <input
                    type="checkbox"
                    checked={editIsUnknown}
                    onChange={(e) => setEditIsUnknown(e.target.checked)}
                    className="accent-[#007aff] w-4 h-4"
                  />
                </label>
              )}

              {!chat.isGroup ? (
                <div className="p-3 rounded-2xl bg-neutral-50 dark:bg-white/5 border border-neutral-200 dark:border-white/10 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold flex items-center gap-1.5">
                      <Bot className="w-3.5 h-3.5 text-[#007aff]" />
                      <span>AI Auto-Reply</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={editAutoReplyEnabled}
                      onChange={(e) => setEditAutoReplyEnabled(e.target.checked)}
                      className="accent-[#007aff] w-4 h-4"
                    />
                  </div>
                  {editAutoReplyEnabled && (
                    <div className="space-y-2">
                      <select
                        value={editAutoReplyMode}
                        onChange={(e) => setEditAutoReplyMode(e.target.value as AutoReplyMode)}
                        className={`w-full rounded-lg border px-2 py-1.5 text-xs ${
                          isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-white border-neutral-200'
                        }`}
                      >
                        <option value="friend">Friend (Casual)</option>
                        <option value="cooperation">Co-operation (Helpful)</option>
                        <option value="argument">Argument (Skeptical)</option>
                      </select>
                      <input
                        type="text"
                        value={editCustomReply}
                        onChange={(e) => setEditCustomReply(e.target.value)}
                        placeholder="Optional exact scripted reply"
                        className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${
                          isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-white border-neutral-200'
                        }`}
                      />
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-3 rounded-2xl bg-neutral-50 dark:bg-white/5 border border-neutral-200 dark:border-white/10 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-[#007aff]" />
                      <span>Active Group Discussions</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={editGroupActive}
                      onChange={(e) => setEditGroupActive(e.target.checked)}
                      className="accent-[#007aff] w-4 h-4"
                    />
                  </div>
                  <input
                    type="text"
                    value={editGroupTopic}
                    onChange={(e) => setEditGroupTopic(e.target.value)}
                    placeholder="Group topic"
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${
                      isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-white border-neutral-200'
                    }`}
                  />
                  <label className="flex items-center justify-between text-xs font-semibold cursor-pointer">
                    <span>Voice Notes in Group</span>
                    <input
                      type="checkbox"
                      checked={editVoiceNotes}
                      onChange={(e) => setEditVoiceNotes(e.target.checked)}
                      className="accent-[#007aff] w-4 h-4"
                    />
                  </label>
                  <MemberManager
                    members={editGroupMembers}
                    onChange={setEditGroupMembers}
                    label="Group Members"
                    accent="blue"
                    isDarkMode={isDarkMode}
                    usedAvatars={usedAvatars}
                  />
                  {onEnsureGroupInvite && (
                    <button
                      type="button"
                      onClick={async () => {
                        const code = await onEnsureGroupInvite();
                        if (code) {
                          navigator.clipboard?.writeText(code).catch(() => {});
                          showToast(`Invite code ${code} copied!`, '🔗');
                        }
                      }}
                      className="w-full py-1.5 rounded-xl bg-[#007aff]/10 text-[#007aff] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>
                        {chat.groupInviteCode ? `Invite Code: ${chat.groupInviteCode}` : 'Generate Group Invite Code'}
                      </span>
                    </button>
                  )}
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-[#1992fe] text-white text-sm font-bold cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
            )}
          </div>
        </div>
      )}

      <ImageLightboxModal
        imageUrl={lightboxImage?.url || null}
        caption={lightboxImage?.caption}
        onClose={() => setLightboxImage(null)}
      />
    </div>
  );
};
