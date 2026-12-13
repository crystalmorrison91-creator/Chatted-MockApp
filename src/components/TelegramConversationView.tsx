import React, { useState, useRef, useEffect } from 'react';
import { Attachment, TelegramChat, TelegramMessage, AutoReplyMode, ReplyReference, User } from '../types';
import { showToast } from '../utils/toast';
import { getSamplePreview } from '../utils/autoReply';
import { VoiceNoteBubble } from './VoiceNoteBubble';
import { MemberManager } from './MemberManager';
import { ImageLightboxModal, isImagePlaceholderText } from './ImageLightboxModal';
import { ProfileTwoSideSwitcher, ChatProfileFunctionsTable } from './ChatProfileFunctionsTable';
import { AndroidStatusBar } from './AndroidChrome';
import { BACK_PRIORITY, useDeviceBackHandler } from '../utils/deviceBack';
import {
  SAMPLE_GROUP_TOPICS,
  generateRandomGroupMembers,
  compressImageFileToDataUrl
} from '../utils/randomUsers';
import {
  Paperclip,
  Mic,
  Send,
  Smile,
  ChevronLeft,
  ArrowLeft,
  MoreVertical,
  Calendar,
  ArrowLeftRight,
  Trash2,
  Edit2,
  X,
  Upload,
  Check,
  CheckCheck,
  Sparkles,
  Palette,
  ShieldAlert,
  Ban,
  Sun,
  Moon,
  Camera,
  Volume2,
  Users,
  Square,
  Reply,
  Radio,
  Video,
  Eye,
  BookmarkCheck,
  Pin,
  Image as ImageIcon
} from 'lucide-react';

interface TelegramConversationViewProps {
  chat: TelegramChat;
  onBack: () => void;
  onSendMessage: (
    text: string,
    sender?: 'me' | 'other',
    attachment?: any,
    replyTo?: ReplyReference
  ) => void;
  onEditMessage?: (messageId: string | number, updated: Partial<TelegramMessage>) => void;
  onDeleteMessage?: (messageId: string | number) => void;
  onAddDateDivider?: (text: string) => void;
  onUpdateChat?: (updated: Partial<TelegramChat>) => void;
  onStartGroupCall?: () => void;
  onStartLiveStream?: () => void;
  onOpenHistoryGenerator?: () => void;
  onOpenSmartCreator?: () => void;
  onSaveChat?: () => void;
  onDeleteChat?: () => void;
  watermarkText?: string;
  showStatusBar?: boolean;
  isLiteMode?: boolean;
  isAndroid?: boolean;
  onToggleLiteMode?: () => void;
}

export const TelegramConversationView: React.FC<TelegramConversationViewProps> = ({
  chat,
  onBack,
  onSendMessage,
  onEditMessage,
  onDeleteMessage,
  onAddDateDivider,
  onUpdateChat,
  onStartGroupCall,
  onStartLiveStream,
  onOpenHistoryGenerator,
  onOpenSmartCreator,
  onSaveChat,
  onDeleteChat,
  watermarkText,
  showStatusBar = true,
  isLiteMode = false,
  isAndroid = false,
  onToggleLiteMode
}) => {
  const [inputText, setInputText] = useState('');
  const [replyingTo, setReplyingTo] = useState<ReplyReference | null>(null);
  const [activeSenderSide, setActiveSenderSide] = useState<'me' | 'other'>('me');
  const [lightboxImage, setLightboxImage] = useState<{ url: string; caption?: string } | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [profileModalSide, setProfileModalSide] = useState<'profile' | 'functions'>('profile');

  // Message editing state
  const [editingMessage, setEditingMessage] = useState<TelegramMessage | null>(null);
  const [editText, setEditText] = useState('');
  const [editTime, setEditTime] = useState('');
  const [editSender, setEditSender] = useState<'me' | 'other' | 'system'>('me');
  const [editStatus, setEditStatus] = useState<'sent' | 'read'>('read');
  const [editAttachment, setEditAttachment] = useState<Attachment | undefined>(undefined);
  const editPhotoInputRef = useRef<HTMLInputElement>(null);

  // Modals
  const [showDividerModal, setShowDividerModal] = useState(false);
  const [dividerInputText, setDividerInputText] = useState('');
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoCaption, setPhotoCaption] = useState('');
  const [photoSender, setPhotoSender] = useState<'me' | 'other'>('me');

  // Contact profile edit modal
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [editContactName, setEditContactName] = useState(chat.name);
  const [editContactSubtitle, setEditContactSubtitle] = useState(chat.subtitle || 'last seen 06/01/26');
  const [editContactIsOnline, setEditContactIsOnline] = useState<boolean>(chat.isOnline ?? false);
  const [editDefaultDelivery, setEditDefaultDelivery] = useState<'sent' | 'read'>(chat.defaultDeliveryStatus || 'read');
  const [editContactEmoji, setEditContactEmoji] = useState(chat.avatarEmoji || '🙈');
  const [editContactAvatarUrl, setEditContactAvatarUrl] = useState(chat.avatarUrl || '');
  const [autoReplyEnabled, setAutoReplyEnabled] = useState(Boolean(chat.autoReply?.enabled));
  const [autoReplyMode, setAutoReplyMode] = useState<AutoReplyMode>(chat.autoReply?.mode || 'friend');
  const [autoReplyDelay, setAutoReplyDelay] = useState<number>(chat.autoReply?.delayMs ?? 1500);
  const [autoReplyCustom, setAutoReplyCustom] = useState<string>(chat.autoReply?.customReply ?? '');

  // Active Group Chat & Channel Settings (only shown for created groups / channels — paused until enabled)
  const [editGroupActive, setEditGroupActive] = useState<boolean>(Boolean(chat.groupActive));
  const [editGroupTopic, setEditGroupTopic] = useState<string>(chat.groupTopic || SAMPLE_GROUP_TOPICS[0]);
  const [editVoiceNotesEnabled, setEditVoiceNotesEnabled] = useState<boolean>(chat.voiceNotesEnabled ?? false);
  const [editGroupMembers, setEditGroupMembers] = useState<User[]>(
    chat.groupMembers && chat.groupMembers.length > 0
      ? chat.groupMembers
      : chat.isChannel
        ? []
        : generateRandomGroupMembers(4)
  );
  const [editChannelDescription, setEditChannelDescription] = useState<string>(chat.channelDescription || '');
  const [editSubscribersCount, setEditSubscribersCount] = useState<number>(chat.subscribersCount ?? 1240);

  // Voice Note Recording State
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const [audioTimer, setAudioTimer] = useState(0);

  // Wallpaper & device background image state (managed inside Profile Settings)
  const [deviceWallpaperUrl, setDeviceWallpaperUrl] = useState<string>(chat.wallpaper || '');
  const [chatWallpaper, setChatWallpaper] = useState<'doodle' | 'matrix' | 'stars' | 'clean'>('doodle');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const profileAvatarInputRef = useRef<HTMLInputElement>(null);
  const profileWallpaperFileInputRef = useRef<HTMLInputElement>(null);

  const firstName = chat.name.split(' ')[0] || chat.name;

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
    let interval: ReturnType<typeof setInterval> | undefined;
    if (isRecordingAudio) {
      interval = setInterval(() => {
        setAudioTimer((prev) => prev + 1);
      }, 1000);
    } else {
      setAudioTimer(0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isRecordingAudio]);

  useEffect(() => {
    setDeviceWallpaperUrl(chat.wallpaper || '');
    setEditContactName(chat.name);
    setEditContactSubtitle(chat.subtitle || 'last seen 06/01/26');
    setEditContactIsOnline(chat.isOnline ?? false);
    setEditDefaultDelivery(chat.defaultDeliveryStatus || 'read');
    setEditContactEmoji(chat.avatarEmoji || '🙈');
    setEditContactAvatarUrl(chat.avatarUrl || '');
    setAutoReplyEnabled(Boolean(chat.autoReply?.enabled));
    setAutoReplyMode(chat.autoReply?.mode || 'friend');
    setAutoReplyDelay(chat.autoReply?.delayMs ?? 1500);
    setAutoReplyCustom(chat.autoReply?.customReply ?? '');
    setEditGroupActive(Boolean(chat.groupActive));
    setEditGroupTopic(chat.groupTopic || SAMPLE_GROUP_TOPICS[0]);
    setEditVoiceNotesEnabled(chat.voiceNotesEnabled ?? false);
    setEditGroupMembers(
      chat.groupMembers && chat.groupMembers.length > 0
        ? chat.groupMembers
        : chat.isChannel
          ? []
          : generateRandomGroupMembers(4)
    );
    setEditChannelDescription(chat.channelDescription || '');
    setEditSubscribersCount(chat.subscribersCount ?? 1240);
  }, [chat]);

  const handleDeviceWallpaperUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (uploadEvent) => {
        if (uploadEvent.target?.result) {
          const res = uploadEvent.target.result as string;
          setDeviceWallpaperUrl(res);
          onUpdateChat?.({ wallpaper: res });
          showToast('Chat background image updated from device!', '🖼️');
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleProfileAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const compressed = await compressImageFileToDataUrl(file, 360, 0.84);
        setEditContactAvatarUrl(compressed);
        showToast('Profile photo loaded from device!', '📸');
      } catch {
        showToast('Could not read profile photo', '⚠️');
      }
    }
  };

  const handleRemoveWallpaper = () => {
    setDeviceWallpaperUrl('');
    onUpdateChat?.({ wallpaper: '' });
    showToast('Chat background reset to default', '🎨');
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chat.messages]);

  const getReplyTarget = (msg: TelegramMessage): ReplyReference => ({
    id: msg.id,
    sender: msg.sender === 'me' ? 'You' : msg.senderName || chat.name,
    text: msg.text || (msg.attachment?.type === 'image' ? 'Photo' : 'Voice note')
  });

  const handleSend = (side: 'me' | 'other' = activeSenderSide) => {
    if (!inputText.trim()) return;
    onSendMessage(inputText.trim(), side, undefined, replyingTo || undefined);
    setInputText('');
    setReplyingTo(null);
  };

  const handleOpenEdit = (msg: TelegramMessage) => {
    if (msg.dateDivider) {
      setDividerInputText(msg.dateDivider);
      setShowDividerModal(true);
      return;
    }
    setEditingMessage(msg);
    setEditText(msg.text);
    setEditTime(msg.time);
    setEditSender(msg.sender);
    setEditStatus(msg.status || chat.defaultDeliveryStatus || 'read');
    setEditAttachment(msg.attachment);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMessage || !onEditMessage) return;
    if (!editText.trim() && !editAttachment) {
      showToast('Enter message text or attach a photo', '⚠️');
      return;
    }

    onEditMessage(editingMessage.id, {
      text: editText.trim(),
      time: editTime,
      sender: editSender,
      status: editStatus,
      attachment: editAttachment
    });
    showToast('Message updated', '✏️');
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

  const handleDelete = () => {
    if (!editingMessage || !onDeleteMessage) return;
    onDeleteMessage(editingMessage.id);
    showToast('Message deleted', '🗑️');
    setEditingMessage(null);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateChat?.({
      name: editContactName.trim() || chat.name,
      subtitle: chat.isChannel
        ? `${editSubscribersCount.toLocaleString()} subscribers`
        : chat.isGroup
          ? `${editGroupMembers.length} members · ${editGroupActive ? 'Active group' : 'Group'}`
          : editContactIsOnline
            ? 'online'
            : editContactSubtitle,
      isOnline: editContactIsOnline,
      defaultDeliveryStatus: editDefaultDelivery,
      avatarEmoji: editContactEmoji,
      avatarUrl: editContactAvatarUrl.trim() || undefined,
      wallpaper: deviceWallpaperUrl,
      isGroup: chat.isGroup,
      groupActive: chat.isGroup ? editGroupActive : false,
      groupTopic: editGroupTopic.trim() || SAMPLE_GROUP_TOPICS[0],
      voiceNotesEnabled: editVoiceNotesEnabled,
      groupMembers: chat.isGroup || chat.isChannel ? editGroupMembers : chat.groupMembers,
      channelDescription: chat.isChannel ? editChannelDescription.trim() : chat.channelDescription,
      subscribersCount: chat.isChannel
        ? Math.max(editSubscribersCount, editGroupMembers.length)
        : chat.subscribersCount,
      autoReply: {
        enabled: autoReplyEnabled,
        mode: autoReplyMode,
        delayMs: autoReplyDelay,
        customReply: autoReplyCustom.trim() || undefined
      }
    });
    showToast('Profile settings saved', '✅');
    setShowProfileModal(false);
  };

  const handleAddDividerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dividerInputText.trim()) return;
    onAddDateDivider?.(dividerInputText.trim());
    setShowDividerModal(false);
    setDividerInputText('');
    showToast('Date divider added', '📅');
  };

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (uploadEvent) => {
        if (uploadEvent.target?.result) {
          setPhotoUrl(uploadEvent.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleConfirmSendPhoto = () => {
    if (!photoUrl) return;
    onSendMessage(
      photoCaption.trim() || 'Photo',
      photoSender,
      { type: 'image', url: photoUrl },
      replyingTo || undefined
    );
    setPhotoUrl('');
    setPhotoCaption('');
    setReplyingTo(null);
    setShowPhotoModal(false);
    showToast('Photo sent', '🖼️');
  };

  // Dynamic background styling based on Light Mode vs Dark Mode and preset
  const getWallpaperBackground = (): React.CSSProperties | undefined => {
    if (deviceWallpaperUrl) {
      return {
        backgroundImage: `url(${deviceWallpaperUrl})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat'
      };
    }
    if (isLiteMode) {
      if (chatWallpaper === 'matrix') {
        return { background: 'linear-gradient(155deg, #dbeafe 0%, #ede9fe 55%, #e0f2fe 100%)' };
      }
      if (chatWallpaper === 'stars') {
        return { background: 'linear-gradient(160deg, #e0f2fe 0%, #f0f9ff 50%, #e0e7ff 100%)' };
      }
      if (chatWallpaper === 'clean') {
        return { backgroundColor: '#f2f3f5' };
      }
      // Authentic Telegram iOS Light Mode doodle wallpaper attached by user
      return {
        backgroundColor: '#b7dcb8',
        backgroundImage: 'url(/assets/aistudio/image_aa0ca8b0.png)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat'
      };
    } else {
      if (chatWallpaper === 'matrix') return { backgroundColor: '#090d16' };
      if (chatWallpaper === 'stars') return { backgroundColor: '#07090e' };
      if (chatWallpaper === 'clean') return { backgroundColor: '#000000' };
      return { backgroundColor: '#0b0b10' };
    }
  };

  return (
    <div
      className={`flex-1 flex flex-col h-full select-none overflow-hidden relative font-sans transition-colors ${
        isLiteMode ? 'bg-white text-neutral-900' : 'bg-[#0e0e12] text-white'
      }`}
    >
      {/* 1. Status Bar (Conditionally hidden when Phone Screen Fit is active) */}
      {showStatusBar && (
        isAndroid ? (
          <AndroidStatusBar
            time="4:12"
            battery={24}
            isDarkMode={!isLiteMode}
            bgClassName={isLiteMode ? 'bg-white text-[#111b21]' : 'bg-[#17212b] text-white'}
          />
        ) : (
          <div
            className={`px-6 pt-3 pb-1 flex justify-between items-center text-sm font-semibold select-none z-20 ${
              isLiteMode ? 'bg-[#f7f7f7] text-neutral-900' : 'bg-[#0e0e12] text-white'
            }`}
          >
            <span className="flex items-center gap-1 font-bold text-base">
              11:01 <span className="text-xs">{isLiteMode ? '🌙' : '🌙'}</span>
            </span>
            <div className="flex items-center gap-1.5">
              <div className="flex items-end gap-0.5 h-3">
                <span className={`w-1 h-1.5 rounded-xs ${isLiteMode ? 'bg-neutral-900' : 'bg-white'}`} />
                <span className={`w-1 h-2.5 rounded-xs ${isLiteMode ? 'bg-neutral-900' : 'bg-white'}`} />
                <span className={`w-1 h-3 rounded-xs ${isLiteMode ? 'bg-neutral-900' : 'bg-white'}`} />
                <span className={`w-1 h-3 rounded-xs ${isLiteMode ? 'bg-neutral-900/30' : 'bg-white/40'}`} />
              </div>
              <svg className="w-4 h-4 fill-current ml-1" viewBox="0 0 24 24">
                <path d="M12 4C7.31 4 3.07 5.9 0 8.98L12 21 24 8.98A16.88 16.88 0 0 0 12 4z" />
              </svg>
              <div
                className={`w-6 h-3 border rounded-xs p-0.5 flex items-center ml-1 ${
                  isLiteMode ? 'border-neutral-400' : 'border-white/60'
                }`}
              >
                <div className={`w-4/5 h-full rounded-[2px] ${isLiteMode ? 'bg-[#34c759]' : 'bg-white'}`} />
              </div>
            </div>
          </div>
        )
      )}

      {/* 2. Top Header Navigation Bar */}
      {isAndroid ? (
        <div
          className={`px-2.5 ${
            showStatusBar ? 'py-2' : 'pt-[max(0.85rem,env(safe-area-inset-top))] pb-2'
          } flex items-center justify-between border-b z-20 ${
            isLiteMode
              ? 'border-black/10 bg-white text-[#111b21]'
              : 'border-white/10 bg-[#17212b] text-white'
          }`}
        >
          <div className="flex items-center gap-1.5 min-w-0 flex-1 mr-1">
            <button
              type="button"
              onClick={onBack}
              className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 transition shrink-0 cursor-pointer"
              title="Back to Chats"
            >
              <ArrowLeft className="w-5.5 h-5.5 stroke-[2.1]" />
            </button>

            <div
              onClick={() => setShowProfileModal(true)}
              className="flex items-center gap-2.5 min-w-0 cursor-pointer hover:opacity-85 transition flex-1 py-0.5"
              title="Tap to edit profile picture, name, wallpaper & settings"
            >
              <div className="w-9 h-9 rounded-full overflow-hidden bg-[#59c2c8] flex items-center justify-center text-lg shadow-xs shrink-0">
                {chat.avatarUrl ? (
                  <img
                    src={chat.avatarUrl}
                    alt={chat.name}
                    className="w-full h-full object-cover rounded-full block"
                  />
                ) : (
                  <span>{chat.avatarEmoji || '🙈'}</span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="font-semibold text-[16px] leading-tight truncate flex items-center gap-1.5">
                  <span className="truncate">{chat.name}</span>
                  {chat.isChannel && (
                    <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-purple-500/15 text-purple-500 shrink-0 uppercase">
                      Channel
                    </span>
                  )}
                </h2>
                <p className="text-[12px] text-[#8e8e93] leading-tight truncate mt-0.5">
                  {chat.isChannel ? (
                    `${(chat.subscribersCount || 1240).toLocaleString()} subscribers`
                  ) : chat.isGroup ? (
                    `${chat.groupMembers?.length || 4} members`
                  ) : chat.isOnline ? (
                    <span className={isLiteMode ? 'text-[#2481cc]' : 'text-[#53bdeb]'}>online</span>
                  ) : (
                    chat.subtitle || 'last seen 01/06/26'
                  )}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-0.5 shrink-0">
            {chat.isChannel && !chat.isGroup && onStartLiveStream && (
              <button
                type="button"
                onClick={onStartLiveStream}
                className="w-9 h-9 rounded-full hover:bg-rose-500/15 text-rose-500 flex items-center justify-center transition cursor-pointer"
                title="Start Live Stream"
              >
                <Radio className="w-4.5 h-4.5" />
              </button>
            )}
            {chat.isGroup && onStartGroupCall && (
              <button
                type="button"
                onClick={onStartGroupCall}
                className="w-9 h-9 rounded-full hover:bg-[#2481cc]/15 text-[#2481cc] flex items-center justify-center transition cursor-pointer"
                title="Start Group Call"
              >
                <Video className="w-4.5 h-4.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowProfileModal(true)}
              className="w-9 h-9 rounded-full hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center transition cursor-pointer"
              title="Chat Profile & Settings"
            >
              <MoreVertical className="w-5 h-5" />
            </button>
          </div>
        </div>
      ) : (
        <div
          className={`px-3 ${
            showStatusBar ? 'py-2' : 'pt-[max(0.95rem,env(safe-area-inset-top))] pb-2'
          } flex items-center justify-between border-b backdrop-blur-md z-20 ${
            isLiteMode
              ? 'border-black/10 bg-[#f7f7f7]/92 text-black'
              : 'border-white/5 bg-[#0e0e12]/95 text-white'
          }`}
        >
          {/* Back Button: clean iOS < Back in Light Mode (matching screenshot), < 24 in Dark Mode */}
          <button
            type="button"
            onClick={onBack}
            className={`flex items-center gap-0.5 hover:opacity-80 active:scale-95 transition shrink-0 ${
              isLiteMode ? 'text-[#007aff]' : 'text-[#2481cc]'
            }`}
          >
            <ChevronLeft className="w-6 h-6 -ml-1 stroke-[2.2]" />
            {isLiteMode ? (
              <span className="text-[17px] font-normal -ml-0.5">Back</span>
            ) : (
              <span className="bg-[#2481cc] text-white text-[12px] font-bold px-1.5 py-[1px] rounded-full min-w-5 text-center -ml-1">
                24
              </span>
            )}
          </button>

          {/* Center: Contact info (tap to open Profile & Settings) */}
          <div
            onClick={() => setShowProfileModal(true)}
            className="flex flex-col items-center cursor-pointer hover:opacity-85 transition truncate max-w-[200px]"
            title="Tap to edit profile picture, name, wallpaper & settings"
          >
            <h2 className={`font-semibold text-[16px] leading-tight truncate flex items-center gap-1 ${isLiteMode ? 'text-black' : 'text-white'}`}>
              <span className="truncate">{chat.name}</span>
              {chat.isChannel && (
                <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-purple-500/15 text-purple-500 shrink-0 uppercase">
                  Channel
                </span>
              )}
            </h2>
            <span className="text-[12px] text-[#8e8e93] leading-tight">
              {chat.isChannel ? (
                `${(chat.subscribersCount || 1240).toLocaleString()} subscribers`
              ) : chat.isGroup ? (
                `${chat.groupMembers?.length || 4} members · tap for info`
              ) : chat.isOnline ? (
                <span className={isLiteMode ? 'text-[#007aff]' : 'text-[#53bdeb]'}>online</span>
              ) : (
                chat.subtitle || 'last seen 01/06/26'
              )}
            </span>
          </div>

          {/* Right: Group Call / Live Stream quick icons + Contact Avatar */}
          <div className="flex items-center gap-1.5 shrink-0">
            {chat.isChannel && !chat.isGroup && onStartLiveStream && (
              <button
                type="button"
                onClick={onStartLiveStream}
                className="w-8 h-8 rounded-full bg-rose-500/15 hover:bg-rose-500/25 text-rose-500 flex items-center justify-center transition cursor-pointer"
                title="Start Live Stream"
              >
                <Radio className="w-4 h-4" />
              </button>
            )}
            {chat.isGroup && onStartGroupCall && (
              <button
                type="button"
                onClick={onStartGroupCall}
                className="w-8 h-8 rounded-full bg-[#2481cc]/15 hover:bg-[#2481cc]/25 text-[#2481cc] flex items-center justify-center transition cursor-pointer"
                title="Start Group Call"
              >
                <Video className="w-4 h-4" />
              </button>
            )}
            <div
              onClick={() => setShowProfileModal(true)}
              className="w-9 h-9 rounded-full overflow-hidden bg-[#59c2c8] flex items-center justify-center text-xl shadow-xs cursor-pointer hover:scale-105 active:scale-95 transition shrink-0"
              title="Edit profile, picture & wallpaper"
            >
              {chat.avatarUrl ? (
                <img
                  src={chat.avatarUrl}
                  alt={chat.name}
                  className="w-full h-full object-cover rounded-full block"
                />
              ) : (
                <span>{chat.avatarEmoji || '🙈'}</span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 3. Messages Chat Area (Light Mode uses /assets/aistudio/image_aa0ca8b0.png without dim overlay) */}
      <div
        className="flex-1 overflow-y-auto px-3 py-3 relative"
        style={getWallpaperBackground()}
      >
        {deviceWallpaperUrl ? (
          <div
            className={`absolute inset-0 pointer-events-none ${
              isLiteMode ? 'bg-black/10' : 'bg-black/45'
            }`}
          />
        ) : (
          chatWallpaper !== 'clean' &&
          !(isLiteMode && chatWallpaper === 'doodle') && (
            <>
              <div
                className={`absolute inset-0 pointer-events-none ${isLiteMode ? 'opacity-20' : 'opacity-20'}`}
                style={{
                  backgroundImage: isLiteMode
                    ? 'radial-gradient(#4ca66b 1px, transparent 1px), radial-gradient(#2481cc 1px, transparent 1px)'
                    : 'radial-gradient(#a855f7 1px, transparent 1px), radial-gradient(#38bdf8 1px, #0b0b10 1px)',
                  backgroundSize: '40px 40px',
                  backgroundPosition: '0 0, 20px 20px'
                }}
              />
              {!isLiteMode && (
                <div className="absolute inset-0 pointer-events-none opacity-10 flex flex-wrap gap-12 p-6 justify-around overflow-hidden">
                  <span className="text-3xl text-purple-400">✈️</span>
                  <span className="text-3xl text-cyan-400">✨</span>
                  <span className="text-3xl text-pink-400">☕</span>
                  <span className="text-3xl text-blue-400">🐱</span>
                  <span className="text-3xl text-emerald-400">🎸</span>
                  <span className="text-3xl text-purple-400">🌙</span>
                  <span className="text-3xl text-sky-400">🚀</span>
                </div>
              )}
            </>
          )
        )}

        {watermarkText && (
          <div className="pointer-events-none sticky top-1/2 -translate-y-1/2 z-30 flex items-center justify-center h-0 overflow-visible opacity-25 select-none">
            <span className="-rotate-12 text-xl sm:text-2xl font-black tracking-widest uppercase text-neutral-800 dark:text-white px-4 py-1 border-2 border-current rounded-xl">
              {watermarkText}
            </span>
          </div>
        )}

        {/* Messages Flow */}
        <div className="relative z-10 flex flex-col space-y-2 pb-2">
          {chat.messages.map((msg) => {
            if (msg.dateDivider) {
              return (
                <div key={msg.id} className="flex justify-center my-2 select-none">
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(msg)}
                    className={`text-[12px] font-medium px-3 py-0.5 rounded-full shadow-2xs transition cursor-pointer ${
                      isLiteMode
                        ? 'bg-black/45 backdrop-blur-xs text-white hover:bg-black/55'
                        : 'bg-[#1c1c1e]/85 backdrop-blur-md text-[#d1d1d6] hover:text-white hover:bg-[#2c2c2e]'
                    }`}
                    title="Tap to edit divider"
                  >
                    {msg.dateDivider}
                  </button>
                </div>
              );
            }

            const isMe = msg.sender === 'me';
            const showGroupSender = !isMe && chat.isGroup && Boolean(msg.senderName);
            const isAudioMsg = msg.attachment?.type === 'audio';

            return (
              <div key={msg.id} className={`flex items-end gap-2 group/tgmsg ${isMe ? 'justify-end' : 'justify-start'}`}>
                {showGroupSender && msg.senderAvatar && (
                  <img
                    src={msg.senderAvatar}
                    alt={msg.senderName}
                    className="w-6 h-6 rounded-full aspect-square object-cover shrink-0 mb-0.5 border border-black/10 dark:border-white/10"
                  />
                )}
                {isAudioMsg ? (
                  <div
                    onClick={() => handleOpenEdit(msg)}
                    className="relative max-w-[88%] cursor-pointer group/bubble space-y-1"
                    title="Tap to edit voice note details"
                  >
                    {showGroupSender && (
                      <span className="block text-[11px] font-bold text-[#2481cc] px-1 leading-tight">
                        {msg.senderName}
                      </span>
                    )}
                    {msg.replyTo && (
                      <div
                        className={`rounded-xl px-2.5 py-1 text-xs border-l-2 ${
                          isLiteMode
                            ? 'bg-white/85 border-[#2481cc] text-neutral-800'
                            : 'bg-[#1c1c1e]/90 border-[#53bdeb] text-white/90'
                        }`}
                      >
                        <span className="font-bold block truncate text-[11px]">{msg.replyTo.sender}</span>
                        <span className="line-clamp-1 opacity-80 text-[11px]">{msg.replyTo.text}</span>
                      </div>
                    )}
                    <VoiceNoteBubble
                      id={String(msg.id)}
                      duration={
                        typeof msg.attachment?.duration === 'number'
                          ? `0:${String(msg.attachment.duration).padStart(2, '0')}`
                          : msg.attachment?.duration || '0:15'
                      }
                      spokenText={msg.text && !msg.text.startsWith('🎤') ? msg.text : 'Telegram voice note'}
                      time={msg.time}
                      senderAvatar={isMe ? undefined : msg.senderAvatar || chat.avatarUrl}
                      senderName={isMe ? 'You' : msg.senderName || chat.name}
                      isMe={isMe}
                      isDarkSurface={!isLiteMode}
                      variant="telegram"
                      statusNode={
                        isMe ? (() => {
                          const st = msg.status || chat.defaultDeliveryStatus || 'read';
                          return st === 'read' ? (
                            <CheckCheck className="w-3.5 h-3.5 stroke-[2.2]" />
                          ) : (
                            <Check className="w-3.5 h-3.5 stroke-[2.2]" />
                          );
                        })() : undefined
                      }
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setReplyingTo(getReplyTarget(msg));
                      }}
                      className={`absolute top-1.5 ${
                        isMe ? '-left-7' : '-right-7'
                      } opacity-0 group-hover/tgmsg:opacity-100 transition-opacity p-1 text-[#8e8e93] hover:text-[#2481cc] cursor-pointer`}
                      title="Reply to message"
                    >
                      <Reply className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                <div
                  onClick={() => handleOpenEdit(msg)}
                  className={`relative max-w-[85%] px-3.5 py-2 rounded-[18px] cursor-pointer group/bubble shadow-2xs transition active:scale-[0.98] ${
                    isMe
                      ? isLiteMode
                        ? 'bg-[#e2ffc7] text-[#000000] rounded-br-[4px]'
                        : 'bg-[#2b82eb] text-white rounded-br-[4px]'
                      : isLiteMode
                        ? 'bg-white text-[#000000] rounded-bl-[4px]'
                        : 'bg-[#282534] text-white rounded-bl-[4px]'
                  }`}
                  title="Tap to reply, edit message, change time, or switch sender side"
                >
                  {showGroupSender && (
                    <span className="block text-[11px] font-bold text-[#2481cc] mb-0.5 leading-tight">
                      {msg.senderName}
                    </span>
                  )}

                  {msg.replyTo && (
                    <div
                      className={`mb-1.5 rounded-xl px-2.5 py-1 text-xs border-l-2 ${
                        isLiteMode
                          ? isMe
                            ? 'bg-black/[0.06] border-[#4fae4e] text-neutral-800'
                            : 'bg-black/[0.05] border-[#2481cc] text-neutral-800'
                          : 'bg-black/25 border-[#53bdeb] text-white/90'
                      }`}
                    >
                      <span className="font-bold block truncate text-[11px]">
                        {msg.replyTo.sender}
                      </span>
                      <span className="line-clamp-2 opacity-80 text-[11px]">
                        {msg.replyTo.text}
                      </span>
                    </div>
                  )}

                  {msg.attachment?.type === 'image' && msg.attachment?.url && (
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        setLightboxImage({ url: msg.attachment!.url, caption: msg.text });
                      }}
                      className="mb-1.5 rounded-xl overflow-hidden max-h-60 cursor-zoom-in"
                    >
                      <img
                        src={msg.attachment.url}
                        alt="Attachment"
                        className="w-full object-cover rounded-xl"
                      />
                    </div>
                  )}

                  <div className="flow-root">
                    {!(msg.attachment?.type === 'image' && isImagePlaceholderText(msg.text)) && (
                      <span className="text-[15px] leading-[1.38] whitespace-pre-wrap select-text break-words [overflow-wrap:anywhere] font-normal">
                        {msg.text}
                      </span>
                    )}

                    <span
                      className={`inline-flex items-center gap-0.5 float-right ml-3 mt-1.5 -mb-0.5 text-[11px] leading-none select-none whitespace-nowrap ${
                        isLiteMode
                          ? isMe
                            ? 'text-[#4fae4e]'
                            : 'text-[#8e8e93]'
                          : 'text-white/70'
                      }`}
                    >
                      {chat.isChannel && (
                        <span className="inline-flex items-center gap-0.5 mr-1">
                          <Eye className="w-3 h-3" />
                          {(msg.viewsCount || 320).toLocaleString()}
                        </span>
                      )}
                      <span>{msg.time}</span>
                      {isMe && (() => {
                        const st = msg.status || chat.defaultDeliveryStatus || 'read';
                        return (
                          <span>
                            {st === 'read' ? (
                              <CheckCheck className="w-3.5 h-3.5 stroke-[2.2]" />
                            ) : (
                              <Check className="w-3.5 h-3.5 stroke-[2.2]" />
                            )}
                          </span>
                        );
                      })()}
                    </span>
                  </div>

                  {/* Quick Reply button on hover */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setReplyingTo(getReplyTarget(msg));
                    }}
                    className={`absolute top-1.5 ${
                      isMe ? '-left-7' : '-right-7'
                    } opacity-0 group-hover/tgmsg:opacity-100 transition-opacity p-1 text-[#8e8e93] hover:text-[#2481cc] cursor-pointer`}
                    title="Reply to message"
                  >
                    <Reply className="w-3.5 h-3.5" />
                  </button>
                </div>
                )}
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Replying To Preview Bar */}
      {replyingTo && (
        <div
          className={`px-3 py-1.5 border-t flex items-center justify-between gap-2 z-20 ${
            isLiteMode
              ? 'bg-[#f6f6f6]/95 border-[#d1d1d6]/70 text-neutral-900'
              : 'bg-[#141418] border-white/10 text-white'
          }`}
        >
          <div className="border-l-2 border-[#2481cc] pl-2.5 min-w-0 flex-1">
            <span className="text-[11px] font-bold text-[#2481cc] block truncate">
              Reply to {replyingTo.sender}
            </span>
            <span className="text-xs opacity-75 truncate block">{replyingTo.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setReplyingTo(null)}
            className="w-6 h-6 rounded-full hover:bg-black/10 dark:hover:bg-white/10 flex items-center justify-center text-[#8e8e93] shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 4. Bottom Composer Input Bar (With real Voice Note recording & dual sending) */}
      {isRecordingAudio ? (
        <div
          className={`px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t flex items-center gap-3 z-20 ${
            isLiteMode ? 'bg-red-50 border-red-200' : 'bg-red-950/70 border-red-900'
          }`}
        >
          <div className="flex items-center gap-2 flex-1">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping" />
            <span className={`text-xs font-bold ${isLiteMode ? 'text-red-600' : 'text-red-300'}`}>
              Recording Voice Note 0:{String(audioTimer).padStart(2, '0')}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIsRecordingAudio(false)}
            className="px-3 py-1.5 rounded-full text-xs font-semibold text-[#8e8e93]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              const dur = Math.max(2, audioTimer);
              setIsRecordingAudio(false);
              onSendMessage(
                `Voice note (${dur}s)`,
                activeSenderSide,
                { type: 'audio', url: 'voice-note', duration: dur },
                replyingTo || undefined
              );
              setReplyingTo(null);
            }}
            className="px-3.5 py-1.5 rounded-full bg-[#2481cc] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Square className="w-3 h-3 fill-current" />
            <span>Send</span>
          </button>
        </div>
      ) : (
        <div
          className={`w-full max-w-full overflow-hidden px-2 sm:px-2.5 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t flex items-center gap-1.5 sm:gap-2 backdrop-blur-md z-20 ${
            isLiteMode
              ? 'bg-[#f6f6f6]/95 border-[#d1d1d6]/70'
              : 'bg-[#141418] border-white/5'
          }`}
        >
          <button
            type="button"
            onClick={() => setShowPhotoModal(true)}
            className="text-[#8e8e93] hover:text-[#007aff] p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/10 active:scale-95 transition shrink-0"
            title="Attach photo"
          >
            <Paperclip className="w-5 h-5 sm:w-6 sm:h-6 stroke-[1.8]" />
          </button>

          {onOpenHistoryGenerator && !isLiteMode && (
            <button
              type="button"
              onClick={onOpenHistoryGenerator}
              className={`${inputText.trim() ? 'hidden sm:inline-flex' : 'inline-flex'} text-[#8e8e93] hover:text-[#007aff] p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/10 active:scale-95 transition shrink-0 cursor-pointer`}
              title="Generate Chat History from Prompt or Screenshots"
            >
              <Sparkles className="w-5 h-5 stroke-[1.9]" />
            </button>
          )}

          <div
            className={`flex-1 min-w-0 overflow-hidden flex items-center px-3 sm:px-3.5 py-1.5 rounded-full border focus-within:border-[#007aff]/50 transition ${
              isLiteMode
                ? 'bg-white text-[#000000] border-[#d1d1d6]/80'
                : 'bg-[#1c1c20] text-white border-white/5'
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
              placeholder="Message"
              className={`flex-1 min-w-0 w-full bg-transparent text-[16px] placeholder-[#8e8e93] focus:outline-hidden ${
                isLiteMode ? 'text-[#000000]' : 'text-white'
              }`}
            />
            <button
              type="button"
              onClick={() => setInputText((prev) => prev + ' 😊')}
              className={`text-[#8e8e93] ml-1 shrink-0 ${
                isLiteMode ? 'hover:text-neutral-700' : 'hover:text-white'
              }`}
              title="Stickers & Emoji"
            >
              {isLiteMode ? (
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="9.5" />
                  <path d="M12 21.5c0-4.2 3.5-7.5 7.5-7.5" />
                </svg>
              ) : (
                <Smile className="w-5 h-5" />
              )}
            </button>
          </div>

          {inputText.trim() ? (
            <div className="flex items-center gap-1 shrink-0 relative z-10">
              <button
                type="button"
                onClick={() => handleSend('other')}
                className={`max-w-[72px] sm:max-w-[96px] px-2.5 py-1.5 rounded-full text-xs font-bold transition active:scale-95 shadow-sm flex items-center gap-1 shrink-0 whitespace-nowrap ${
                  isLiteMode
                    ? 'bg-white border border-neutral-300 hover:bg-neutral-100 text-neutral-800'
                    : 'bg-[#282534] hover:bg-[#342f44] text-purple-200'
                }`}
                title={`Send as ${chat.name} (Left side)`}
              >
                <span className="shrink-0">◀</span>
                <span className="truncate">{firstName}</span>
              </button>
              <button
                type="button"
                onClick={() => handleSend('me')}
                className={`text-white p-2 rounded-full transition active:scale-95 shadow-md shrink-0 ${
                  isLiteMode ? 'bg-[#007aff] hover:bg-[#0066d6]' : 'bg-[#2b82eb] hover:bg-[#2575d4]'
                }`}
                title="Send as You (Right side)"
              >
                <Send className="w-4 h-4 fill-white translate-x-0.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setIsRecordingAudio(true)}
              className="text-[#8e8e93] hover:text-[#007aff] p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/10 active:scale-95 transition shrink-0 cursor-pointer relative z-10"
              title="Record voice note"
            >
              <Mic className="w-6 h-6 stroke-[1.8]" />
            </button>
          )}
        </div>
      )}

      {/* ================= MODALS ================= */}

      {/* A. Edit Message Modal */}
      {editingMessage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs overflow-y-auto overscroll-contain">
          <div
            className={`rounded-2xl p-5 w-full max-w-sm max-h-[88dvh] overflow-y-auto overscroll-contain touch-pan-y no-scrollbar shadow-2xl border space-y-4 animate-in fade-in zoom-in-95 ${
              isLiteMode
                ? 'bg-white text-neutral-900 border-neutral-200'
                : 'bg-[#1c1c1e] text-white border-white/10'
            }`}
          >
            <div className={`flex items-center justify-between border-b pb-3 ${isLiteMode ? 'border-neutral-200' : 'border-white/10'}`}>
              <h3 className="font-bold text-base flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-[#2481cc]" />
                <span>Edit Message</span>
              </h3>
              <button
                type="button"
                onClick={() => setEditingMessage(null)}
                className="text-[#8e8e93] hover:text-[#2481cc]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#8e8e93] mb-1">
                  {editAttachment?.type === 'image' ? 'Image Caption (optional)' : 'Message Text'}
                </label>
                <textarea
                  rows={3}
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                  placeholder={editAttachment?.type === 'image' ? 'Add caption or leave blank for photo-only' : 'Enter message text...'}
                  className={`w-full border rounded-xl px-3 py-2 text-sm focus:outline-hidden focus:border-[#2481cc] ${
                    isLiteMode
                      ? 'bg-neutral-100 border-neutral-200 text-neutral-900'
                      : 'bg-[#2c2c2e] border-white/10 text-white'
                  }`}
                />
              </div>

              {/* Convert Message <-> Image */}
              <div
                className={`p-3 rounded-2xl border space-y-2 ${
                  isLiteMode ? 'bg-neutral-50 border-neutral-200' : 'bg-[#242428] border-white/10'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-[#2481cc]" />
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
                      className="w-full max-h-36 object-cover rounded-xl border border-white/10"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => editPhotoInputRef.current?.click()}
                        className={`py-1.5 px-2.5 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                          isLiteMode
                            ? 'bg-white border-neutral-200 text-neutral-800'
                            : 'bg-[#2c2c2e] border-white/10 text-white'
                        }`}
                      >
                        <Upload className="w-3.5 h-3.5 text-[#2481cc]" />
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
                    className={`w-full py-2 px-3 rounded-xl border border-dashed text-xs font-bold text-[#2481cc] flex items-center justify-center gap-1.5 hover:border-[#2481cc] transition cursor-pointer ${
                      isLiteMode ? 'bg-white border-neutral-300' : 'bg-[#1c1c1e] border-white/20'
                    }`}
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Convert to Image (Upload Photo)</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-[#8e8e93] mb-1">
                    Time
                  </label>
                  <input
                    type="text"
                    value={editTime}
                    onChange={(e) => setEditTime(e.target.value)}
                    placeholder="e.g. 4:17 AM"
                    className={`w-full border rounded-xl px-3 py-2 text-sm focus:outline-hidden focus:border-[#2481cc] ${
                      isLiteMode
                        ? 'bg-neutral-100 border-neutral-200 text-neutral-900'
                        : 'bg-[#2c2c2e] border-white/10 text-white'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#8e8e93] mb-1">
                    Sender Side
                  </label>
                  <select
                    value={editSender}
                    onChange={(e) => setEditSender(e.target.value as any)}
                    className={`w-full border rounded-xl px-2 py-2 text-sm focus:outline-hidden focus:border-[#2481cc] ${
                      isLiteMode
                        ? 'bg-neutral-100 border-neutral-200 text-neutral-900'
                        : 'bg-[#2c2c2e] border-white/10 text-white'
                    }`}
                  >
                    <option value="me">You (Right)</option>
                    <option value="other">{firstName} (Left)</option>
                  </select>
                </div>
              </div>

              {editSender === 'me' && (
                <div>
                  <label className="block text-xs font-semibold text-[#8e8e93] mb-1">
                    Delivery Status
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as 'sent' | 'read')}
                    className={`w-full border rounded-xl px-2.5 py-2 text-sm focus:outline-hidden focus:border-[#2481cc] ${
                      isLiteMode
                        ? 'bg-neutral-100 border-neutral-200 text-neutral-900'
                        : 'bg-[#2c2c2e] border-white/10 text-white'
                    }`}
                  >
                    <option value="sent">Sent (✓)</option>
                    <option value="read">Read (✓✓)</option>
                  </select>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  setReplyingTo(getReplyTarget(editingMessage));
                  setEditingMessage(null);
                }}
                className="w-full py-2 px-3 rounded-xl bg-[#2481cc]/15 text-[#2481cc] text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-[#2481cc]/25 transition cursor-pointer"
              >
                <Reply className="w-3.5 h-3.5" />
                <span>Reply to this Message</span>
              </button>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleDelete}
                  className="px-3 py-2 bg-red-600/15 text-red-500 hover:bg-red-600/25 rounded-xl text-sm font-semibold flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete</span>
                </button>

                <button
                  type="submit"
                  className="flex-1 py-2 bg-[#2481cc] hover:bg-[#1b6eb1] text-white rounded-xl text-sm font-bold transition shadow-md cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* B. Add Date Divider Modal */}
      {showDividerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs overflow-y-auto overscroll-contain">
          <div
            className={`rounded-2xl p-5 w-full max-w-sm max-h-[88dvh] overflow-y-auto overscroll-contain touch-pan-y no-scrollbar shadow-2xl border space-y-4 ${
              isLiteMode
                ? 'bg-white text-neutral-900 border-neutral-200'
                : 'bg-[#1c1c1e] text-white border-white/10'
            }`}
          >
            <div className={`flex items-center justify-between border-b pb-3 ${isLiteMode ? 'border-neutral-200' : 'border-white/10'}`}>
              <h3 className="font-bold text-base flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#2481cc]" />
                <span>Add Date Divider</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowDividerModal(false)}
                className="text-[#8e8e93] hover:text-[#2481cc]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddDividerSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#8e8e93] mb-1">
                  Divider Label
                </label>
                <input
                  type="text"
                  value={dividerInputText}
                  onChange={(e) => setDividerInputText(e.target.value)}
                  placeholder="e.g. December 9, 2025 or Today"
                  className={`w-full border rounded-xl px-3 py-2 text-sm focus:outline-hidden focus:border-[#2481cc] ${
                    isLiteMode
                      ? 'bg-neutral-100 border-neutral-200 text-neutral-900'
                      : 'bg-[#2c2c2e] border-white/10 text-white'
                  }`}
                  autoFocus
                />
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {['Today', 'Yesterday', 'December 9, 2025', 'January 1, 2026'].map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => setDividerInputText(suggestion)}
                    className={`text-xs px-2.5 py-1 rounded-full border transition ${
                      isLiteMode
                        ? 'bg-neutral-100 text-neutral-600 border-neutral-200 hover:text-neutral-900'
                        : 'bg-[#2c2c2e] text-[#8e8e93] border-white/5 hover:text-white'
                    }`}
                  >
                    {suggestion}
                  </button>
                ))}
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={!dividerInputText.trim()}
                  className="w-full py-2 bg-[#2481cc] disabled:opacity-50 hover:bg-[#1b6eb1] text-white rounded-xl text-sm font-bold transition cursor-pointer"
                >
                  Insert Divider
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* C. Send Photo Modal */}
      {showPhotoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs overflow-y-auto overscroll-contain">
          <div
            className={`rounded-2xl p-5 w-full max-w-sm max-h-[88dvh] overflow-y-auto overscroll-contain touch-pan-y no-scrollbar shadow-2xl border space-y-4 ${
              isLiteMode
                ? 'bg-white text-neutral-900 border-neutral-200'
                : 'bg-[#1c1c1e] text-white border-white/10'
            }`}
          >
            <div className={`flex items-center justify-between border-b pb-3 ${isLiteMode ? 'border-neutral-200' : 'border-white/10'}`}>
              <h3 className="font-bold text-base flex items-center gap-2">
                <Paperclip className="w-4 h-4 text-[#2481cc]" />
                <span>Send Photo</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowPhotoModal(false)}
                className="text-[#8e8e93] hover:text-[#2481cc]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              {photoUrl ? (
                <div className="relative rounded-xl overflow-hidden max-h-52 border border-white/10">
                  <img src={photoUrl} alt="Preview" className="w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setPhotoUrl('')}
                    className="absolute top-2 right-2 bg-black/70 text-white p-1 rounded-full hover:bg-black"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full border-2 border-dashed border-[#8e8e93]/40 hover:border-[#2481cc] rounded-xl p-6 flex flex-col items-center justify-center gap-2 transition text-[#8e8e93] hover:text-[#2481cc] cursor-pointer"
                  >
                    <Upload className="w-8 h-8 text-[#2481cc]" />
                    <span className="text-sm font-medium">Upload photo from phone</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageFileChange}
                    className="hidden"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#8e8e93] mb-1">
                  Caption (Optional)
                </label>
                <input
                  type="text"
                  value={photoCaption}
                  onChange={(e) => setPhotoCaption(e.target.value)}
                  placeholder="Add a caption..."
                  className={`w-full border rounded-xl px-3 py-2 text-sm focus:outline-hidden focus:border-[#2481cc] ${
                    isLiteMode
                      ? 'bg-neutral-100 border-neutral-200 text-neutral-900'
                      : 'bg-[#2c2c2e] border-white/10 text-white'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#8e8e93] mb-1">
                  Sender Side
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPhotoSender('me')}
                    className={`py-1.5 rounded-lg text-xs font-bold border transition ${
                      photoSender === 'me'
                        ? 'bg-[#2b82eb] border-[#2b82eb] text-white'
                        : isLiteMode
                          ? 'bg-neutral-100 border-neutral-200 text-neutral-600'
                          : 'bg-[#2c2c2e] border-white/10 text-[#8e8e93]'
                    }`}
                  >
                    You ▶
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhotoSender('other')}
                    className={`py-1.5 rounded-lg text-xs font-bold border transition ${
                      photoSender === 'other'
                        ? 'bg-[#282534] border-purple-500 text-purple-200'
                        : isLiteMode
                          ? 'bg-neutral-100 border-neutral-200 text-neutral-600'
                          : 'bg-[#2c2c2e] border-white/10 text-[#8e8e93]'
                    }`}
                  >
                    ◀ {firstName}
                  </button>
                </div>
              </div>

              <div className="pt-2 space-y-2">
                <button
                  type="button"
                  disabled={!photoUrl}
                  onClick={handleConfirmSendPhoto}
                  className="w-full py-2 bg-[#2481cc] disabled:opacity-50 hover:bg-[#1b6eb1] text-white rounded-xl text-sm font-bold transition cursor-pointer"
                >
                  Send Photo
                </button>
                {onOpenHistoryGenerator && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowPhotoModal(false);
                      onOpenHistoryGenerator();
                    }}
                    className={`w-full py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                      isLiteMode
                        ? 'bg-neutral-100 hover:bg-neutral-200 text-[#007aff]'
                        : 'bg-[#2c2c2e] hover:bg-[#38383a] text-[#53bdeb]'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Generate AI Chat History</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* D. Contact Profile, Picture, Wallpaper & Sending Settings Modal */}
      {showProfileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs overflow-y-auto overscroll-contain">
          <div
            className={`rounded-2xl p-5 w-full max-w-sm shadow-2xl border space-y-4 max-h-[90dvh] overflow-y-auto overscroll-contain touch-pan-y no-scrollbar ${
              isLiteMode
                ? 'bg-white text-neutral-900 border-neutral-200'
                : 'bg-[#1c1c1e] text-white border-white/10'
            }`}
          >
            <div className={`flex items-center justify-between border-b pb-3 ${isLiteMode ? 'border-neutral-200' : 'border-white/10'}`}>
              <h3 className="font-bold text-base flex items-center gap-2">
                <span>Chat Profile &amp; Functions</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowProfileModal(false)}
                className="text-[#8e8e93] hover:text-[#2481cc]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <ProfileTwoSideSwitcher
              activeSide={profileModalSide}
              onChangeSide={setProfileModalSide}
              accentHex="#2481cc"
            />
            <input
              ref={profileAvatarInputRef}
              type="file"
              accept="image/*"
              onChange={handleProfileAvatarUpload}
              className="hidden"
            />
            <input
              ref={profileWallpaperFileInputRef}
              type="file"
              accept="image/*"
              onChange={handleDeviceWallpaperUpload}
              className="hidden"
            />

            {profileModalSide === 'functions' ? (
              <ChatProfileFunctionsTable
                accentHex="#2481cc"
                onOpenSmartCreator={
                  onOpenSmartCreator
                    ? () => {
                        setShowProfileModal(false);
                        onOpenSmartCreator();
                      }
                    : undefined
                }
                onChangePhoto={() => profileAvatarInputRef.current?.click()}
                onAddDateDivider={() => {
                  setShowProfileModal(false);
                  setShowDividerModal(true);
                }}
                autoCreateDivider={Boolean(chat.autoCreateDivider)}
                onToggleAutoCreateDivider={
                  onUpdateChat
                    ? () => {
                        const next = !chat.autoCreateDivider;
                        onUpdateChat({ autoCreateDivider: next });
                        showToast(next ? 'Auto-create divider enabled' : 'Auto-create divider off', '📅');
                      }
                    : undefined
                }
                sendingAs={activeSenderSide}
                contactName={firstName}
                onToggleSendingAs={() => setActiveSenderSide((prev) => (prev === 'me' ? 'other' : 'me'))}
                isPinned={Boolean(chat.isPinned)}
                onTogglePin={
                  onUpdateChat
                    ? () => {
                        onUpdateChat({ isPinned: !chat.isPinned });
                        showToast(chat.isPinned ? 'Unpinned chat' : 'Pinned chat to top', '📌');
                      }
                    : undefined
                }
                hasWallpaper={Boolean(deviceWallpaperUrl)}
                onChangeWallpaper={() => profileWallpaperFileInputRef.current?.click()}
                onResetWallpaper={deviceWallpaperUrl ? handleRemoveWallpaper : undefined}
                onSaveChat={onSaveChat}
                onDeleteChat={onDeleteChat}
              />
            ) : (
            <form onSubmit={handleSaveProfile} className="space-y-3.5">
              {/* Contact Profile Picture & Avatar Upload from Device */}
              <div className="flex flex-col items-center gap-2 pb-1">
                <div className="relative w-20 h-20 rounded-full overflow-hidden bg-[#59c2c8] flex items-center justify-center text-3xl shadow-md">
                  {editContactAvatarUrl ? (
                    <img
                      src={editContactAvatarUrl}
                      alt={editContactName}
                      className="w-full h-full object-cover rounded-full block"
                    />
                  ) : (
                    <span>{editContactEmoji || '🙈'}</span>
                  )}
                  <button
                    type="button"
                    onClick={() => profileAvatarInputRef.current?.click()}
                    className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 transition flex items-center justify-center text-white cursor-pointer"
                    title="Upload profile picture"
                  >
                    <Camera className="w-6 h-6" />
                  </button>
                </div>

                <div className="flex items-center gap-2 flex-wrap justify-center">
                  <button
                    type="button"
                    onClick={() => profileAvatarInputRef.current?.click()}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition cursor-pointer ${
                      isLiteMode
                        ? 'bg-neutral-100 hover:bg-neutral-200 text-neutral-800 border-neutral-200'
                        : 'bg-[#2c2c2e] hover:bg-[#38383a] text-white border-white/10'
                    }`}
                  >
                    <Upload className="w-3.5 h-3.5 text-[#2481cc]" />
                    <span>Change Profile Photo</span>
                  </button>
                  {editContactAvatarUrl && (
                    <button
                      type="button"
                      onClick={() => setEditContactAvatarUrl('')}
                      className="text-xs text-red-500 hover:underline px-1.5"
                    >
                      Use Emoji
                    </button>
                  )}
                  {onSaveChat && (
                    <button
                      type="button"
                      onClick={() => onSaveChat()}
                      className="px-3 py-1.5 rounded-xl bg-[#2481cc]/15 hover:bg-[#2481cc]/25 text-[#2481cc] text-xs font-bold flex items-center gap-1 border border-[#2481cc]/30 transition cursor-pointer"
                    >
                      <BookmarkCheck className="w-3.5 h-3.5" />
                      <span>Save Chat</span>
                    </button>
                  )}
                  {onUpdateChat && (
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateChat({ isPinned: !chat.isPinned });
                        showToast(chat.isPinned ? 'Unpinned chat' : 'Pinned chat to top', '📌');
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 border transition cursor-pointer ${
                        chat.isPinned
                          ? 'bg-[#2481cc]/20 border-[#2481cc]/40 text-[#2481cc]'
                          : isLiteMode
                            ? 'bg-neutral-100 text-neutral-700 border-neutral-200'
                            : 'bg-[#2c2c2e] text-neutral-200 border-white/10'
                      }`}
                    >
                      <Pin className="w-3.5 h-3.5" />
                      <span>{chat.isPinned ? 'Pinned' : 'Pin'}</span>
                    </button>
                  )}
                  {onDeleteChat && (
                    <button
                      type="button"
                      onClick={() => onDeleteChat()}
                      className="px-3 py-1.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-red-500 text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Chat</span>
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#8e8e93] mb-1">
                  Name
                </label>
                <input
                  type="text"
                  value={editContactName}
                  onChange={(e) => setEditContactName(e.target.value)}
                  className={`w-full border rounded-xl px-3 py-2 text-sm focus:outline-hidden focus:border-[#2481cc] ${
                    isLiteMode
                      ? 'bg-neutral-100 border-neutral-200 text-neutral-900'
                      : 'bg-[#2c2c2e] border-white/10 text-white'
                  }`}
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-[#8e8e93]">
                    User Online Status / Last Seen
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !editContactIsOnline;
                      setEditContactIsOnline(next);
                      if (next) {
                        setEditContactSubtitle('online');
                      } else if (editContactSubtitle === 'online') {
                        setEditContactSubtitle('last seen 01/06/26');
                      }
                    }}
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold transition cursor-pointer ${
                      editContactIsOnline
                        ? 'bg-[#2481cc] text-white'
                        : isLiteMode
                          ? 'bg-neutral-200 text-neutral-700'
                          : 'bg-[#2c2c2e] text-neutral-300'
                    }`}
                  >
                    {editContactIsOnline ? 'Online' : 'Offline'}
                  </button>
                </div>
                {!editContactIsOnline && (
                  <input
                    type="text"
                    value={editContactSubtitle}
                    onChange={(e) => setEditContactSubtitle(e.target.value)}
                    className={`w-full border rounded-xl px-3 py-2 text-sm focus:outline-hidden focus:border-[#2481cc] ${
                      isLiteMode
                        ? 'bg-neutral-100 border-neutral-200 text-neutral-900'
                        : 'bg-[#2c2c2e] border-white/10 text-white'
                    }`}
                  />
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#8e8e93] mb-1">
                  Chat Delivery Status
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'sent', label: 'Sent (✓)' },
                      { id: 'read', label: 'Read (✓✓)' }
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setEditDefaultDelivery(opt.id)}
                      className={`py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                        editDefaultDelivery === opt.id
                          ? 'bg-[#2481cc] border-[#2481cc] text-white'
                          : isLiteMode
                            ? 'bg-neutral-100 border-neutral-200 text-neutral-700'
                            : 'bg-[#2c2c2e] border-white/10 text-neutral-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {!editContactAvatarUrl && (
                <div>
                  <label className="block text-xs font-semibold text-[#8e8e93] mb-1">
                    Avatar Emoji
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={editContactEmoji}
                      onChange={(e) => setEditContactEmoji(e.target.value)}
                      maxLength={3}
                      className={`w-16 text-center text-xl border rounded-xl px-2 py-1.5 focus:outline-hidden focus:border-[#2481cc] ${
                        isLiteMode
                          ? 'bg-neutral-100 border-neutral-200 text-neutral-900'
                          : 'bg-[#2c2c2e] border-white/10 text-white'
                      }`}
                    />
                    <div className="flex gap-1.5">
                      {['🙈', '✨', '🦊', '👑', '🔥', '🌸'].map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => setEditContactEmoji(emoji)}
                          className="text-lg p-1 hover:scale-120 transition"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Moved here from the hidden bottom bar: Default Sending Side, Date Divider, Chat Background & Lite Mode */}
              <div
                className={`p-3 rounded-xl border space-y-3 ${
                  isLiteMode ? 'bg-neutral-50 border-neutral-200' : 'bg-[#242428] border-white/10'
                }`}
              >
                {/* Default Sending Side */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold flex items-center gap-1.5">
                    <ArrowLeftRight className="w-3.5 h-3.5 text-[#2481cc]" />
                    <span>Sending As</span>
                  </span>
                  <div
                    className={`inline-flex rounded-lg p-0.5 border ${
                      isLiteMode ? 'bg-neutral-200/80 border-neutral-300' : 'bg-black/40 border-white/10'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveSenderSide('other')}
                      className={`px-2 py-0.5 rounded-md text-[11px] font-bold transition ${
                        activeSenderSide === 'other'
                          ? isLiteMode
                            ? 'bg-white text-neutral-900 shadow-xs'
                            : 'bg-[#282534] text-purple-300 shadow-xs'
                          : 'text-[#8e8e93]'
                      }`}
                    >
                      ◀ {firstName}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSenderSide('me')}
                      className={`px-2 py-0.5 rounded-md text-[11px] font-bold transition ${
                        activeSenderSide === 'me'
                          ? 'bg-[#2b82eb] text-white shadow-xs'
                          : 'text-[#8e8e93]'
                      }`}
                    >
                      You ▶
                    </button>
                  </div>
                </div>

                {/* Telegram Lite Mode Switch */}
                {onToggleLiteMode && (
                  <div className={`flex items-center justify-between pt-2 border-t ${isLiteMode ? 'border-neutral-200' : 'border-white/5'}`}>
                    <span className="text-xs font-bold flex items-center gap-1.5">
                      {isLiteMode ? (
                        <Sun className="w-3.5 h-3.5 text-amber-500" />
                      ) : (
                        <Moon className="w-3.5 h-3.5 text-[#2481cc]" />
                      )}
                      <span>Telegram Lite Mode</span>
                    </span>
                    <button
                      type="button"
                      onClick={onToggleLiteMode}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${
                        isLiteMode
                          ? 'bg-emerald-500 text-white'
                          : 'bg-[#2c2c2e] text-neutral-300 border border-white/10'
                      }`}
                    >
                      {isLiteMode ? 'Lite On ☀️' : 'Dark Mode 🌙'}
                    </button>
                  </div>
                )}

                {/* Chat Background Image from Device + Presets */}
                <div className={`pt-2 border-t ${isLiteMode ? 'border-neutral-200' : 'border-white/5'}`}>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-bold flex items-center gap-1.5">
                      <Palette className="w-3.5 h-3.5 text-[#2481cc]" />
                      <span>Chat Wallpaper</span>
                    </span>
                    {deviceWallpaperUrl && (
                      <button
                        type="button"
                        onClick={handleRemoveWallpaper}
                        className="text-[10px] text-red-500 hover:underline"
                      >
                        Reset
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2.5 mb-2">
                    {deviceWallpaperUrl ? (
                      <div className="w-16 h-11 rounded-lg overflow-hidden border border-[#2481cc] relative shrink-0">
                        <img
                          src={deviceWallpaperUrl}
                          alt="Custom background"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : isLiteMode ? (
                      <div className="w-16 h-11 rounded-lg overflow-hidden border border-neutral-300 relative shrink-0">
                        <img
                          src="/assets/aistudio/image_aa0ca8b0.png"
                          alt="Default Light Wallpaper"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div
                        className="w-16 h-11 rounded-lg border border-dashed flex items-center justify-center text-[10px] text-[#8e8e93] shrink-0 bg-[#1c1c20] border-white/20"
                      >
                        Default
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => profileWallpaperFileInputRef.current?.click()}
                      className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border transition cursor-pointer ${
                        isLiteMode
                          ? 'bg-white hover:bg-neutral-100 text-neutral-800 border-neutral-200'
                          : 'bg-[#2c2c2e] hover:bg-[#38383a] text-white border-white/10'
                      }`}
                    >
                      <Upload className="w-3.5 h-3.5 text-[#2481cc]" />
                      <span>{deviceWallpaperUrl ? 'Change Photo' : 'Add Image from Device'}</span>
                    </button>
                  </div>

                  {/* Preset styles */}
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { id: 'doodle', label: 'Doodle', color: isLiteMode ? '#a8d5a8' : '#0b0b10', isLightDefault: true },
                      { id: 'matrix', label: 'Sky', color: isLiteMode ? '#dbeafe' : '#090d16' },
                      { id: 'stars', label: 'Ice', color: isLiteMode ? '#e0f2fe' : '#07090e' },
                      { id: 'clean', label: 'Solid', color: isLiteMode ? '#f2f3f5' : '#000000' }
                    ].map((wp) => (
                      <button
                        key={wp.id}
                        type="button"
                        onClick={() => {
                          setDeviceWallpaperUrl('');
                          onUpdateChat?.({ wallpaper: '' });
                          setChatWallpaper(wp.id as any);
                        }}
                        className={`py-1.5 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                          !deviceWallpaperUrl && chatWallpaper === wp.id
                            ? 'border-[#2481cc] ring-1 ring-[#2481cc]'
                            : isLiteMode
                              ? 'border-neutral-200 text-neutral-800'
                              : 'border-white/10 text-neutral-200'
                        }`}
                        style={{
                          backgroundColor: wp.color,
                          backgroundImage: isLiteMode && wp.isLightDefault ? 'url(/assets/aistudio/image_aa0ca8b0.png)' : undefined,
                          backgroundSize: 'cover',
                          backgroundPosition: 'center'
                        }}
                      >
                        {wp.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quick Date Divider shortcut & Auto-Create Divider */}
                <div className={`space-y-2 pt-2 border-t ${isLiteMode ? 'border-neutral-200' : 'border-white/5'}`}>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-[#8e8e93]">Date Divider</span>
                    <button
                      type="button"
                      onClick={() => {
                        setShowProfileModal(false);
                        setShowDividerModal(true);
                      }}
                      className="text-xs text-[#2481cc] hover:underline font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Calendar className="w-3 h-3" />
                      <span>+ Insert Date Divider</span>
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold block">Auto-Create Divider</span>
                      <span className="text-[10px] text-[#8e8e93]">Auto-inserts Today divider when chatting</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const next = !chat.autoCreateDivider;
                        onUpdateChat?.({ autoCreateDivider: next });
                        showToast(next ? 'Auto-create divider enabled' : 'Auto-create divider off', '📅');
                      }}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${
                        chat.autoCreateDivider
                          ? 'bg-[#2481cc] text-white'
                          : isLiteMode
                            ? 'bg-neutral-200 text-neutral-700'
                            : 'bg-[#2c2c2e] text-neutral-300'
                      }`}
                    >
                      {chat.autoCreateDivider ? 'On' : 'Off'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Active Group Discussions & Voice Notes (ONLY SHOWN FOR CREATED GROUPS) */}
              {chat.isGroup && (
                <div
                  className={`p-3 rounded-xl border space-y-2.5 ${
                    isLiteMode ? 'bg-neutral-50 border-neutral-200' : 'bg-[#242428] border-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-bold flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-[#2481cc]" />
                        <span>Active Group Discussions</span>
                      </h4>
                      <p className="text-[11px] text-[#8e8e93]">Live member replies &amp; topic chat</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const next = !editGroupActive;
                        setEditGroupActive(next);
                        onUpdateChat?.({
                          groupActive: next,
                          groupTopic: editGroupTopic.trim() || SAMPLE_GROUP_TOPICS[0],
                          voiceNotesEnabled: editVoiceNotesEnabled,
                          groupMembers: editGroupMembers
                        });
                      }}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${
                        editGroupActive
                          ? 'bg-[#2481cc] text-white'
                          : isLiteMode
                            ? 'bg-neutral-200 text-neutral-700'
                            : 'bg-[#2c2c2e] text-neutral-300'
                      }`}
                    >
                      {editGroupActive ? 'Active' : 'Paused'}
                    </button>
                  </div>

                  {editGroupActive && (
                    <div className={`space-y-2.5 pt-2 border-t ${isLiteMode ? 'border-neutral-200' : 'border-white/5'}`}>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#8e8e93] mb-1">
                          Group Discussion Topic
                        </label>
                        <input
                          type="text"
                          value={editGroupTopic}
                          onChange={(e) => setEditGroupTopic(e.target.value)}
                          placeholder="e.g. Beginners trading..."
                          className={`w-full border rounded-lg px-2.5 py-1.5 text-xs focus:outline-hidden focus:border-[#2481cc] ${
                            isLiteMode
                              ? 'bg-white border-neutral-200 text-neutral-900'
                              : 'bg-[#2c2c2e] border-white/10 text-white'
                          }`}
                        />
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {SAMPLE_GROUP_TOPICS.slice(0, 4).map((t) => (
                            <button
                              key={t}
                              type="button"
                              onClick={() => setEditGroupTopic(t)}
                              className={`text-[10px] px-2 py-0.5 rounded-full border transition cursor-pointer ${
                                editGroupTopic === t
                                  ? 'bg-[#2481cc] border-[#2481cc] text-white font-bold'
                                  : isLiteMode
                                    ? 'bg-white border-neutral-200 text-neutral-600'
                                    : 'bg-[#2c2c2e] border-white/10 text-neutral-300'
                              }`}
                            >
                              {t}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Voice Notes ONLY shown inside Active Group Discussions */}
                      <div className="flex items-center justify-between pt-1">
                        <div>
                          <span className="text-xs font-bold flex items-center gap-1.5">
                            <Mic className="w-3.5 h-3.5 text-[#2481cc]" />
                            <span>Narrated Voice Notes</span>
                          </span>
                          <span className="text-[10px] text-[#8e8e93] block">
                            Members occasionally send voice notes
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const next = !editVoiceNotesEnabled;
                            setEditVoiceNotesEnabled(next);
                            onUpdateChat?.({ voiceNotesEnabled: next });
                            showToast(next ? 'Narrated voice notes enabled' : 'Narrated voice notes disabled', next ? '🎙️' : '🔇');
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer ${
                            editVoiceNotesEnabled
                              ? 'bg-[#2481cc] text-white'
                              : isLiteMode
                                ? 'bg-neutral-200 text-neutral-600'
                                : 'bg-[#2c2c2e] text-[#8e8e93]'
                          }`}
                        >
                          {editVoiceNotesEnabled ? 'On 🎙️' : 'Off'}
                        </button>
                      </div>

                      <MemberManager
                        members={editGroupMembers}
                        onChange={setEditGroupMembers}
                        label="Members"
                        accent="blue"
                        isDarkMode={!isLiteMode}
                      />
                    </div>
                  )}

                  {!editGroupActive && (
                    <div className={`pt-2 border-t ${isLiteMode ? 'border-neutral-200' : 'border-white/5'}`}>
                      <MemberManager
                        members={editGroupMembers}
                        onChange={setEditGroupMembers}
                        label="Members"
                        accent="blue"
                        isDarkMode={!isLiteMode}
                      />
                    </div>
                  )}

                  {chat.groupInviteCode && (
                    <div
                      className={`flex items-center justify-between px-3 py-2 rounded-xl border ${
                        isLiteMode
                          ? 'bg-sky-50 border-sky-200'
                          : 'bg-[#2481cc]/15 border-[#2481cc]/30'
                      }`}
                    >
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#2481cc] block">
                          Group Invite Code
                        </span>
                        <span className="font-mono text-xs font-extrabold tracking-widest">
                          {chat.groupInviteCode}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          try {
                            navigator.clipboard?.writeText(chat.groupInviteCode || '');
                          } catch {}
                          showToast(`Group code ${chat.groupInviteCode} copied!`, '📋');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#2481cc] text-white text-[11px] font-bold cursor-pointer"
                      >
                        Copy Code
                      </button>
                    </div>
                  )}

                  {onStartGroupCall && (
                    <div className={`pt-2 border-t ${isLiteMode ? 'border-neutral-200' : 'border-white/5'}`}>
                      <button
                        type="button"
                        onClick={() => {
                          setShowProfileModal(false);
                          onStartGroupCall();
                        }}
                        className="w-full py-2 rounded-xl bg-[#2481cc]/15 text-[#2481cc] text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Video className="w-3.5 h-3.5" />
                        <span>Start Group Call</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Channel Settings (ONLY FOR CHANNELS) */}
              {chat.isChannel && (
                <div
                  className={`p-3 rounded-xl border space-y-2.5 ${
                    isLiteMode ? 'bg-neutral-50 border-neutral-200' : 'bg-[#242428] border-white/10'
                  }`}
                >
                  <h4 className="text-sm font-bold flex items-center gap-1.5">
                    <Radio className="w-4 h-4 text-purple-500" />
                    <span>Channel Details</span>
                  </h4>
                  <textarea
                    rows={2}
                    value={editChannelDescription}
                    onChange={(e) => setEditChannelDescription(e.target.value)}
                    placeholder="Channel description..."
                    className={`w-full border rounded-lg px-2.5 py-1.5 text-xs focus:outline-hidden focus:border-[#2481cc] ${
                      isLiteMode
                        ? 'bg-white border-neutral-200 text-neutral-900'
                        : 'bg-[#2c2c2e] border-white/10 text-white'
                    }`}
                  />
                  <div>
                    <label className="block text-[11px] font-semibold text-[#8e8e93] mb-1">
                      Subscribers
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={editSubscribersCount}
                      onChange={(e) => setEditSubscribersCount(Math.max(1, Number(e.target.value) || 1))}
                      className={`w-full border rounded-lg px-2.5 py-1.5 text-xs focus:outline-hidden focus:border-[#2481cc] ${
                        isLiteMode
                          ? 'bg-white border-neutral-200 text-neutral-900'
                          : 'bg-[#2c2c2e] border-white/10 text-white'
                      }`}
                    />
                  </div>
                  <MemberManager
                    members={editGroupMembers}
                    onChange={setEditGroupMembers}
                    label="Channel Members"
                    accent="purple"
                    isDarkMode={!isLiteMode}
                  />
                  {onStartLiveStream && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowProfileModal(false);
                        onStartLiveStream();
                      }}
                      className="w-full py-2 rounded-xl bg-rose-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Radio className="w-3.5 h-3.5" />
                      <span>Start Channel Live Stream</span>
                    </button>
                  )}
                </div>
              )}

              {/* Automated Replies Section */}
              <div
                className={`p-3 rounded-xl border space-y-2.5 ${
                  isLiteMode ? 'bg-neutral-50 border-neutral-200' : 'bg-[#242428] border-white/10'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-[#2481cc]" />
                      <span>Automated Replies</span>
                    </h4>
                    <p className="text-[11px] text-[#8e8e93]">Direct contextual answers & Friend chat mode</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={autoReplyEnabled}
                    onChange={(e) => setAutoReplyEnabled(e.target.checked)}
                    className="w-5 h-5 accent-[#2481cc] cursor-pointer"
                  />
                </div>

                {autoReplyEnabled && (
                  <div className={`space-y-2.5 pt-2 border-t ${isLiteMode ? 'border-neutral-200' : 'border-white/5'}`}>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#8e8e93] mb-1.5">
                        Conversation Mode:
                      </label>
                      <button
                        type="button"
                        onClick={() => setAutoReplyMode('friend')}
                        className={`w-full mb-1.5 p-2 rounded-lg text-left text-xs border transition cursor-pointer ${
                          autoReplyMode === 'friend'
                            ? 'bg-[#2481cc]/15 border-[#2481cc] text-[#2481cc] font-bold'
                            : isLiteMode
                              ? 'bg-white border-neutral-200 text-neutral-700'
                              : 'bg-[#2c2c2e] border-white/10 text-[#c7c7cc]'
                        }`}
                      >
                        <div>💬 Friend Mode (Natural Chat)</div>
                        <div className="text-[10px] font-normal opacity-80">
                          Holds multi-turn conversations & directly responds like a close friend
                        </div>
                      </button>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setAutoReplyMode('cooperation')}
                          className={`py-1.5 px-2 rounded-lg text-xs font-bold border transition cursor-pointer ${
                            autoReplyMode === 'cooperation'
                              ? 'bg-emerald-500/15 border-emerald-500 text-emerald-600 dark:text-emerald-300'
                              : isLiteMode
                                ? 'bg-white border-neutral-200 text-neutral-600'
                                : 'bg-[#2c2c2e] border-white/10 text-[#8e8e93]'
                          }`}
                        >
                          🤝 Co-operation
                        </button>
                        <button
                          type="button"
                          onClick={() => setAutoReplyMode('argument')}
                          className={`py-1.5 px-2 rounded-lg text-xs font-bold border transition cursor-pointer ${
                            autoReplyMode === 'argument'
                              ? 'bg-red-500/15 border-red-500 text-red-500'
                              : isLiteMode
                                ? 'bg-white border-neutral-200 text-neutral-600'
                                : 'bg-[#2c2c2e] border-white/10 text-[#8e8e93]'
                          }`}
                        >
                          ⚡ Argument
                        </button>
                      </div>
                    </div>

                    <div className={`p-2 rounded-lg border text-[11px] italic ${
                      isLiteMode
                        ? 'bg-white border-neutral-200 text-neutral-700'
                        : 'bg-[#1c1c1e] border-white/10 text-neutral-300'
                    }`}>
                      {autoReplyCustom.trim() ? `“${autoReplyCustom.trim()}”` : getSamplePreview(autoReplyMode)}
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-[#8e8e93] mb-1">
                        Response Delay:
                      </label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {[
                          { label: '1s', val: 1000 },
                          { label: '2s', val: 2000 },
                          { label: '3.5s', val: 3500 }
                        ].map((d) => (
                          <button
                            key={d.val}
                            type="button"
                            onClick={() => setAutoReplyDelay(d.val)}
                            className={`py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                              autoReplyDelay === d.val
                                ? 'bg-[#2481cc] border-[#2481cc] text-white'
                                : isLiteMode
                                  ? 'bg-white border-neutral-200 text-neutral-600'
                                  : 'bg-[#2c2c2e] border-white/10 text-[#8e8e93]'
                            }`}
                          >
                            {d.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-[#8e8e93] mb-1">
                        Custom Fixed Reply (Optional):
                      </label>
                      <input
                        type="text"
                        placeholder="Leave empty for direct contextual AI replies..."
                        value={autoReplyCustom}
                        onChange={(e) => setAutoReplyCustom(e.target.value)}
                        className={`w-full border rounded-lg px-2.5 py-1.5 text-xs focus:outline-hidden focus:border-[#2481cc] ${
                          isLiteMode
                            ? 'bg-white border-neutral-200 text-neutral-900'
                            : 'bg-[#2c2c2e] border-white/10 text-white'
                        }`}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Block / Report buttons */}
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => showToast('User blocked', '🚫')}
                  className="flex-1 py-1.5 bg-red-500/15 hover:bg-red-500/25 text-red-500 text-xs font-semibold rounded-lg border border-red-500/30 transition flex items-center justify-center gap-1"
                >
                  <Ban className="w-3.5 h-3.5" />
                  <span>Block User</span>
                </button>
                <button
                  type="button"
                  onClick={() => showToast('User reported', '🛡️')}
                  className="flex-1 py-1.5 bg-orange-500/15 hover:bg-orange-500/25 text-orange-500 text-xs font-semibold rounded-lg border border-orange-500/30 transition flex items-center justify-center gap-1"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Report</span>
                </button>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full py-2 bg-[#2481cc] hover:bg-[#1b6eb1] text-white rounded-xl text-sm font-bold transition shadow-md cursor-pointer"
                >
                  Save Profile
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
