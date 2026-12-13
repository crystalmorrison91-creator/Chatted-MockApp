import React, { useState, useRef, useEffect } from 'react';
import {
  TikTokChat,
  TikTokMessage,
  AutoReplyMode,
  User,
  Attachment,
  ReplyReference
} from '../types';
import { VoiceNoteBubble } from './VoiceNoteBubble';
import { AndroidStatusBar } from './AndroidChrome';
import { ImageLightboxModal, isImagePlaceholderText } from './ImageLightboxModal';
import { BACK_PRIORITY, useDeviceBackHandler } from '../utils/deviceBack';
import {
  ChevronLeft,
  ArrowLeft,
  MoreHorizontal,
  Camera,
  Image as ImageIcon,
  Smile,
  Mic,
  Square,
  Send,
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
  AlertCircle,
  Video,
  Pin
} from 'lucide-react';
import { showToast } from '../utils/toast';
import { MemberManager } from './MemberManager';
import { ProfileTwoSideSwitcher, ChatProfileFunctionsTable } from './ChatProfileFunctionsTable';
import {
  SAMPLE_GROUP_TOPICS,
  compressImageFileToDataUrl
} from '../utils/randomUsers';

interface TikTokConversationViewProps {
  chat: TikTokChat;
  usedAvatars?: string[];
  onBack: () => void;
  onSendMessage: (
    text: string,
    sender?: 'me' | 'other',
    attachment?: Attachment,
    replyTo?: ReplyReference,
    extra?: { isBigEmoji?: boolean }
  ) => void;
  onEditMessage: (messageId: string | number, updates: Partial<TikTokMessage>) => void;
  onDeleteMessage: (messageId: string | number) => void;
  onDeleteChat?: () => void;
  onAddDateDivider: (dateText: string) => void;
  onUpdateChat?: (updates: Partial<TikTokChat>) => void;
  onSaveChat?: () => void;
  onOpenHistoryGenerator?: () => void;
  onOpenSmartCreator?: () => void;
  onEnsureGroupInvite?: () => Promise<string | null>;
  onStartGroupCall?: () => void;
  onOpenAppSwitcher?: () => void;
  isDarkMode?: boolean;
  showStatusBar?: boolean;
  isAndroid?: boolean;
  watermarkText?: string;
}

const isPureSmallEmoji = (txt: string): boolean => {
  const cleaned = txt.trim();
  if (!cleaned || cleaned.length > 10) return false;
  return /^(?:\p{Extended_Pictographic}|\uFE0F|\u200D)+$/u.test(cleaned);
};

export const TikTokConversationView: React.FC<TikTokConversationViewProps> = ({
  chat,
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
  onStartGroupCall,
  onOpenAppSwitcher,
  isDarkMode = false,
  showStatusBar = true,
  isAndroid = false,
  watermarkText
}) => {
  const [inputText, setInputText] = useState('');
  const [activeSenderSide, setActiveSenderSide] = useState<'me' | 'other'>('me');
  const [profileModalSide, setProfileModalSide] = useState<'profile' | 'functions'>('profile');
  const [replyingTo, setReplyingTo] = useState<ReplyReference | null>(null);
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const [audioTimer, setAudioTimer] = useState(0);
  const [lightboxImage, setLightboxImage] = useState<{ url: string; caption?: string } | null>(null);

  // Photo modal
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoCaption, setPhotoCaption] = useState('');
  const [photoSender, setPhotoSender] = useState<'me' | 'other'>('me');
  const photoInputRef = useRef<HTMLInputElement>(null);

  // Edit Message modal
  const [editingMessage, setEditingMessage] = useState<TikTokMessage | null>(null);
  const [editText, setEditText] = useState('');
  const [editTime, setEditTime] = useState('');
  const [editSender, setEditSender] = useState<'me' | 'other' | 'system'>('me');
  const [editStatus, setEditStatus] = useState<'sent' | 'seen'>('seen');
  const [editIsBigEmoji, setEditIsBigEmoji] = useState(false);
  const [editIsDeleted, setEditIsDeleted] = useState(false);
  const [editIsViolationFlagged, setEditIsViolationFlagged] = useState(false);
  const [editAttachment, setEditAttachment] = useState<Attachment | undefined>(undefined);
  const editPhotoInputRef = useRef<HTMLInputElement>(null);

  // Divider modal
  const [showDividerModal, setShowDividerModal] = useState(false);
  const [dividerText, setDividerText] = useState('Today 1:53 PM');

  // Settings / Info modal
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [editName, setEditName] = useState(chat.name);
  const [editHandle, setEditHandle] = useState(chat.handle || '');
  const [editAvatar, setEditAvatar] = useState(chat.avatarUrl || '');
  const [editRing, setEditRing] = useState<'none' | 'pink' | 'teal'>(chat.storyRing || 'none');
  const [editDeliveryStatus, setEditDeliveryStatus] = useState<'sent' | 'seen'>(
    chat.defaultDeliveryStatus || 'seen'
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
    setEditHandle(chat.handle || '');
    setEditAvatar(chat.avatarUrl || '');
    setEditRing(chat.storyRing || 'none');
    setEditDeliveryStatus(chat.defaultDeliveryStatus || 'seen');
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

  const firstName = chat.name.split(' ')[0] || 'User';

  const lastOutgoingIdx = (() => {
    for (let i = chat.messages.length - 1; i >= 0; i--) {
      const m = chat.messages[i];
      if (m.sender === 'me' && !m.dateDivider && !m.isDeleted) return i;
    }
    return -1;
  })();

  const handleSend = (overrideSender?: 'me' | 'other') => {
    const trimmed = inputText.trim();
    if (!trimmed) return;
    const sender = overrideSender || activeSenderSide;
    onSendMessage(trimmed, sender, undefined, replyingTo || undefined, {
      isBigEmoji: isPureSmallEmoji(trimmed)
    });
    setInputText('');
    setReplyingTo(null);
  };

  const handleOpenEdit = (msg: TikTokMessage) => {
    setEditingMessage(msg);
    setEditText(msg.dateDivider || msg.text);
    setEditTime(msg.time || '');
    setEditSender(msg.sender);
    setEditStatus(msg.status || chat.defaultDeliveryStatus || 'seen');
    setEditIsBigEmoji(Boolean(msg.isBigEmoji));
    setEditIsDeleted(Boolean(msg.isDeleted));
    setEditIsViolationFlagged(Boolean(msg.isViolationFlagged));
    setEditAttachment(msg.attachment);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMessage) return;
    if (editingMessage.dateDivider) {
      onEditMessage(editingMessage.id, { dateDivider: editText.trim() || 'Today' });
    } else {
      if (!editText.trim() && !editAttachment && !editIsDeleted) {
        showToast('Enter message text or attach a photo', '⚠️');
        return;
      }
      onEditMessage(editingMessage.id, {
        text: editText.trim(),
        time: editTime.trim(),
        sender: editSender,
        status: editSender === 'me' ? editStatus : undefined,
        attachment: editAttachment,
        isBigEmoji: editAttachment ? false : editIsBigEmoji,
        isDeleted: editIsDeleted,
        deletedBy: editIsDeleted ? (editSender === 'me' ? 'me' : 'other') : undefined,
        isViolationFlagged: editIsViolationFlagged,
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
      setEditIsBigEmoji(false);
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
      handle: editHandle.trim() || chat.handle,
      avatarUrl: editAvatar,
      storyRing: editRing,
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
    showToast('TikTok chat settings saved', '✅');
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
        showToast('Chat background updated', '🖼️');
      }
    } catch {
      showToast('Failed to read image', '⚠️');
    }
    e.target.value = '';
  };

  const showFollowBar = !chat.isGroup && !chat.isFollowed && !chat.followPromptDismissed;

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
        isDarkMode ? 'bg-[#000000] text-white' : 'bg-white text-[#161823]'
      }`}
    >
      {/* 1. Status Bar */}
      {showStatusBar && (
        isAndroid ? (
          <AndroidStatusBar
            time="4:10"
            battery={21}
            isDarkMode={isDarkMode}
            bgClassName={isDarkMode ? 'bg-[#000000] text-white' : 'bg-white text-black'}
          />
        ) : (
          <div
            className={`px-6 pt-3 pb-1 flex justify-between items-center text-[15px] font-semibold z-20 ${
              isDarkMode ? 'bg-[#000000] text-white' : 'bg-white text-black'
            }`}
          >
            <span className="font-bold tracking-tight flex items-center gap-1">
              1:53 <span className="text-xs">🌙</span>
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
              <div className="w-6 h-3 rounded-xs border border-red-400 p-0.5 flex items-center ml-0.5">
                <div className="w-2/5 h-full rounded-[1px] bg-[#ff2c55]" />
              </div>
            </div>
          </div>
        )
      )}

      {/* 2. TikTok DM Header */}
      <div
        className={`px-3 ${
          showStatusBar ? 'py-2' : 'pt-[max(0.85rem,env(safe-area-inset-top))] pb-2'
        } flex items-center justify-between border-b z-20 ${
          isDarkMode ? 'bg-[#000000] border-white/10' : 'bg-white border-neutral-100'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="p-1 cursor-pointer active:scale-95 transition"
          >
            {isAndroid ? (
              <ArrowLeft className="w-5.5 h-5.5 stroke-[2.2]" />
            ) : (
              <ChevronLeft className="w-6 h-6 stroke-[2.2]" />
            )}
          </button>

          <div
            onClick={() => setShowProfileModal(true)}
            className="flex items-center gap-2.5 cursor-pointer min-w-0"
            title="Tap to open chat profile & settings"
          >
            {chat.storyRing && chat.storyRing !== 'none' ? (
              <div
                className={`p-[2px] rounded-full shrink-0 bg-gradient-to-tr ${
                  chat.storyRing === 'teal'
                    ? 'from-[#25f4ee] to-[#20d5ec]'
                    : 'from-[#fe2c55] to-[#ff7b54]'
                }`}
              >
                <div className={`p-[1px] rounded-full ${isDarkMode ? 'bg-black' : 'bg-white'}`}>
                  {chat.avatarUrl ? (
                    <img
                      src={chat.avatarUrl}
                      alt={chat.name}
                      className="w-8 h-8 rounded-full object-cover block"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-neutral-300 flex items-center justify-center text-xs font-bold text-neutral-700">
                      {firstName.slice(0, 1)}
                    </div>
                  )}
                </div>
              </div>
            ) : chat.avatarUrl ? (
              <img
                src={chat.avatarUrl}
                alt={chat.name}
                className="w-9 h-9 rounded-full object-cover shrink-0 block"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-neutral-300 dark:bg-white/15 flex items-center justify-center text-sm font-bold shrink-0">
                {firstName.slice(0, 1)}
              </div>
            )}

            <div className="min-w-0">
              <h2 className="font-bold text-[15.5px] truncate leading-tight">{chat.name}</h2>
              {chat.isGroup && (
                <span className="text-[11px] text-[#8e8e93] block leading-tight">
                  {chat.groupMembers?.length || 4} members · {chat.groupTopic || 'Group Chat'}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {chat.isGroup && onStartGroupCall && (
            <button
              type="button"
              onClick={onStartGroupCall}
              className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-[#fe2c55] cursor-pointer"
              title="Start Group Call"
            >
              <Video className="w-4.5 h-4.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowProfileModal(true)}
            className="p-1.5 cursor-pointer hover:opacity-75"
            title="Chat settings, auto-reply, follow bar & AI tools"
          >
            <MoreHorizontal className="w-5.5 h-5.5" />
          </button>
        </div>
      </div>

      {/* 3. Messages Stream */}
      <div className="flex-1 overflow-y-auto px-3.5 py-3 relative" style={bgStyle}>
        {chat.wallpaper && <div className="absolute inset-0 bg-black/20 pointer-events-none" />}

        {watermarkText && (
          <div className="pointer-events-none sticky top-1/2 -translate-y-1/2 z-30 flex items-center justify-center h-0 overflow-visible opacity-20 select-none">
            <span className="-rotate-12 text-xl font-black tracking-widest uppercase text-neutral-700 dark:text-white px-4 py-1 border-2 border-current rounded-xl">
              {watermarkText}
            </span>
          </div>
        )}

        <div className="relative z-10 flex flex-col space-y-2.5">
          {chat.messages.map((msg, idx) => {
            if (msg.dateDivider) {
              return (
                <div key={msg.id} className="flex justify-center my-1.5">
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(msg)}
                    className="text-[11.5px] font-medium text-[#8e8e93] hover:text-[#2362ff] transition cursor-pointer"
                    title="Tap to edit timestamp divider"
                  >
                    {msg.dateDivider}
                  </button>
                </div>
              );
            }

            if (msg.isDeleted) {
              const isDeletedByMe = msg.deletedBy === 'me' || msg.sender === 'me';
              return (
                <div
                  key={msg.id}
                  onClick={() => handleOpenEdit(msg)}
                  className="flex flex-col items-center text-center my-1.5 px-4 space-y-1.5 cursor-pointer"
                  title="Tap to edit or restore deleted notice"
                >
                  <span className="text-[12px] font-medium text-[#8e8e93]">
                    {isDeletedByMe ? 'You deleted a message' : msg.text || `${firstName} deleted a message`}
                  </span>
                  {isDeletedByMe && (
                    <p className="text-[11.5px] text-[#8e8e93] leading-snug max-w-[300px]">
                      Messages can be deleted within 3 minutes after sending. They may have already
                      been seen or forwarded, and they may also be reported.
                    </p>
                  )}
                </div>
              );
            }

            if (msg.sender === 'system') {
              return (
                <div key={msg.id} className="flex justify-center my-1">
                  <span className="text-[11px] text-[#8e8e93] bg-black/5 dark:bg-white/10 px-2.5 py-0.5 rounded-full">
                    {msg.text}
                  </span>
                </div>
              );
            }

            const isMe = msg.sender === 'me';
            const isAudio = msg.attachment?.type === 'audio';
            const bigEmoji = Boolean(msg.isBigEmoji) || isPureSmallEmoji(msg.text);
            const showSeen = isMe && idx === lastOutgoingIdx && (msg.status || chat.defaultDeliveryStatus) === 'seen';

            return (
              <div key={msg.id} className="flex flex-col space-y-1">
                <div
                  className={`flex items-end gap-2 group/ttmsg ${
                    isMe ? 'justify-end' : 'justify-start'
                  }`}
                >
                  {/* Incoming Avatar */}
                  {!isMe && (
                    <img
                      src={msg.senderAvatar || chat.avatarUrl || '/assets/aistudio/image_aa0ca8b0.png'}
                      alt={msg.senderName || chat.name}
                      className="w-7 h-7 rounded-full aspect-square object-cover shrink-0 mb-0.5"
                    />
                  )}

                  {/* Flagged Community Guidelines icon on outgoing flagged message */}
                  {isMe && msg.isViolationFlagged && (
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(msg)}
                      className="text-[#ff3b30] mb-1.5 cursor-pointer"
                      title="Community Guidelines flag (tap to edit)"
                    >
                      <AlertCircle className="w-5 h-5" />
                    </button>
                  )}

                  {isAudio ? (
                    <div
                      onClick={() => handleOpenEdit(msg)}
                      className="max-w-[85%] cursor-pointer relative"
                    >
                      <VoiceNoteBubble
                        id={String(msg.id)}
                        duration={
                          typeof msg.attachment?.duration === 'number'
                            ? `0:${String(msg.attachment.duration).padStart(2, '0')}`
                            : msg.attachment?.duration || '0:19'
                        }
                        spokenText={msg.text}
                        time={msg.time}
                        isMe={isMe}
                        isDarkSurface={isDarkMode}
                        variant="tiktok"
                      />
                    </div>
                  ) : bigEmoji && !msg.attachment?.url ? (
                    <div
                      onClick={() => handleOpenEdit(msg)}
                      className="text-[52px] leading-none py-1 px-1 cursor-pointer select-text transition hover:scale-105"
                      title="Tap to edit emoji"
                    >
                      {msg.text}
                    </div>
                  ) : (
                    <div
                      onClick={() => handleOpenEdit(msg)}
                      className={`relative max-w-[78%] px-3.5 py-2.5 rounded-[18px] cursor-pointer transition active:scale-[0.98] ${
                        isMe
                          ? 'bg-gradient-to-r from-[#2362ff] to-[#5d46f8] text-white'
                          : isDarkMode
                            ? 'bg-[#26262a] text-white'
                            : 'bg-[#f1f1f2] text-[#161823]'
                      }`}
                      title="Tap to edit text, status, side, or violation flag"
                    >
                      {!isMe && chat.isGroup && msg.senderName && (
                        <span className="block text-[11px] font-bold text-[#fe2c55] mb-0.5">
                          {msg.senderName}
                        </span>
                      )}

                      {msg.replyTo && (
                        <div
                          className={`mb-1.5 rounded-xl px-2.5 py-1 text-[11px] border-l-2 ${
                            isMe
                              ? 'bg-white/15 border-white/80 text-white'
                              : 'bg-black/5 dark:bg-white/10 border-[#fe2c55]'
                          }`}
                        >
                          <span className="font-bold block truncate">{msg.replyTo.sender}</span>
                          <span className="line-clamp-1 opacity-80">{msg.replyTo.text}</span>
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
                        <p className="text-[15px] leading-[1.35] whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                          {msg.text}
                        </p>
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
                        className={`absolute top-2 ${
                          isMe ? '-left-7' : '-right-7'
                        } opacity-0 group-hover/ttmsg:opacity-100 transition-opacity p-1 text-[#8e8e93] hover:text-[#fe2c55] cursor-pointer`}
                        title="Reply"
                      >
                        <Reply className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {msg.isViolationFlagged && (
                  <p className="text-[11.5px] text-[#8e8e93] text-center leading-snug px-5 py-1">
                    This message may be in violation of our Community Guidelines, and has not been
                    sent to protect our community. If you believe this was a mistake,{' '}
                    <button
                      type="button"
                      onClick={() => showToast('Review request submitted', '✅')}
                      className="text-[#2362ff] font-medium hover:underline cursor-pointer"
                    >
                      let us know
                    </button>{' '}
                    so we can review this along with recent messages.
                  </p>
                )}

                {showSeen && (
                  <span className="text-[11px] text-[#8e8e93] text-right pr-1">Seen</span>
                )}
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Reply Bar */}
      {replyingTo && (
        <div
          className={`px-3.5 py-1.5 border-t flex items-center justify-between gap-2 z-20 ${
            isDarkMode ? 'bg-[#1c1c1e] border-white/10' : 'bg-[#f8f8f9] border-neutral-200'
          }`}
        >
          <div className="border-l-2 border-[#fe2c55] pl-2 min-w-0 flex-1">
            <span className="text-[11px] font-bold text-[#fe2c55] block truncate">
              Reply to {replyingTo.sender}
            </span>
            <span className="text-xs text-[#8e8e93] truncate block">{replyingTo.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setReplyingTo(null)}
            className="text-[#8e8e93] p-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Optional Follow Bar (matching image_9036361e.png) */}
      {showFollowBar && (
        <div
          className={`px-4 py-3 border-t space-y-2.5 z-20 ${
            isDarkMode ? 'bg-[#121214] border-white/10' : 'bg-[#f8f8f9] border-neutral-200/80'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              {chat.avatarUrl && (
                <img
                  src={chat.avatarUrl}
                  alt={chat.name}
                  className="w-8 h-8 rounded-full object-cover"
                />
              )}
              <span className="font-bold text-[14px]">Follow {chat.name}?</span>
            </div>
            <button
              type="button"
              onClick={() => onUpdateChat?.({ followPromptDismissed: true })}
              className="text-[#8e8e93] hover:text-current cursor-pointer"
            >
              <X className="w-4.5 h-4.5" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onUpdateChat?.({ followPromptDismissed: true })}
              className={`py-2 rounded-lg text-[13.5px] font-bold cursor-pointer ${
                isDarkMode ? 'bg-[#2c2c2e] text-white' : 'bg-white text-black border border-neutral-200'
              }`}
            >
              Not now
            </button>
            <button
              type="button"
              onClick={() => {
                onUpdateChat?.({ isFollowed: true, followPromptDismissed: true });
                showToast(`Now following ${chat.name}`, '❤️');
              }}
              className="py-2 rounded-lg bg-[#fe2c55] text-white text-[13.5px] font-bold cursor-pointer"
            >
              Follow
            </button>
          </div>
        </div>
      )}

      {/* Quick Action Chips Row (matching image_d1c47310.png & image_4a037e08.png) */}
      <div className="px-3 py-1.5 flex items-center gap-2 overflow-x-auto no-scrollbar z-20">
        {['❤️', '😂', '👍'].map((emoji) => (
          <button
            key={emoji}
            type="button"
            onClick={() =>
              onSendMessage(emoji, activeSenderSide, undefined, undefined, { isBigEmoji: true })
            }
            className={`px-3 py-1 rounded-full text-sm shrink-0 cursor-pointer active:scale-95 transition ${
              isDarkMode ? 'bg-[#1c1c1e]' : 'bg-[#f1f1f2]'
            }`}
          >
            {emoji}
          </button>
        ))}
        {[
          { label: 'Effects', icon: '✨', action: () => setInputText((p) => p + ' ✨') },
          { label: 'Cards', icon: '🎀', action: () => onSendMessage('Sent you a gift card! 🎁', activeSenderSide) },
          { label: 'Share post', icon: '▶️', action: () => setShowPhotoModal(true) },
          { label: 'Saved replies', icon: '⚡', action: () => onOpenHistoryGenerator?.() }
        ].map((chip) => (
          <button
            key={chip.label}
            type="button"
            onClick={chip.action}
            className={`px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1 shrink-0 cursor-pointer ${
              isDarkMode ? 'bg-[#1c1c1e] text-white' : 'bg-[#f1f1f2] text-[#161823]'
            }`}
          >
            <span>{chip.icon}</span>
            <span>{chip.label}</span>
          </button>
        ))}
      </div>

      {/* 4. Bottom Composer Bar */}
      {isRecordingAudio ? (
        <div className="px-3.5 pt-2 pb-[max(0.85rem,env(safe-area-inset-bottom))] border-t border-[#fe2c55]/20 bg-rose-50 dark:bg-rose-950/60 flex items-center gap-3 z-20">
          <span className="w-2.5 h-2.5 rounded-full bg-[#fe2c55] animate-ping" />
          <span className="flex-1 text-xs font-bold text-[#fe2c55]">
            Recording Voice Message 0:{String(audioTimer).padStart(2, '0')}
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
                `Voice message (${dur}s)`,
                activeSenderSide,
                { type: 'audio', url: 'voice-note', duration: formattedDur },
                replyingTo || undefined
              );
              setReplyingTo(null);
            }}
            className="px-3 py-1.5 rounded-full bg-[#2362ff] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <Square className="w-3 h-3 fill-current" />
            <span>Send</span>
          </button>
        </div>
      ) : (
        <div
          className={`w-full max-w-full overflow-hidden px-2.5 sm:px-3 pt-1.5 pb-[max(0.85rem,env(safe-area-inset-bottom))] flex items-center gap-1.5 sm:gap-2 z-20 ${
            isDarkMode ? 'bg-black' : 'bg-white'
          }`}
        >
          <button
            type="button"
            onClick={() => setShowPhotoModal(true)}
            className="p-1.5 cursor-pointer hover:opacity-75 shrink-0"
            title="Send photo or video"
          >
            <Camera className="w-6 h-6 stroke-[1.9]" />
          </button>

          <div
            className={`flex-1 min-w-0 overflow-hidden flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-2 rounded-full ${
              isDarkMode ? 'bg-[#1c1c1e] text-white' : 'bg-[#f1f1f2] text-black'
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
              placeholder="Message..."
              className="flex-1 bg-transparent text-[15px] placeholder-[#8e8e93] focus:outline-hidden min-w-0 w-full"
            />
            <button
              type="button"
              onClick={() => setShowPhotoModal(true)}
              className={`${inputText.trim() ? 'hidden sm:inline-flex' : 'inline-flex'} text-current opacity-75 hover:opacity-100 cursor-pointer shrink-0`}
              title="Attach photo"
            >
              <ImageIcon className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setInputText((p) => p + ' 😊')}
              className={`${inputText.trim() ? 'hidden sm:inline-flex' : 'inline-flex'} text-current opacity-75 hover:opacity-100 cursor-pointer shrink-0`}
              title="Emoji"
            >
              <Smile className="w-5 h-5" />
            </button>
            {inputText.trim() ? (
              <div className="flex items-center gap-1 shrink-0 relative z-10">
                <button
                  type="button"
                  onClick={() => handleSend('other')}
                  className={`max-w-[72px] sm:max-w-[96px] px-2 py-0.5 rounded-full text-[11px] font-bold cursor-pointer flex items-center gap-1 shrink-0 whitespace-nowrap ${
                    isDarkMode ? 'bg-[#2c2c2e] text-white' : 'bg-white text-black'
                  }`}
                  title={`Send as ${chat.name}`}
                >
                  <span className="shrink-0">◀</span>
                  <span className="truncate">{firstName}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSend('me')}
                  className="p-1.5 rounded-full bg-[#2362ff] text-white cursor-pointer active:scale-95 transition shrink-0"
                  title="Send"
                >
                  <Send className="w-3.5 h-3.5 fill-white" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsRecordingAudio(true)}
                className="text-current opacity-80 hover:opacity-100 cursor-pointer shrink-0 relative z-10"
                title="Record voice message"
              >
                <Mic className="w-5 h-5" />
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
                <Upload className="w-6 h-6 text-[#fe2c55]" />
                <span>Upload photo from device</span>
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
                  photoSender === 'me' ? 'bg-[#2362ff] text-white' : 'bg-neutral-100 dark:bg-white/5 text-[#8e8e93]'
                }`}
              >
                You ▶
              </button>
              <button
                type="button"
                onClick={() => setPhotoSender('other')}
                className={`py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                  photoSender === 'other' ? 'bg-[#fe2c55] text-white' : 'bg-neutral-100 dark:bg-white/5 text-[#8e8e93]'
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
              className="w-full py-2.5 rounded-xl bg-[#2362ff] disabled:opacity-50 text-white text-sm font-bold cursor-pointer"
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
                <Edit2 className="w-4 h-4 text-[#fe2c55]" />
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
                        <ImageIcon className="w-3.5 h-3.5 text-[#fe2c55]" />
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
                            <Upload className="w-3.5 h-3.5 text-[#fe2c55]" />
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
                        className={`w-full py-2 px-3 rounded-xl border border-dashed text-xs font-bold text-[#fe2c55] flex items-center justify-center gap-1.5 hover:border-[#fe2c55] transition cursor-pointer ${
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
                      <option value="seen">Seen</option>
                    </select>
                  )}
                  <div className="space-y-1.5 text-xs">
                    <label className="flex items-center justify-between cursor-pointer">
                      <span>Large Standalone Emoji</span>
                      <input
                        type="checkbox"
                        checked={editIsBigEmoji}
                        onChange={(e) => setEditIsBigEmoji(e.target.checked)}
                        className="accent-[#fe2c55]"
                      />
                    </label>
                    <label className="flex items-center justify-between cursor-pointer">
                      <span>Flag Community Guidelines Warning (!)</span>
                      <input
                        type="checkbox"
                        checked={editIsViolationFlagged}
                        onChange={(e) => setEditIsViolationFlagged(e.target.checked)}
                        className="accent-[#ff3b30]"
                      />
                    </label>
                    <label className="flex items-center justify-between cursor-pointer">
                      <span>Show as Deleted Notice</span>
                      <input
                        type="checkbox"
                        checked={editIsDeleted}
                        onChange={(e) => setEditIsDeleted(e.target.checked)}
                        className="accent-[#fe2c55]"
                      />
                    </label>
                  </div>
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
                    className="w-full py-2 rounded-xl bg-[#fe2c55]/10 text-[#fe2c55] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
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
                  className="flex-1 py-2 rounded-xl bg-[#2362ff] text-white text-sm font-bold cursor-pointer"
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
              placeholder="e.g. May 31, 10:17 PM"
              className={`w-full rounded-xl border px-3 py-2 text-sm ${
                isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-neutral-50 border-neutral-200'
              }`}
            />
            <div className="flex flex-wrap gap-1.5">
              {['Today 1:53 PM', 'May 31, 10:17 PM', 'Yesterday'].map((p) => (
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
              className="w-full py-2.5 rounded-xl bg-[#2362ff] text-white text-sm font-bold cursor-pointer"
            >
              Insert
            </button>
          </div>
        </div>
      )}

      {/* TikTok Chat Info & Settings Modal */}
      {showProfileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs">
          <div
            className={`w-full max-w-sm rounded-3xl p-5 space-y-3.5 border shadow-2xl max-h-[90vh] overflow-y-auto no-scrollbar ${
              isDarkMode ? 'bg-[#1c1c1e] text-white border-white/10' : 'bg-white text-black border-neutral-200'
            }`}
          >
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-white/10 pb-2">
              <h3 className="font-bold text-base">TikTok Chat Settings</h3>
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
              accentHex="#fe2c55"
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
                accentHex="#fe2c55"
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
                  <div className="w-12 h-12 rounded-full bg-neutral-300 flex items-center justify-center font-bold shrink-0">
                    {editName.slice(0, 1).toUpperCase()}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-xl bg-[#fe2c55]/15 text-[#fe2c55] text-xs font-bold cursor-pointer"
                >
                  Change Photo
                </button>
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

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Display name"
                  className={`rounded-xl border px-3 py-2 text-xs ${
                    isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-neutral-50 border-neutral-200'
                  }`}
                />
                <input
                  type="text"
                  value={editHandle}
                  onChange={(e) => setEditHandle(e.target.value)}
                  placeholder="@handle"
                  className={`rounded-xl border px-3 py-2 text-xs ${
                    isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-neutral-50 border-neutral-200'
                  }`}
                />
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <select
                  value={editRing}
                  onChange={(e) => setEditRing(e.target.value as any)}
                  className={`rounded-xl border px-2 py-1.5 ${
                    isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-neutral-50 border-neutral-200'
                  }`}
                >
                  <option value="none">Story Ring: None</option>
                  <option value="teal">Story Ring: Teal</option>
                  <option value="pink">Story Ring: Pink</option>
                </select>
                <select
                  value={editDeliveryStatus}
                  onChange={(e) => setEditDeliveryStatus(e.target.value as any)}
                  className={`rounded-xl border px-2 py-1.5 ${
                    isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-neutral-50 border-neutral-200'
                  }`}
                >
                  <option value="seen">Status: Seen</option>
                  <option value="sent">Status: Sent</option>
                </select>
              </div>

              {!chat.isGroup && (
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>Show &ldquo;Follow {firstName}?&rdquo; Card</span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateChat?.({
                        isFollowed: false,
                        followPromptDismissed: showFollowBar
                      })
                    }
                    className="px-2.5 py-1 rounded-full bg-neutral-100 dark:bg-white/10 text-xs font-bold cursor-pointer"
                  >
                    {showFollowBar ? 'Visible' : 'Show Prompt'}
                  </button>
                </div>
              )}

              {!chat.isGroup ? (
                <div className="p-3 rounded-2xl bg-neutral-50 dark:bg-white/5 border border-neutral-200 dark:border-white/10 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold flex items-center gap-1.5">
                      <Bot className="w-3.5 h-3.5 text-[#fe2c55]" />
                      <span>AI Auto-Reply</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={editAutoReplyEnabled}
                      onChange={(e) => setEditAutoReplyEnabled(e.target.checked)}
                      className="accent-[#fe2c55] w-4 h-4"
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
                      <Users className="w-3.5 h-3.5 text-[#fe2c55]" />
                      <span>Active Group Discussions</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={editGroupActive}
                      onChange={(e) => setEditGroupActive(e.target.checked)}
                      className="accent-[#fe2c55] w-4 h-4"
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
                      className="accent-[#fe2c55] w-4 h-4"
                    />
                  </label>
                  <MemberManager
                    members={editGroupMembers}
                    onChange={setEditGroupMembers}
                    label="Group Members"
                    accent="rose"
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
                      className="w-full py-1.5 rounded-xl bg-[#fe2c55]/10 text-[#fe2c55] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>
                        {chat.groupInviteCode ? `Invite Code: ${chat.groupInviteCode}` : 'Generate Group Invite Code'}
                      </span>
                    </button>
                  )}
                </div>
              )}

              {onOpenHistoryGenerator && (
                <button
                  type="button"
                  onClick={() => {
                    setShowProfileModal(false);
                    onOpenHistoryGenerator();
                  }}
                  className="w-full py-2 rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>AI History</span>
                </button>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-[#fe2c55] text-white text-sm font-bold cursor-pointer"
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
