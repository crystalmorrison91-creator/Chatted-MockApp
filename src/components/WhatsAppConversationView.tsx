import React, { useState, useRef, useEffect } from 'react';
import { Attachment, WhatsAppChat, WhatsAppMessage, AutoReplyMode, DeliveryStatus, ReplyReference, User } from '../types';
import { AVATARS } from '../data/initialData';
import { showToast } from '../utils/toast';
import { getSamplePreview } from '../utils/autoReply';
import { VoiceNoteBubble } from './VoiceNoteBubble';
import { MemberManager } from './MemberManager';
import { ImageLightboxModal, isImagePlaceholderText } from './ImageLightboxModal';
import { abbreviateDateDividerText } from '../utils/smartConversationParser';
import { ProfileTwoSideSwitcher, ChatProfileFunctionsTable } from './ChatProfileFunctionsTable';
import {
  SAMPLE_GROUP_TOPICS,
  generateRandomGroupMembers,
  compressImageFileToDataUrl
} from '../utils/randomUsers';
import { AndroidStatusBar } from './AndroidChrome';
import { BACK_PRIORITY, useDeviceBackHandler } from '../utils/deviceBack';
import {
  ChevronLeft,
  ArrowLeft,
  MoreVertical,
  Paperclip,
  History,
  Lock,
  Video,
  Phone,
  Plus,
  Camera,
  Mic,
  Send,
  Check,
  CheckCheck,
  Ban,
  User as UserIcon,
  Smile,
  Edit2,
  Image as ImageIcon,
  Palette,
  X,
  Upload,
  CheckCircle2,
  Sparkles,
  Calendar,
  Clock,
  ArrowLeftRight,
  Trash2,
  Flame,
  ShieldAlert,
  Volume2,
  Users,
  Square,
  Reply,
  Radio,
  Eye,
  BookmarkCheck,
  Pin
} from 'lucide-react';

interface WhatsAppConversationViewProps {
  chat: WhatsAppChat;
  onBack: () => void;
  onSendMessage: (
    text: string,
    sender?: 'me' | 'other',
    attachment?: any,
    replyTo?: ReplyReference
  ) => void;
  onEditMessage?: (messageId: string | number, updated: Partial<WhatsAppMessage>) => void;
  onDeleteMessage?: (messageId: string | number) => void;
  onAddDateDivider?: (text: string) => void;
  onUpdateChat?: (updated: Partial<WhatsAppChat>) => void;
  onStartCall?: (isVideo: boolean) => void;
  onStartGroupCall?: () => void;
  onStartLiveStream?: () => void;
  onOpenHistoryGenerator?: () => void;
  onOpenSmartCreator?: () => void;
  onSaveChat?: () => void;
  onDeleteChat?: () => void;
  onOpenAppSwitcher?: () => void;
  autoAbbreviateDivider?: boolean;
  onToggleAutoAbbreviateDivider?: () => void;
  watermarkText?: string;
  showStatusBar?: boolean;
  isDarkMode?: boolean;
  isAndroid?: boolean;
}

// Preset Wallpaper Options
export const WALLPAPER_PRESETS = [
  {
    id: 'default',
    name: 'Classic Doodle',
    bg: '#efeae2',
    darkBg: '#0b141a',
    hasDoodle: true,
    preview: '#efeae2'
  },
  {
    id: 'emerald',
    name: 'Emerald Forest',
    bg: 'linear-gradient(135deg, #075e54 0%, #128c7e 100%)',
    darkBg: 'linear-gradient(135deg, #053b35 0%, #0d5c52 100%)',
    hasDoodle: true,
    preview: '#128c7e'
  },
  {
    id: 'midnight',
    name: 'Midnight Ocean',
    bg: 'linear-gradient(135deg, #0f2027 0%, #203a43 50%, #2c5364 100%)',
    darkBg: 'linear-gradient(135deg, #0a1118 0%, #15222e 100%)',
    hasDoodle: true,
    preview: '#203a43'
  },
  {
    id: 'sunset',
    name: 'Sunset Glow',
    bg: 'linear-gradient(135deg, #ff7e5f 0%, #feb47b 100%)',
    darkBg: 'linear-gradient(135deg, #8a3822 0%, #a85832 100%)',
    hasDoodle: false,
    preview: '#ff7e5f'
  },
  {
    id: 'lavender',
    name: 'Soft Lavender',
    bg: 'linear-gradient(135deg, #e0c3fc 0%, #8ec5fc 100%)',
    darkBg: 'linear-gradient(135deg, #3d2c5e 0%, #263e5e 100%)',
    hasDoodle: false,
    preview: '#8ec5fc'
  },
  {
    id: 'minimal',
    name: 'Minimal Stone',
    bg: '#e2e8f0',
    darkBg: '#1e293b',
    hasDoodle: false,
    preview: '#cbd5e1'
  }
];

const SAMPLE_PHOTOS = [
  'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600',
  'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=600',
  'https://images.unsplash.com/photo-1477959858617-67f30bc75b82?w=600',
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600'
];

export const WhatsAppConversationView: React.FC<WhatsAppConversationViewProps> = ({
  chat,
  onBack,
  onSendMessage,
  onEditMessage,
  onDeleteMessage,
  onAddDateDivider,
  onUpdateChat,
  onStartCall,
  onStartGroupCall,
  onStartLiveStream,
  onOpenHistoryGenerator,
  onOpenSmartCreator,
  onSaveChat,
  onDeleteChat,
  onOpenAppSwitcher,
  autoAbbreviateDivider = true,
  onToggleAutoAbbreviateDivider,
  watermarkText,
  showStatusBar = true,
  isDarkMode = false,
  isAndroid = false
}) => {
  const [inputText, setInputText] = useState('');
  const [replyingTo, setReplyingTo] = useState<ReplyReference | null>(null);
  const [lightboxImage, setLightboxImage] = useState<{ url: string; caption?: string } | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const profileWallpaperInputRef = useRef<HTMLInputElement>(null);
  const profileAvatarInputRef = useRef<HTMLInputElement>(null);
  const [profileModalSide, setProfileModalSide] = useState<'profile' | 'functions'>('profile');

  // Dual-sided messaging: 'me' (Right) or 'other' (Left)
  const [activeSender, setActiveSender] = useState<'me' | 'other'>('me');

  // Plus Attachment Menu
  const [showPlusMenu, setShowPlusMenu] = useState(false);

  // Date Divider Modal
  const [showDividerModal, setShowDividerModal] = useState(false);
  const [dividerInputText, setDividerInputText] = useState('TODAY');

  // Send Photo Modal (with sender selector)
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoCaption, setPhotoCaption] = useState('');
  const [photoSender, setPhotoSender] = useState<'me' | 'other'>('me');

  // Tap-to-edit Message Modal
  const [selectedMessageForEdit, setSelectedMessageForEdit] = useState<WhatsAppMessage | null>(null);
  const [editMsgText, setEditMsgText] = useState('');
  const [editMsgTime, setEditMsgTime] = useState('');
  const [editMsgSender, setEditMsgSender] = useState<'me' | 'other'>('me');
  const [editMsgStatus, setEditMsgStatus] = useState<'sent' | 'delivered' | 'read'>('read');
  const [editMsgIsEdited, setEditMsgIsEdited] = useState(false);
  const [editMsgAttachment, setEditMsgAttachment] = useState<Attachment | undefined>(undefined);
  const editPhotoInputRef = useRef<HTMLInputElement>(null);

  // Tap-to-edit Date Divider Modal
  const [selectedDividerForEdit, setSelectedDividerForEdit] = useState<WhatsAppMessage | null>(null);
  const [dividerEditText, setDividerEditText] = useState('');

  // Modals for Contact Info (includes Wallpaper Switcher)
  const [showProfileEditModal, setShowProfileEditModal] = useState(false);

  // Profile Edit State
  const [editName, setEditName] = useState(chat.name);
  const [editAvatarType, setEditAvatarType] = useState(chat.avatarType);
  const [editAvatarColor, setEditAvatarColor] = useState(chat.avatarColor || '#d1f4cc');
  const [editAvatarUrl, setEditAvatarUrl] = useState(chat.avatarUrl || '');
  const [editIsOnline, setEditIsOnline] = useState<boolean>(chat.isOnline ?? false);
  const [editSubtitle, setEditSubtitle] = useState<string>(chat.subtitle || 'tap for contact info');
  const [editDefaultDelivery, setEditDefaultDelivery] = useState<DeliveryStatus>(
    chat.defaultDeliveryStatus || 'read'
  );

  // Automated Replies State
  const [editAutoReplyEnabled, setEditAutoReplyEnabled] = useState(Boolean(chat.autoReply?.enabled));
  const [editAutoReplyMode, setEditAutoReplyMode] = useState<AutoReplyMode>(chat.autoReply?.mode ?? 'cooperation');
  const [editAutoReplyDelay, setEditAutoReplyDelay] = useState<number>(chat.autoReply?.delayMs ?? 1800);
  const [editAutoReplyCustom, setEditAutoReplyCustom] = useState<string>(chat.autoReply?.customReply ?? '');

  // Active Group Chat & Channel Settings (scoped strictly to created groups / channels — paused until enabled)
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

  // Voice Note Recording & Playback State
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const [audioTimer, setAudioTimer] = useState(0);
  const [playingAudioId, setPlayingAudioId] = useState<string | number | null>(null);

  // Wallpaper State
  const currentWallpaper = chat.wallpaper || 'default';
  const [customWallpaperUrl, setCustomWallpaperUrl] = useState('');
  const [enableDoodleOverlay, setEnableDoodleOverlay] = useState(true);

  useDeviceBackHandler(
    Boolean(
      lightboxImage ||
        selectedMessageForEdit ||
        selectedDividerForEdit ||
        showPhotoModal ||
        showDividerModal ||
        showProfileEditModal ||
        showPlusMenu ||
        replyingTo
    ),
    () => {
      if (lightboxImage) {
        setLightboxImage(null);
      } else if (selectedMessageForEdit) {
        setSelectedMessageForEdit(null);
      } else if (selectedDividerForEdit) {
        setSelectedDividerForEdit(null);
      } else if (showPhotoModal) {
        setShowPhotoModal(false);
      } else if (showDividerModal) {
        setShowDividerModal(false);
      } else if (showProfileEditModal) {
        setShowProfileEditModal(false);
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
  }, [chat.messages]);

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
    setEditName(chat.name);
    setEditAvatarType(chat.avatarType);
    setEditAvatarColor(chat.avatarColor || '#d1f4cc');
    setEditAvatarUrl(chat.avatarUrl || '');
    setEditIsOnline(chat.isOnline ?? false);
    setEditSubtitle(chat.subtitle || 'tap for contact info');
    setEditDefaultDelivery(chat.defaultDeliveryStatus || 'read');
    setEditAutoReplyEnabled(Boolean(chat.autoReply?.enabled));
    setEditAutoReplyMode(chat.autoReply?.mode ?? 'cooperation');
    setEditAutoReplyDelay(chat.autoReply?.delayMs ?? 1800);
    setEditAutoReplyCustom(chat.autoReply?.customReply ?? '');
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

  const getReplyTarget = (msg: WhatsAppMessage): ReplyReference => ({
    id: msg.id,
    sender: msg.sender === 'me' ? 'You' : msg.senderName || chat.name,
    text: msg.text || (msg.attachment?.type === 'image' ? 'Photo' : 'Voice note')
  });

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputText.trim()) return;
    onSendMessage(inputText.trim(), activeSender, undefined, replyingTo || undefined);
    setInputText('');
    setReplyingTo(null);
  };

  // Open Message Inspector / Edit Modal when tapping a message
  const handleMessageTap = (msg: WhatsAppMessage) => {
    if (msg.dateDivider) {
      setSelectedDividerForEdit(msg);
      setDividerEditText(msg.dateDivider);
      return;
    }
    setSelectedMessageForEdit(msg);
    setEditMsgText(msg.text);
    setEditMsgTime(msg.time);
    setEditMsgSender(msg.sender === 'other' ? 'other' : 'me');
    setEditMsgStatus(msg.status || 'read');
    setEditMsgIsEdited(Boolean(msg.isEdited));
    setEditMsgAttachment(msg.attachment);
  };

  const handleSaveMessageEdit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!selectedMessageForEdit) return;
    if (!editMsgText.trim() && !editMsgAttachment) {
      showToast('Enter message text or attach a photo', '⚠️');
      return;
    }
    onEditMessage?.(selectedMessageForEdit.id, {
      text: editMsgText.trim(),
      time: editMsgTime.trim(),
      sender: editMsgSender,
      status: editMsgStatus,
      isEdited: editMsgIsEdited,
      attachment: editMsgAttachment
    });
    setSelectedMessageForEdit(null);
  };

  const handleEditAttachmentUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await compressImageFileToDataUrl(file, 720, 0.78);
      setEditMsgAttachment({ type: 'image', url });
      showToast('Image attached to message', '🖼️');
    } catch {
      showToast('Could not load image', '⚠️');
    }
    e.target.value = '';
  };

  const handleDeleteCurrentMessage = () => {
    if (!selectedMessageForEdit) return;
    onDeleteMessage?.(selectedMessageForEdit.id);
    setSelectedMessageForEdit(null);
  };

  const handleSaveDividerEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDividerForEdit || !dividerEditText.trim()) return;
    onEditMessage?.(selectedDividerForEdit.id, { dateDivider: dividerEditText.trim() });
    setSelectedDividerForEdit(null);
  };

  const handleDeleteDivider = () => {
    if (!selectedDividerForEdit) return;
    onDeleteMessage?.(selectedDividerForEdit.id);
    setSelectedDividerForEdit(null);
  };

  const handleSaveProfile = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!editName.trim()) return;
    onUpdateChat?.({
      name: editName.trim(),
      avatarType: editAvatarType,
      avatarColor: editAvatarColor,
      avatarUrl: editAvatarUrl,
      isOnline: editIsOnline,
      subtitle: chat.isChannel
        ? `${editSubscribersCount.toLocaleString()} subscribers · Channel`
        : chat.isGroup
          ? `${editGroupMembers.length} members · ${editGroupActive ? 'Active group' : 'Group'}`
          : editSubtitle.trim() || 'tap for contact info',
      defaultDeliveryStatus: editDefaultDelivery,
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
        enabled: editAutoReplyEnabled,
        mode: editAutoReplyMode,
        delayMs: editAutoReplyDelay,
        customReply: editAutoReplyCustom
      }
    });
    showToast(
      chat.isGroup
        ? `Updated group "${editName.trim()}"`
        : chat.isChannel
          ? `Updated channel "${editName.trim()}"`
          : editAutoReplyEnabled
            ? `Saved profile with Automated Replies (${editAutoReplyMode})`
            : `Contact profile updated`,
      chat.isGroup ? '👥' : chat.isChannel ? '📢' : '✓'
    );
    setShowProfileEditModal(false);
  };

  const handleSelectWallpaper = (wallpaperId: string) => {
    onUpdateChat?.({ wallpaper: wallpaperId });
    showToast(`Wallpaper updated`, '🎨');
  };

  const handleApplyCustomWallpaper = () => {
    if (!customWallpaperUrl.trim()) return;
    onUpdateChat?.({ wallpaper: customWallpaperUrl.trim() });
    setCustomWallpaperUrl('');
    showToast('Custom wallpaper applied', '🖼️');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          const dataUrl = event.target.result as string;
          onUpdateChat?.({ wallpaper: dataUrl });
          showToast('Chat wallpaper updated from device!', '🖼️');
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAvatarFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const dataUrl = await compressImageFileToDataUrl(file, 360, 0.84);
        setEditAvatarUrl(dataUrl);
        setEditAvatarType('user');
        showToast('Avatar updated from device', '🖼️');
      } catch {
        showToast('Could not read avatar file', '⚠️');
      }
    }
  };

  // Image Upload from Phone
  const handlePhotoFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setPhotoUrl(event.target.result as string);
          setShowPhotoModal(true);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleConfirmSendPhoto = () => {
    if (!photoUrl) return;
    onSendMessage(
      photoCaption.trim() || '📷 Photo',
      photoSender,
      { type: 'image', url: photoUrl },
      replyingTo || undefined
    );
    setPhotoUrl('');
    setPhotoCaption('');
    setReplyingTo(null);
    setShowPhotoModal(false);
  };

  const handleAddDividerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dividerInputText.trim()) return;
    onAddDateDivider?.(dividerInputText.trim());
    setShowDividerModal(false);
  };

  // Determine active background style
  const resolvedDark =
    isDarkMode ||
    (typeof document !== 'undefined' && document.documentElement.classList.contains('dark'));
  const defaultWallpaperImage = resolvedDark
    ? '/assets/aistudio/image_acbb9aa9.png'
    : '/assets/aistudio/image_75e734ce.png';

  const activePreset = WALLPAPER_PRESETS.find((p) => p.id === currentWallpaper);
  const isCustomWallpaper = !activePreset && currentWallpaper !== 'default';
  const isDefaultWallpaper = currentWallpaper === 'default';

  const wallpaperBackgroundStyle: React.CSSProperties = isCustomWallpaper
    ? {
        backgroundImage: `url(${currentWallpaper})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat'
      }
    : isDefaultWallpaper
    ? {
        backgroundColor: resolvedDark ? '#0b141a' : '#efeae2',
        backgroundImage: `url(${defaultWallpaperImage})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat'
      }
    : activePreset
    ? {
        background: resolvedDark ? activePreset.darkBg : activePreset.bg
      }
    : {
        backgroundColor: resolvedDark ? '#0b141a' : '#efeae2'
      };

  const renderMessageTextWithLinks = (text: string) => {
    const parts = text.split(/(https?:\/\/[^\s]+|mbasic\.facebook\.com)/gi);
    return parts.map((part, idx) => {
      if (/^(https?:\/\/[^\s]+|mbasic\.facebook\.com)$/i.test(part)) {
        return (
          <span
            key={idx}
            className="underline text-[#027eb5] dark:text-[#53bdeb] font-normal"
          >
            {part}
          </span>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  };

  const renderChatAvatar = (sizeClass = 'w-9 h-9') => {
    if (chat.avatarUrl) {
      return (
        <img
          src={chat.avatarUrl}
          alt={chat.name}
          className="w-full h-full rounded-full object-cover block"
        />
      );
    }
    if (chat.avatarType === 'whatsapp') {
      return (
        <div className="w-full h-full rounded-full bg-[#25d366] flex items-center justify-center">
          <svg className="w-5 h-5 fill-white" viewBox="0 0 24 24">
            <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.711 2.598 2.669-.699c.969.529 1.764.78 2.791.78 3.181 0 5.767-2.586 5.768-5.766 0-3.18-2.586-5.766-5.768-5.766zm9.969 5.766c0 5.485-4.457 9.943-9.969 9.943-1.69 0-3.32-.43-4.78-1.229l-5.251 1.348 1.405-5.118c-.899-1.528-1.374-3.267-1.374-4.944 0-5.485 4.457-9.938 9.969-9.938s10 4.453 10 9.938z" />
          </svg>
        </div>
      );
    }
    if (chat.avatarType === 'instagram') {
      return (
        <div
          className="w-full h-full rounded-full flex items-center justify-center text-white"
          style={{
            background:
              'radial-gradient(circle at 30% 107%, #fdf497 0%, #fdf497 5%, #fd5949 45%, #d6249f 60%, #285aeb 90%)'
          }}
        >
          <div className="w-4.5 h-4.5 rounded-[5px] border-[1.7px] border-white flex items-center justify-center relative">
            <div className="w-2 h-2 rounded-full border-[1.5px] border-white" />
            <div className="w-0.5 h-0.5 rounded-full bg-white absolute top-0.5 right-0.5" />
          </div>
        </div>
      );
    }
    if (chat.avatarType === 'monogram') {
      return (
        <div className="w-full h-full rounded-full bg-white border border-black/10 flex flex-col items-center justify-center text-[#111b21] shadow-2xs">
          <span className="font-serif font-extrabold text-[12px] leading-none tracking-tighter">
            SD
          </span>
          <span className="text-[4.5px] uppercase tracking-wider text-neutral-500 font-semibold leading-none mt-0.5">
            WHOLESALERS
          </span>
        </div>
      );
    }
    if (chat.avatarType === 'community') {
      return (
        <div className="w-full h-full rounded-lg bg-[#e3f2fd] dark:bg-[#1e3a5f] flex items-center justify-center text-[#1565c0] dark:text-[#64b5f6]">
          <Users className="w-4.5 h-4.5" />
        </div>
      );
    }
    if (chat.avatarType === 'facebook') {
      return (
        <div className="w-full h-full rounded-full bg-[#1877f2] flex items-center justify-center">
          <svg className="w-5 h-5 fill-white" viewBox="0 0 24 24">
            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
          </svg>
        </div>
      );
    }
    return (
      <div
        className={`w-full h-full rounded-full flex items-center justify-center ${
          isAndroid ? 'bg-[#e9edef] dark:bg-[#2a3942]' : ''
        }`}
        style={isAndroid ? undefined : { backgroundColor: chat.avatarColor || '#d1f4cc' }}
      >
        <UserIcon
          className={`w-5 h-5 ${
            isAndroid
              ? 'text-[#667781] fill-[#667781] dark:text-[#aebac1] dark:fill-[#aebac1]'
              : 'text-[#2b7a37] fill-[#2b7a37]'
          }`}
        />
      </div>
    );
  };

  return (
    <div
      className="flex-1 flex flex-col h-full min-h-0 text-neutral-900 dark:text-neutral-100 select-none overflow-hidden relative font-sans transition-colors duration-300"
      style={wallpaperBackgroundStyle}
    >
      {/* Hidden file input for phone image uploads */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handlePhotoFileUpload}
        className="hidden"
      />

      {/* CSS Subtle Doodle Overlay only when using custom gradient preset with hasDoodle */}
      {enableDoodleOverlay && !isDefaultWallpaper && !isCustomWallpaper && activePreset?.hasDoodle && (
        <div
          className="absolute inset-0 opacity-[0.06] dark:opacity-[0.04] pointer-events-none z-0"
          style={{
            backgroundImage: `radial-gradient(#25d366 1px, transparent 1px), radial-gradient(#128c7e 1px, #efeae2 1px)`,
            backgroundSize: '24px 24px',
            backgroundPosition: '0 0, 12px 12px'
          }}
        />
      )}

      {/* Status Bar (Removed when Phone Screen View / Fit mode is on) */}
      {showStatusBar && (
        isAndroid ? (
          <AndroidStatusBar
            time="4:06"
            battery={20}
            isDarkMode={resolvedDark}
            bgClassName={resolvedDark ? 'bg-[#0b141a] text-white' : 'bg-white text-[#111b21]'}
          />
        ) : (
          <div className="px-6 pt-3 pb-1 flex justify-between items-center text-sm font-semibold select-none bg-[#f6f6f6]/85 dark:bg-[#0b141a]/85 backdrop-blur-md z-20">
            <span className="flex items-center gap-1 font-bold text-base text-neutral-900 dark:text-white">
              12:08 <span className="text-xs">🌙</span>
            </span>
            <div className="flex items-center gap-1.5 text-neutral-900 dark:text-neutral-100">
              <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                <path d="M12 3c-4.97 0-9 4.03-9 9 0 2.12.74 4.07 1.97 5.61L4.35 20.7a1 1 0 0 0 1.25 1.25l3.09-.62C10.23 21.68 11.1 22 12 22c4.97 0 9-4.03 9-9s-4.03-9-9-9z" />
              </svg>
              <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                <path d="M12 4C7.31 4 3.07 5.9 0 8.98L12 21 24 8.98A16.88 16.88 0 0 0 12 4z" />
              </svg>
              <div className="w-6 h-3 border border-neutral-400 dark:border-neutral-500 rounded-xs p-0.5 flex items-center relative">
                <div className="w-4/5 h-full bg-[#34c759] rounded-2xs" />
              </div>
            </div>
          </div>
        )
      )}

      {/* Header */}
      {isAndroid ? (
        <div
          className={`shrink-0 px-2.5 ${
            showStatusBar ? 'py-2' : 'pt-[max(0.85rem,env(safe-area-inset-top))] pb-2'
          } flex items-center justify-between ${
            resolvedDark
              ? 'bg-[#0b141a] border-b border-white/[0.06] text-white'
              : 'bg-white border-b border-black/[0.06] text-[#111b21]'
          } z-20`}
        >
          <div className="flex items-center gap-1.5 min-w-0 flex-1 mr-1">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onBack();
              }}
              className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 transition shrink-0 cursor-pointer"
              title="Back to Chats"
            >
              <ArrowLeft className="w-5.5 h-5.5 stroke-[2.1]" />
            </button>

            <div
              onClick={() => setShowProfileEditModal(true)}
              className="flex items-center gap-2.5 min-w-0 cursor-pointer group flex-1 py-0.5"
              title="Tap to edit contact profile, picture & wallpaper"
            >
              <div className="relative w-9 h-9 shrink-0">
                <div className="w-9 h-9 rounded-full overflow-hidden shadow-2xs group-hover:scale-105 transition">
                  {renderChatAvatar('w-9 h-9')}
                </div>
                {chat.hasDisappearingTimer && (
                  <span
                    className={`absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full flex items-center justify-center border ${
                      resolvedDark
                        ? 'bg-[#0b141a] border-white/20 text-neutral-300'
                        : 'bg-white border-black/15 text-[#54656f]'
                    }`}
                  >
                    <History className="w-2.5 h-2.5 stroke-[2.3]" />
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <h2 className="font-semibold text-[16.5px] leading-tight truncate flex items-center gap-1.5">
                  <span className="truncate">{chat.name}</span>
                  {chat.isChannel && (
                    <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-purple-500/15 text-purple-600 dark:text-purple-300 shrink-0 uppercase">
                      Channel
                    </span>
                  )}
                </h2>
                {(chat.isOnline || chat.isGroup || chat.isChannel || (chat.subtitle && chat.subtitle !== 'tap for contact info')) && (
                  <p className="text-[11.5px] leading-tight text-[#667781] dark:text-[#8696a0] truncate mt-0.5">
                    {chat.isChannel ? (
                      `${(chat.subscribersCount || 1240).toLocaleString()} subscribers`
                    ) : chat.isGroup ? (
                      `${chat.groupMembers?.length || 4} members`
                    ) : chat.isOnline ? (
                      <span className="text-[#1dab61] font-medium">online</span>
                    ) : (
                      chat.subtitle
                    )}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-0.5 shrink-0">
            {chat.isChannel && !chat.isGroup && onStartLiveStream && (
              <button
                type="button"
                onClick={onStartLiveStream}
                className="w-9 h-9 rounded-full hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-500 flex items-center justify-center transition cursor-pointer"
                title="Start Live Stream"
              >
                <Radio className="w-4.5 h-4.5 stroke-[2]" />
              </button>
            )}
            <button
              type="button"
              onClick={() => (chat.isGroup && onStartGroupCall ? onStartGroupCall() : onStartCall?.(true))}
              className="w-9 h-9 rounded-full hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center transition cursor-pointer"
              title={chat.isGroup ? 'Group Video Call' : 'Video call'}
            >
              <Video className="w-[20px] h-[20px] stroke-[1.8]" />
            </button>
            <button
              type="button"
              onClick={() => (chat.isGroup && onStartGroupCall ? onStartGroupCall() : onStartCall?.(false))}
              className="w-9 h-9 rounded-full hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center transition cursor-pointer"
              title={chat.isGroup ? 'Group Voice Call' : 'Voice call'}
            >
              <Phone className="w-[18.5px] h-[18.5px] stroke-[1.8]" />
            </button>
            <button
              type="button"
              onClick={() => setShowProfileEditModal(true)}
              className="w-8 h-9 rounded-full hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center transition cursor-pointer"
              title="Contact info, Save, Pin & Delete Chat"
            >
              <MoreVertical className="w-[19px] h-[19px] stroke-[2]" />
            </button>
          </div>
        </div>
      ) : (
        <div
          className={`shrink-0 px-3 ${
            showStatusBar ? 'pt-2.5 pb-2' : 'pt-[max(0.95rem,env(safe-area-inset-top))] pb-2'
          } flex items-center justify-between bg-[#f6f6f6]/90 dark:bg-[#0b141a]/90 border-b border-black/[0.04] dark:border-white/[0.06] backdrop-blur-md z-20`}
        >
          <div className="flex items-center gap-2.5 min-w-0 flex-1 mr-2">
            {/* Left Floating Circular Back Button */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onBack();
              }}
              className="w-10 h-10 rounded-full bg-white/95 dark:bg-[#202c33]/95 shadow-[0_2px_10px_rgba(0,0,0,0.08)] border border-black/5 dark:border-white/10 flex items-center justify-center text-[#111b21] dark:text-white hover:scale-105 active:scale-95 transition shrink-0"
              title="Back to Chats"
            >
              <ChevronLeft className="w-6 h-6 stroke-[2.2] -ml-0.5" />
            </button>

            {/* Clickable Contact Avatar + Name + tap for contact info */}
            <div
              onClick={() => setShowProfileEditModal(true)}
              className="flex items-center gap-2.5 min-w-0 cursor-pointer group flex-1 py-0.5"
              title="Tap to edit contact profile, picture & wallpaper"
            >
              {/* Contact Avatar strictly clipped inside circle */}
              <div className="relative w-9 h-9 rounded-full overflow-hidden shrink-0 shadow-2xs group-hover:scale-105 transition">
                {renderChatAvatar('w-9 h-9')}
              </div>

              {/* 2-Line Header matching image_a4eae26a.png */}
              <div className="min-w-0 flex-1">
                <h2 className="font-semibold text-[15.5px] leading-tight text-[#111b21] dark:text-white truncate group-hover:opacity-75 transition flex items-center gap-1.5">
                  <span className="truncate">{chat.name}</span>
                  {chat.isChannel && (
                    <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-purple-500/15 text-purple-600 dark:text-purple-300 shrink-0 uppercase">
                      Channel
                    </span>
                  )}
                </h2>
                <p className="text-[12px] leading-tight text-[#667781] dark:text-[#8696a0] truncate mt-0.5">
                  {chat.isChannel ? (
                    `${(chat.subscribersCount || 1240).toLocaleString()} subscribers · tap for channel info`
                  ) : chat.isGroup ? (
                    `${chat.groupMembers?.length || 4} members · tap for group info`
                  ) : chat.isOnline ? (
                    <span className="text-[#25d366] font-medium">online</span>
                  ) : (
                    chat.subtitle || 'tap for contact info'
                  )}
                </p>
              </div>
            </div>
          </div>

          {/* Right Floating Action Pill Capsule [Live | Video | Phone] */}
          <div className="flex items-center rounded-full bg-white/95 dark:bg-[#202c33]/95 shadow-[0_2px_10px_rgba(0,0,0,0.08)] border border-black/5 dark:border-white/10 px-1.5 py-1 gap-0.5 text-[#111b21] dark:text-white shrink-0">
            {chat.isChannel && !chat.isGroup && onStartLiveStream && (
              <button
                type="button"
                onClick={onStartLiveStream}
                className="w-9 h-8 rounded-full hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-500 flex items-center justify-center transition"
                title="Start Live Stream"
              >
                <Radio className="w-[18px] h-[18px] stroke-[2]" />
              </button>
            )}
            <button
              type="button"
              onClick={() => (chat.isGroup && onStartGroupCall ? onStartGroupCall() : onStartCall?.(true))}
              className="w-9 h-8 rounded-full hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center transition"
              title={chat.isGroup ? 'Group Video Call' : 'Video call'}
            >
              <Video className="w-[19px] h-[19px] stroke-[1.8]" />
            </button>
            <button
              type="button"
              onClick={() => (chat.isGroup && onStartGroupCall ? onStartGroupCall() : onStartCall?.(false))}
              className="w-9 h-8 rounded-full hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center transition"
              title={chat.isGroup ? 'Group Voice Call' : 'Voice call'}
            >
              <Phone className="w-[18px] h-[18px] stroke-[1.8]" />
            </button>
          </div>
        </div>
      )}

      {/* Messages Scroll Area */}
      <div className="flex-1 min-h-0 overflow-y-auto px-3.5 py-4 space-y-2 no-scrollbar relative z-10 select-none">
        {watermarkText && (
          <div className="pointer-events-none sticky top-1/2 -translate-y-1/2 z-30 flex items-center justify-center h-0 overflow-visible opacity-25 select-none">
            <span className="-rotate-12 text-xl sm:text-2xl font-black tracking-widest uppercase text-neutral-700 dark:text-neutral-200 px-4 py-1 border-2 border-current rounded-xl">
              {watermarkText}
            </span>
          </div>
        )}
        {chat.messages.map((msg) => {
          if (msg.dateDivider) {
            const dividerDisplay =
              !isAndroid && autoAbbreviateDivider
                ? abbreviateDateDividerText(msg.dateDivider, false)
                : msg.dateDivider;
            return (
              <div
                key={msg.id}
                onClick={() => handleMessageTap(msg)}
                className="flex justify-center my-3 cursor-pointer group"
                title="Tap to edit date divider"
              >
                <span className="bg-white/95 dark:bg-[#182229]/95 text-[#54656f] dark:text-[#8696a0] text-[11px] font-semibold px-3 py-1 rounded-lg shadow-2xs backdrop-blur-xs group-hover:text-[#25d366] transition">
                  {dividerDisplay}
                </span>
              </div>
            );
          }

          if (msg.sender === 'system') {
            const notice = msg.noticeType || 'encryption';
            if (notice === 'timer') {
              const splitIdx = msg.text.indexOf('Change timer');
              return (
                <div
                  key={msg.id}
                  onClick={() => handleMessageTap(msg)}
                  className="flex justify-center my-2 px-3 cursor-pointer"
                  title="Tap to edit notice"
                >
                  <div className="max-w-[92%] bg-white/95 dark:bg-[#182229]/95 text-[#54656f] dark:text-[#aebac1] text-[12px] leading-snug text-center px-3.5 py-2 rounded-xl shadow-2xs border border-black/[0.04] dark:border-white/[0.06]">
                    <History className="w-3.5 h-3.5 inline-block mr-1 -mt-0.5 opacity-80" />
                    {splitIdx >= 0 ? (
                      <>
                        {msg.text.slice(0, splitIdx)}
                        <span className="font-bold text-[#111b21] dark:text-white">Change timer</span>
                      </>
                    ) : (
                      msg.text
                    )}
                  </div>
                </div>
              );
            }
            if (notice === 'meta_business') {
              return (
                <div
                  key={msg.id}
                  onClick={() => handleMessageTap(msg)}
                  className="flex justify-center my-2 px-3 cursor-pointer"
                  title="Tap to edit notice"
                >
                  <div className="max-w-[92%] bg-[#d9fdd3]/95 dark:bg-[#0d332d]/95 text-[#146c43] dark:text-[#53bdeb] text-[12px] leading-snug text-center px-3.5 py-2 rounded-xl shadow-2xs">
                    {msg.text}
                  </div>
                </div>
              );
            }
            return (
              <div
                key={msg.id}
                onClick={() => handleMessageTap(msg)}
                className="flex justify-center my-2 px-3 cursor-pointer"
                title="Tap to edit notice"
              >
                <div className="max-w-[92%] bg-[#fff3c4]/95 dark:bg-[#182229]/95 text-[#54656f] dark:text-[#ffd279] text-[12px] leading-snug text-center px-3.5 py-2 rounded-xl shadow-2xs">
                  <Lock className="w-3 h-3 inline-block mr-1 -mt-0.5 opacity-85" />
                  {msg.text}
                </div>
              </div>
            );
          }

          const isMe = msg.sender === 'me';
          const showGroupSender = !isMe && chat.isGroup && Boolean(msg.senderName);
          const isAudioMsg = msg.attachment?.type === 'audio';

          return (
            <div
              key={msg.id}
              className={`flex items-end gap-2 group/msg relative ${isMe ? 'justify-end' : 'justify-start'}`}
            >
              {showGroupSender && msg.senderAvatar && (
                <img
                  src={msg.senderAvatar}
                  alt={msg.senderName}
                  className="w-6 h-6 rounded-full aspect-square object-cover shrink-0 mb-0.5 border border-black/10 dark:border-white/10"
                />
              )}

              {/* Message Bubble Container: TAPPING OPENS EDIT MODAL */}
              <div
                onClick={() => handleMessageTap(msg)}
                className="relative max-w-[85%] cursor-pointer group/bubble"
                title="Tap to edit message, change timestamp, or change sender side"
              >
                {isAudioMsg && !msg.isDeleted ? (
                  <div className="space-y-1">
                    {showGroupSender && (
                      <span className="block text-[11px] font-bold text-[#128c7e] dark:text-[#25d366] px-1 leading-tight">
                        {msg.senderName}
                      </span>
                    )}
                    {msg.replyTo && (
                      <div className="rounded-xl overflow-hidden bg-white/80 dark:bg-[#202c33]/90 border-l-[3.5px] border-[#06cf9c] dark:border-[#00a884] px-2.5 py-1.5 text-xs shadow-2xs">
                        <span className="font-bold text-[#2b5c1c] dark:text-[#53bdeb] block truncate text-[12px]">
                          {msg.replyTo.sender}
                        </span>
                        <span className="text-[#111b21]/80 dark:text-neutral-300 line-clamp-1 text-[11.5px]">
                          {msg.replyTo.text}
                        </span>
                      </div>
                    )}
                    <VoiceNoteBubble
                      id={String(msg.id)}
                      duration={
                        typeof msg.attachment?.duration === 'number'
                          ? `0:${String(msg.attachment.duration).padStart(2, '0')}`
                          : msg.attachment?.duration || '0:15'
                      }
                      spokenText={msg.text && !msg.text.startsWith('🎤') ? msg.text : 'Voice note'}
                      time={msg.time}
                      senderAvatar={isMe ? undefined : msg.senderAvatar || chat.avatarUrl}
                      senderName={isMe ? 'You' : msg.senderName || chat.name}
                      isMe={isMe}
                      isDarkSurface={Boolean(isDarkMode)}
                      variant="whatsapp"
                      statusNode={
                        isMe ? (() => {
                          const st = msg.status || chat.defaultDeliveryStatus || 'read';
                          if (st === 'read') return <CheckCheck className="w-3.5 h-3.5 text-[#34b7f1] stroke-[2.3]" />;
                          if (st === 'delivered') return <CheckCheck className="w-3.5 h-3.5 text-[#667781] dark:text-[#8696a0] stroke-[2.3]" />;
                          return <Check className="w-3.5 h-3.5 text-[#667781] dark:text-[#8696a0] stroke-[2.3]" />;
                        })() : undefined
                      }
                    />
                  </div>
                ) : (
                <div
                  className={`relative px-3.5 py-2 rounded-[18px] text-[15px] leading-[1.38] transition-all ${
                    isMe
                      ? 'bg-[#d9fdd3] dark:bg-[#005c4b] text-[#111b21] dark:text-[#e9edef] rounded-tr-[6px] shadow-[0_1px_0.5px_rgba(11,20,26,0.13)]'
                      : 'bg-white dark:bg-[#202c33] text-[#111b21] dark:text-[#e9edef] rounded-tl-[6px] shadow-[0_1px_0.5px_rgba(11,20,26,0.13)]'
                  }`}
                >
                  {showGroupSender && (
                    <span className="block text-[11px] font-bold text-[#128c7e] dark:text-[#25d366] mb-0.5 leading-tight">
                      {msg.senderName}
                    </span>
                  )}

                  {/* Reply / Quote Box matching image_c5e032d7.png */}
                  {msg.replyTo && (
                    <div className="mb-1.5 rounded-xl overflow-hidden bg-black/[0.045] dark:bg-black/25 border-l-[3.5px] border-[#06cf9c] dark:border-[#00a884] px-2.5 py-1.5 text-xs">
                      <span className="font-bold text-[#2b5c1c] dark:text-[#53bdeb] block truncate text-[12.5px]">
                        {msg.replyTo.sender}
                      </span>
                      <span className="text-[#111b21]/80 dark:text-neutral-300 line-clamp-2 mt-0.5 text-[12px] leading-snug">
                        {msg.replyTo.text}
                      </span>
                    </div>
                  )}

                  {/* Photo Attachment from phone or presets */}
                  {msg.attachment?.type === 'image' && (
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        setLightboxImage({ url: msg.attachment!.url, caption: msg.text });
                      }}
                      className="mb-1 rounded-xl overflow-hidden max-w-xs shadow-2xs relative cursor-zoom-in"
                    >
                      <img
                        src={msg.attachment.url}
                        alt="Photo"
                        className="w-full h-auto object-cover max-h-60 rounded-xl"
                      />
                      {isImagePlaceholderText(msg.text) && (
                        <div className="absolute bottom-1.5 right-2 bg-black/55 backdrop-blur-xs text-white px-2 py-0.5 rounded-full flex items-center gap-1 text-[10px] select-none font-medium">
                          {msg.isEdited && <span className="text-[9px] italic">Edited</span>}
                          <span>{msg.time}</span>
                          {isMe && (() => {
                            const st = msg.status || chat.defaultDeliveryStatus || 'read';
                            if (st === 'read') return <CheckCheck className="w-3 h-3 text-[#53bdeb] stroke-[2.5]" />;
                            if (st === 'delivered') return <CheckCheck className="w-3 h-3 text-white stroke-[2.5]" />;
                            return <Check className="w-3 h-3 text-white stroke-[2.5]" />;
                          })()}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Deleted message or Text Bubble with natural float-right timer */}
                  {msg.isDeleted ? (
                    <div className="flow-root text-neutral-500 dark:text-neutral-400 italic py-0.5 text-[14px]">
                      <span className="inline-flex items-center gap-1.5 align-middle">
                        <Ban className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                        <span>{msg.text}</span>
                      </span>
                      <span className="float-right ml-2.5 mt-1.5 inline-flex items-center gap-0.5 text-[11px] leading-none not-italic text-[#667781] dark:text-[#8696a0] select-none pointer-events-none">
                        <span>{msg.time}</span>
                      </span>
                    </div>
                  ) : msg.attachment?.type === 'image' && isImagePlaceholderText(msg.text) ? null : (
                    <div className="flow-root select-text font-normal text-[#111b21] dark:text-[#e9edef]">
                      <span className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                        {renderMessageTextWithLinks(msg.text)}
                      </span>
                      <span className="float-right ml-3 mt-1.5 -mb-0.5 inline-flex items-center gap-0.5 text-[11px] leading-none text-[#667781] dark:text-[#8696a0] select-none pointer-events-none whitespace-nowrap">
                        {chat.isChannel && (
                          <span className="inline-flex items-center gap-0.5 mr-1">
                            <Eye className="w-3 h-3" />
                            {(msg.viewsCount || 240).toLocaleString()}
                          </span>
                        )}
                        {msg.isEdited && (
                          <span className="text-[10.5px] font-normal mr-0.5">
                            Edited
                          </span>
                        )}
                        <span>{msg.time}</span>
                        {isMe && (() => {
                          const st = msg.status || chat.defaultDeliveryStatus || 'read';
                          return (
                            <span className="ml-0.5 inline-flex items-center">
                              {st === 'read' ? (
                                <CheckCheck className="w-3.5 h-3.5 text-[#34b7f1] stroke-[2.3]" />
                              ) : st === 'delivered' ? (
                                <CheckCheck className="w-3.5 h-3.5 text-[#667781] dark:text-[#8696a0] stroke-[2.3]" />
                              ) : (
                                <Check className="w-3.5 h-3.5 text-[#667781] dark:text-[#8696a0] stroke-[2.3]" />
                              )}
                            </span>
                          );
                        })()}
                      </span>
                    </div>
                  )}
                </div>
                )}

                {/* Quick Reply & Edit Pencil Icons on hover */}
                <div
                  className={`absolute top-1 ${isMe ? '-left-12' : '-right-12'} opacity-0 group-hover/msg:opacity-100 transition-opacity flex items-center gap-0.5`}
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setReplyingTo(getReplyTarget(msg));
                    }}
                    className="p-1 text-neutral-400 hover:text-[#25d366] cursor-pointer"
                    title="Reply to message"
                  >
                    <Reply className="w-3.5 h-3.5" />
                  </button>
                  <span className="p-1 text-neutral-400 hover:text-[#25d366]">
                    <Edit2 className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </div>
          );
        })}

        <div ref={messagesEndRef} />
      </div>

      {/* PLUS ACTION MENU DRAWER */}
      {showPlusMenu && (
        <div className="p-3 bg-white/95 dark:bg-neutral-900/95 border-t border-neutral-200 dark:border-neutral-800 animate-in slide-in-from-bottom-2 duration-150 z-30 shadow-lg">
          <div className="flex items-center justify-between mb-2 px-1">
            <span className="text-xs font-bold text-neutral-600 dark:text-neutral-300">
              WhatsApp Actions & Additions
            </span>
            <button
              onClick={() => setShowPlusMenu(false)}
              className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
            {/* 1. Add Chat Divider */}
            <button
              type="button"
              onClick={() => {
                setShowPlusMenu(false);
                setShowDividerModal(true);
              }}
              className="flex flex-col items-center justify-center p-2.5 bg-neutral-50 dark:bg-neutral-800 rounded-2xl border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 transition group"
            >
              <div className="w-9 h-9 rounded-xl bg-[#25d366]/15 text-[#128c7e] dark:text-[#25d366] flex items-center justify-center mb-1 group-hover:scale-105 transition">
                <Calendar className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-bold text-neutral-800 dark:text-neutral-200 text-center">
                Date Divider
              </span>
            </button>

            {/* 2. Send Photo from Device */}
            <button
              type="button"
              onClick={() => {
                setShowPlusMenu(false);
                fileInputRef.current?.click();
              }}
              className="flex flex-col items-center justify-center p-2.5 bg-neutral-50 dark:bg-neutral-800 rounded-2xl border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 transition group"
            >
              <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-[#0084fe] flex items-center justify-center mb-1 group-hover:scale-105 transition">
                <ImageIcon className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-bold text-neutral-800 dark:text-neutral-200 text-center">
                Send Photo
              </span>
            </button>

            {/* 3. Open User Profile & Wallpaper */}
            <button
              type="button"
              onClick={() => {
                setShowPlusMenu(false);
                setShowProfileEditModal(true);
              }}
              className="flex flex-col items-center justify-center p-2.5 bg-neutral-50 dark:bg-neutral-800 rounded-2xl border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 transition group"
            >
              <div className="w-9 h-9 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 flex items-center justify-center mb-1 group-hover:scale-105 transition">
                <Palette className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-bold text-neutral-800 dark:text-neutral-200 text-center">
                Profile & BG
              </span>
            </button>

            {/* 4. Flip Sender */}
            <button
              type="button"
              onClick={() => {
                setActiveSender(activeSender === 'me' ? 'other' : 'me');
                setShowPlusMenu(false);
              }}
              className="flex flex-col items-center justify-center p-2.5 bg-neutral-50 dark:bg-neutral-800 rounded-2xl border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 transition group"
            >
              <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center mb-1 group-hover:scale-105 transition">
                <ArrowLeftRight className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-bold text-neutral-800 dark:text-neutral-200 text-center">
                Flip Side
              </span>
            </button>

            {/* 5. AI Chat History */}
            {onOpenHistoryGenerator && (
              <button
                type="button"
                onClick={() => {
                  setShowPlusMenu(false);
                  onOpenHistoryGenerator();
                }}
                className="flex flex-col items-center justify-center p-2.5 bg-neutral-50 dark:bg-neutral-800 rounded-2xl border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 transition group"
              >
                <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center mb-1 group-hover:scale-105 transition">
                  <Sparkles className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-bold text-neutral-800 dark:text-neutral-200 text-center">
                  AI History
                </span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Replying To Banner */}
      {replyingTo && (
        <div className="shrink-0 px-3 py-1.5 bg-[#f6f6f6]/95 dark:bg-[#0b141a]/95 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-2 z-20">
          <div className="border-l-[3.5px] border-[#25d366] pl-2.5 py-0.5 rounded-r-lg bg-black/[0.04] dark:bg-white/[0.06] min-w-0 flex-1">
            <span className="text-[11px] font-bold text-[#128c7e] dark:text-[#25d366] block truncate">
              {replyingTo.sender}
            </span>
            <span className="text-xs text-neutral-700 dark:text-neutral-300 truncate block">
              {replyingTo.text}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setReplyingTo(null)}
            className="w-6 h-6 rounded-full hover:bg-black/10 dark:hover:bg-white/10 flex items-center justify-center text-neutral-500 shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Voice Note Recording Bar */}
      {isRecordingAudio ? (
        <div
          className={`shrink-0 px-3 pt-2 ${
            isAndroid ? 'pb-2' : 'pb-[max(0.65rem,env(safe-area-inset-bottom))]'
          } bg-red-50/95 dark:bg-red-950/80 border-t border-red-200 dark:border-red-900 flex items-center gap-3 z-20`}
        >
          <div className="flex items-center gap-2 flex-1">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping" />
            <span className="text-xs font-bold text-red-600 dark:text-red-300">
              Recording Voice Note 0:{String(audioTimer).padStart(2, '0')}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIsRecordingAudio(false)}
            className="px-3 py-1.5 rounded-full text-xs font-semibold text-neutral-600 dark:text-neutral-300 hover:bg-black/5"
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
                activeSender,
                { type: 'audio', url: 'voice-note', duration: dur },
                replyingTo || undefined
              );
              setReplyingTo(null);
            }}
            className="px-3.5 py-1.5 rounded-full bg-[#25d366] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <Square className="w-3 h-3 fill-current" />
            <span>Send</span>
          </button>
        </div>
      ) : isAndroid ? (
        /* WhatsApp Android Bottom Composer matching image_778978d4.png & image_5ba9f740.png */
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-full overflow-hidden shrink-0 px-2 pt-1.5 pb-[max(0.65rem,env(safe-area-inset-bottom))] flex items-center gap-1.5 sm:gap-2 relative z-20"
        >
          <div className="flex-1 min-w-0 overflow-hidden min-h-[44px] flex items-center bg-white dark:bg-[#202c33] rounded-full px-2.5 sm:px-3 shadow-xs border border-black/[0.04] dark:border-white/[0.06] gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setInputText((prev) => prev + ' 😊')}
              className="text-[#54656f] dark:text-[#8696a0] hover:text-[#111b21] dark:hover:text-white shrink-0 cursor-pointer"
              title="Emoji / Stickers"
            >
              <Smile className="w-[21px] h-[21px] stroke-[1.8]" />
            </button>
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Message"
              className="flex-1 bg-transparent outline-none text-[16px] text-[#111b21] dark:text-white placeholder-[#667781] dark:placeholder-[#8696a0] min-w-0 w-full"
            />
            <button
              type="button"
              onClick={() => setShowPlusMenu(!showPlusMenu)}
              className={`shrink-0 p-1 rounded-full transition cursor-pointer ${
                showPlusMenu
                  ? 'text-[#1dab61] bg-[#1dab61]/10'
                  : 'text-[#54656f] dark:text-[#8696a0] hover:text-[#111b21] dark:hover:text-white'
              }`}
              title="Actions, Divider, Photo, Profile & AI History"
            >
              <Paperclip className="w-[19px] h-[19px] stroke-[1.9] -rotate-45" />
            </button>
            {!inputText.trim() && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-[#54656f] dark:text-[#8696a0] hover:text-[#111b21] dark:hover:text-white shrink-0 p-1 cursor-pointer"
                title="Upload photo from phone"
              >
                <Camera className="w-[20px] h-[20px] stroke-[1.8]" />
              </button>
            )}
          </div>

          {inputText.trim() ? (
            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 relative z-10">
              <button
                type="button"
                onClick={() => {
                  onSendMessage(inputText.trim(), 'other', undefined, replyingTo || undefined);
                  setInputText('');
                  setReplyingTo(null);
                }}
                className="h-10 max-w-[72px] sm:max-w-[96px] px-2 sm:px-2.5 rounded-full bg-white hover:bg-neutral-100 dark:bg-[#202c33] dark:hover:bg-neutral-700 text-[#111b21] dark:text-neutral-100 border border-black/15 dark:border-white/15 flex items-center gap-1 text-[11px] font-bold transition shadow-xs cursor-pointer shrink-0 whitespace-nowrap"
                title={`Send to Left Side (${chat.name})`}
              >
                <span className="shrink-0">◀</span>
                <span className="truncate">{chat.name.split(' ')[0]}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onSendMessage(inputText.trim(), 'me', undefined, replyingTo || undefined);
                  setInputText('');
                  setReplyingTo(null);
                }}
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#1dab61] hover:bg-[#178f50] text-white flex items-center justify-center shadow-sm cursor-pointer active:scale-95 transition shrink-0"
                title="Send Message"
              >
                <Send className="w-4.5 h-4.5 fill-current ml-0.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setIsRecordingAudio(true)}
              className="w-11 h-11 rounded-full bg-[#1dab61] hover:bg-[#178f50] text-white flex items-center justify-center shadow-sm shrink-0 cursor-pointer active:scale-95 transition relative z-10"
              title="Record Voice Note"
            >
              <Mic className="w-[21px] h-[21px] stroke-[2]" />
            </button>
          )}
        </form>
      ) : (
        /* Bottom Composer pinned at bottom matching image_a4eae26a.png */
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-full overflow-hidden shrink-0 px-2.5 sm:px-3 pt-2 pb-[max(0.65rem,env(safe-area-inset-bottom))] bg-[#f6f6f6]/92 dark:bg-[#0b141a]/92 border-t border-black/[0.04] dark:border-white/[0.06] backdrop-blur-md flex items-center gap-1.5 sm:gap-2.5 relative z-20"
        >
          <button
            type="button"
            onClick={() => setShowPlusMenu(!showPlusMenu)}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition shrink-0 ${
              showPlusMenu
                ? 'bg-[#25d366] text-white'
                : 'text-[#111b21] dark:text-white hover:bg-black/5 dark:hover:bg-white/10'
            }`}
            title="Add attachment / divider"
          >
            <Plus className="w-6 h-6 stroke-[1.9]" />
          </button>

          <div className="flex-1 min-w-0 overflow-hidden h-9 flex items-center bg-white dark:bg-[#2a3942] rounded-full px-3 shadow-[0_1px_1.5px_rgba(0,0,0,0.03)] border border-black/[0.08] dark:border-white/10">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              className="flex-1 min-w-0 w-full bg-transparent outline-none text-[15px] text-[#111b21] dark:text-white placeholder-neutral-400 font-normal"
            />
            <button
              type="button"
              onClick={() => setInputText((prev) => prev + ' 👍')}
              className="text-[#111b21] dark:text-neutral-200 hover:opacity-70 ml-1.5 shrink-0 flex items-center justify-center"
              title="Stickers"
            >
              <img
                src="/assets/aistudio/image_3ea510f4.png"
                alt="Stickers"
                className="w-[21px] h-[21px] object-contain mix-blend-multiply dark:invert dark:mix-blend-screen pointer-events-none select-none"
              />
            </button>
          </div>

          {!inputText.trim() && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="text-[#111b21] dark:text-white hover:opacity-75 p-1 shrink-0"
              title="Upload photo from phone"
            >
              <Camera className="w-[22px] h-[22px] stroke-[1.8]" />
            </button>
          )}

          {inputText.trim() ? (
            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 relative z-10 animate-in fade-in zoom-in-95 duration-150">
              <button
                type="button"
                onClick={() => {
                  onSendMessage(inputText.trim(), 'other', undefined, replyingTo || undefined);
                  setInputText('');
                  setReplyingTo(null);
                }}
                className="h-9 max-w-[72px] sm:max-w-[96px] px-2.5 rounded-full bg-white hover:bg-neutral-100 dark:bg-[#202c33] dark:hover:bg-neutral-700 text-[#111b21] dark:text-neutral-100 border border-black/15 dark:border-white/15 flex items-center gap-1 text-xs font-bold transition shadow-xs cursor-pointer active:scale-95 shrink-0 whitespace-nowrap"
                title={`Send to Left Side (${chat.name})`}
              >
                <span className="text-[11px] text-neutral-500 shrink-0">◀</span>
                <span className="truncate">{chat.name.split(' ')[0]}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onSendMessage(inputText.trim(), 'me', undefined, replyingTo || undefined);
                  setInputText('');
                  setReplyingTo(null);
                }}
                className="h-9 px-3 rounded-full bg-[#25d366] hover:bg-[#128c7e] text-white flex items-center gap-1 text-xs font-bold transition shadow-xs cursor-pointer active:scale-95 shrink-0 whitespace-nowrap"
                title="Send to Right Side (You)"
              >
                <span>You</span>
                <Send className="w-3.5 h-3.5 fill-current shrink-0" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setIsRecordingAudio(true)}
              className="w-9 h-9 rounded-full bg-[#111b21] dark:bg-white text-white dark:text-[#111b21] flex items-center justify-center hover:opacity-85 transition shrink-0 shadow-xs cursor-pointer relative z-10"
              title="Record Voice Note"
            >
              <Mic className="w-[18px] h-[18px] stroke-[2]" />
            </button>
          )}
        </form>
      )}

      {/* ================= MODAL 1: TAP TO EDIT MESSAGE ================= */}
      {selectedMessageForEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150 overflow-y-auto overscroll-contain">
          <div className="w-full max-w-sm max-h-[88dvh] overflow-y-auto overscroll-contain touch-pan-y no-scrollbar bg-white dark:bg-neutral-900 rounded-3xl shadow-2xl border border-neutral-200 dark:border-neutral-800 flex flex-col">
            <div className="px-5 py-3.5 border-b border-neutral-100 dark:border-neutral-800 flex items-center justify-between">
              <h3 className="font-bold text-base text-neutral-900 dark:text-white flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-[#25d366]" />
                <span>Edit Message Details</span>
              </h3>
              <button
                type="button"
                onClick={() => setSelectedMessageForEdit(null)}
                className="w-7 h-7 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-500 hover:text-black dark:hover:text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveMessageEdit} className="p-5 space-y-4">
              {/* Message Text / Caption */}
              <div>
                <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                  {editMsgAttachment?.type === 'image' ? 'Image Caption (optional)' : 'Message Text'}
                </label>
                <textarea
                  value={editMsgText}
                  onChange={(e) => setEditMsgText(e.target.value)}
                  rows={3}
                  placeholder={editMsgAttachment?.type === 'image' ? 'Add caption or leave blank for photo-only' : 'Enter message text...'}
                  className="w-full px-3 py-2 bg-neutral-100 dark:bg-neutral-800 rounded-xl text-sm text-neutral-900 dark:text-white border border-neutral-300 dark:border-neutral-700 outline-none focus:ring-2 focus:ring-[#25d366]"
                />
              </div>

              {/* Convert Message <-> Image */}
              <div className="p-3 rounded-2xl bg-neutral-50 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-neutral-700 dark:text-neutral-200 flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-[#25d366]" />
                    <span>Message Photo / Media</span>
                  </span>
                  <span className="text-[10px] font-semibold text-neutral-500">
                    {editMsgAttachment?.type === 'image' ? 'Image Message' : 'Text Message'}
                  </span>
                </div>
                <input
                  ref={editPhotoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleEditAttachmentUpload}
                  className="hidden"
                />
                {editMsgAttachment?.type === 'image' ? (
                  <div className="space-y-2">
                    <img
                      src={editMsgAttachment.url}
                      alt="Message attachment"
                      className="w-full max-h-36 object-cover rounded-xl border border-black/10 dark:border-white/10"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => editPhotoInputRef.current?.click()}
                        className="py-1.5 px-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5 text-[#25d366]" />
                        <span>Replace Photo</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditMsgAttachment(undefined);
                          if (isImagePlaceholderText(editMsgText)) setEditMsgText('');
                        }}
                        className="py-1.5 px-2.5 rounded-xl bg-red-500/10 text-red-500 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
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
                    className="w-full py-2 px-3 rounded-xl bg-white dark:bg-neutral-900 border border-dashed border-neutral-300 dark:border-neutral-600 text-xs font-bold text-[#128c7e] dark:text-[#25d366] flex items-center justify-center gap-1.5 hover:border-[#25d366] transition cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Convert to Image (Upload Photo)</span>
                  </button>
                )}
              </div>

              {/* SENDER SIDE TOGGLE */}
              <div>
                <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Sender Side
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setEditMsgSender('me')}
                    className={`py-2 px-3 rounded-xl border-2 text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                      editMsgSender === 'me'
                        ? 'border-[#25d366] bg-emerald-50 dark:bg-emerald-950/40 text-[#128c7e] dark:text-[#25d366]'
                        : 'border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400'
                    }`}
                  >
                    <span>Me (Right / Green)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setEditMsgSender('other')}
                    className={`py-2 px-3 rounded-xl border-2 text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                      editMsgSender !== 'me'
                        ? 'border-neutral-900 dark:border-white bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-white'
                        : 'border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400'
                    }`}
                  >
                    <span>{chat.name.split(' ')[0]} (Left / White)</span>
                  </button>
                </div>
              </div>

              {/* TIME / TIMESTAMP */}
              <div>
                <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                  Timestamp / Time
                </label>
                <div className="flex gap-2">
                  <div className="flex-1 flex items-center bg-neutral-100 dark:bg-neutral-800 rounded-xl px-3 py-1.5 border border-neutral-300 dark:border-neutral-700">
                    <Clock className="w-4 h-4 text-neutral-400 mr-2 shrink-0" />
                    <input
                      type="text"
                      value={editMsgTime}
                      onChange={(e) => setEditMsgTime(e.target.value)}
                      placeholder="e.g. 8:20 AM"
                      className="w-full bg-transparent outline-none text-xs text-neutral-900 dark:text-white"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 mt-2">
                  {['Just now', '8:20 AM', '9:17 PM', 'Yesterday 10:30 PM', '7/24/26 8:20 AM'].map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setEditMsgTime(t)}
                      className="text-[10px] bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 px-2 py-0.5 rounded-md font-medium text-neutral-600 dark:text-neutral-300"
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {/* Status and Edited Flags */}
              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-neutral-700 dark:text-neutral-300">
                  <input
                    type="checkbox"
                    checked={editMsgIsEdited}
                    onChange={(e) => setEditMsgIsEdited(e.target.checked)}
                    className="w-4 h-4 accent-[#25d366] rounded-sm"
                  />
                  <span>Show "(edited)"</span>
                </label>

                {editMsgSender === 'me' && (
                  <select
                    value={editMsgStatus}
                    onChange={(e: any) => setEditMsgStatus(e.target.value)}
                    className="text-xs bg-neutral-100 dark:bg-neutral-800 px-2 py-1 rounded-lg border border-neutral-300 dark:border-neutral-700 outline-none"
                  >
                    <option value="sent">Sent (✓)</option>
                    <option value="delivered">Delivered (✓✓)</option>
                    <option value="read">Read (✓✓ Blue)</option>
                  </select>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setReplyingTo(getReplyTarget(selectedMessageForEdit));
                  setSelectedMessageForEdit(null);
                }}
                className="w-full py-2 px-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-[#128c7e] dark:text-[#25d366] text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-emerald-100 dark:hover:bg-emerald-950/60 transition cursor-pointer"
              >
                <Reply className="w-3.5 h-3.5" />
                <span>Reply to this Message</span>
              </button>

              {/* Action Buttons */}
              <div className="flex gap-2 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={handleDeleteCurrentMessage}
                  className="p-2.5 rounded-xl border border-red-200 dark:border-red-900 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition flex items-center justify-center"
                  title="Delete message"
                >
                  <Trash2 className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedMessageForEdit(null)}
                  className="flex-1 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="flex-1 py-2 bg-[#25d366] hover:bg-[#128c7e] text-white rounded-xl text-xs font-bold transition shadow-xs flex items-center justify-center gap-1"
                >
                  <Check className="w-4 h-4 stroke-[3]" />
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 2: ADD CHAT DIVIDER ================= */}
      {showDividerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150 overflow-y-auto overscroll-contain">
          <div className="w-full max-w-sm max-h-[88dvh] overflow-y-auto overscroll-contain touch-pan-y no-scrollbar bg-white dark:bg-neutral-900 rounded-3xl shadow-2xl border border-neutral-200 dark:border-neutral-800 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800 pb-2">
              <h3 className="font-bold text-base text-neutral-900 dark:text-white flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#25d366]" />
                <span>Add Date Divider</span>
              </h3>
              <button
                onClick={() => setShowDividerModal(false)}
                className="w-7 h-7 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-500 hover:text-black dark:hover:text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddDividerSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                  Divider Text
                </label>
                <input
                  type="text"
                  value={dividerInputText}
                  onChange={(e) => setDividerInputText(e.target.value)}
                  placeholder="e.g. TODAY, JULY 24, 2026"
                  className="w-full px-3 py-2 bg-neutral-100 dark:bg-neutral-800 rounded-xl text-sm font-semibold border border-neutral-300 dark:border-neutral-700 outline-none focus:ring-2 focus:ring-[#25d366]"
                />
              </div>

              {/* Presets */}
              <div className="flex flex-wrap gap-1.5">
                {(!isAndroid && autoAbbreviateDivider
                  ? ['Today', 'Yesterday', 'Mar 10, 2026', 'Oct 27, 2026', 'Nov 16, 2026']
                  : ['TODAY', 'YESTERDAY', 'JULY 24, 2026', 'SEPTEMBER 25, 2026', 'NOVEMBER 8, 2026']
                ).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setDividerInputText(preset)}
                    className="text-[11px] font-semibold bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 px-2.5 py-1 rounded-lg text-neutral-700 dark:text-neutral-300 transition"
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowDividerModal(false)}
                  className="flex-1 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-[#25d366] hover:bg-[#128c7e] text-white rounded-xl text-xs font-bold transition shadow-xs"
                >
                  Insert Divider
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 2B: EDIT EXISTING CHAT DIVIDER ================= */}
      {selectedDividerForEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150 overflow-y-auto overscroll-contain">
          <div className="w-full max-w-sm max-h-[88dvh] overflow-y-auto overscroll-contain touch-pan-y no-scrollbar bg-white dark:bg-neutral-900 rounded-3xl shadow-2xl border border-neutral-200 dark:border-neutral-800 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800 pb-2">
              <h3 className="font-bold text-base text-neutral-900 dark:text-white flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#25d366]" />
                <span>Edit Date Divider</span>
              </h3>
              <button
                onClick={() => setSelectedDividerForEdit(null)}
                className="w-7 h-7 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-500 hover:text-black dark:hover:text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveDividerEdit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                  Divider Text
                </label>
                <input
                  type="text"
                  value={dividerEditText}
                  onChange={(e) => setDividerEditText(e.target.value)}
                  placeholder="e.g. TODAY, JULY 24, 2026"
                  className="w-full px-3 py-2 bg-neutral-100 dark:bg-neutral-800 rounded-xl text-sm font-semibold border border-neutral-300 dark:border-neutral-700 outline-none focus:ring-2 focus:ring-[#25d366]"
                />
              </div>

              {/* Presets */}
              <div className="flex flex-wrap gap-1.5">
                {['TODAY', 'YESTERDAY', 'JULY 24, 2026', 'SEPTEMBER 25, 2026', 'NOVEMBER 8, 2026'].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setDividerEditText(preset)}
                    className="text-[11px] font-semibold bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 px-2.5 py-1 rounded-lg text-neutral-700 dark:text-neutral-300 transition"
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleDeleteDivider}
                  className="p-2.5 rounded-xl border border-red-200 dark:border-red-900 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition flex items-center justify-center"
                  title="Delete divider"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDividerForEdit(null)}
                  className="flex-1 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-[#25d366] hover:bg-[#128c7e] text-white rounded-xl text-xs font-bold transition shadow-xs"
                >
                  Save Divider
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 3: SEND PHOTO FROM DEVICE & PICK SENDER ================= */}
      {showPhotoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150 overflow-y-auto overscroll-contain">
          <div className="w-full max-w-sm max-h-[88dvh] overflow-y-auto overscroll-contain touch-pan-y no-scrollbar bg-white dark:bg-neutral-900 rounded-3xl shadow-2xl border border-neutral-200 dark:border-neutral-800 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800 pb-2">
              <h3 className="font-bold text-base text-neutral-900 dark:text-white flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-[#25d366]" />
                <span>Send Photo</span>
              </h3>
              <button
                onClick={() => setShowPhotoModal(false)}
                className="w-7 h-7 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-500 hover:text-black dark:hover:text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              {photoUrl ? (
                <div className="relative rounded-2xl overflow-hidden border border-neutral-200 dark:border-neutral-700 max-h-48">
                  <img src={photoUrl} alt="Preview" className="w-full h-44 object-cover" />
                  <button
                    type="button"
                    onClick={() => setPhotoUrl('')}
                    className="absolute top-2 right-2 bg-black/60 text-white p-1 rounded-full hover:bg-black"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <label className="w-full h-32 flex flex-col items-center justify-center gap-2 border-2 border-dashed border-neutral-300 dark:border-neutral-700 hover:border-[#25d366] rounded-2xl cursor-pointer bg-neutral-50 dark:bg-neutral-800/50 transition">
                  <Upload className="w-6 h-6 text-[#25d366]" />
                  <span className="text-xs font-semibold text-neutral-600 dark:text-neutral-400">
                    Click to upload photo from phone
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoFileUpload}
                    className="hidden"
                  />
                </label>
              )}

              {/* Sample Photo Presets */}
              <div>
                <span className="text-[11px] font-bold text-neutral-500 block mb-1">
                  Or pick a sample photo:
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {SAMPLE_PHOTOS.map((src, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setPhotoUrl(src)}
                      className={`rounded-xl overflow-hidden border-2 transition ${
                        photoUrl === src ? 'border-[#25d366] scale-105' : 'border-transparent'
                      }`}
                    >
                      <img src={src} alt="sample" className="w-full h-12 object-cover" />
                    </button>
                  ))}
                </div>
              </div>

              {/* SELECT SENDER SIDE FOR PHOTO */}
              <div>
                <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                  Select Sender Side:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPhotoSender('me')}
                    className={`py-2 px-3 rounded-xl border-2 text-xs font-bold transition ${
                      photoSender === 'me'
                        ? 'border-[#25d366] bg-emerald-50 dark:bg-emerald-950/40 text-[#128c7e] dark:text-[#25d366]'
                        : 'border-neutral-200 dark:border-neutral-700 text-neutral-600'
                    }`}
                  >
                    Send as Me (Right)
                  </button>

                  <button
                    type="button"
                    onClick={() => setPhotoSender('other')}
                    className={`py-2 px-3 rounded-xl border-2 text-xs font-bold transition ${
                      photoSender !== 'me'
                        ? 'border-neutral-900 dark:border-white bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-white'
                        : 'border-neutral-200 dark:border-neutral-700 text-neutral-600'
                    }`}
                  >
                    Send as {chat.name.split(' ')[0]} (Left)
                  </button>
                </div>
              </div>

              <div>
                <input
                  type="text"
                  placeholder="Add an optional caption..."
                  value={photoCaption}
                  onChange={(e) => setPhotoCaption(e.target.value)}
                  className="w-full px-3 py-2 bg-neutral-100 dark:bg-neutral-800 rounded-xl text-xs outline-none border border-neutral-300 dark:border-neutral-700 text-neutral-900 dark:text-white"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPhotoModal(false)}
                  className="flex-1 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!photoUrl}
                  onClick={handleConfirmSendPhoto}
                  className="flex-1 py-2 bg-[#25d366] hover:bg-[#128c7e] disabled:opacity-50 text-white rounded-xl text-xs font-bold transition shadow-xs"
                >
                  Send Photo
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL 4: EDIT USER PROFILE & NAME ================= */}
      {showProfileEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150 overflow-y-auto overscroll-contain">
          <div className="w-full max-w-sm max-h-[90dvh] bg-white dark:bg-neutral-900 rounded-3xl shadow-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden flex flex-col">
            <div className="shrink-0 px-5 pt-3.5 pb-3 border-b border-neutral-100 dark:border-neutral-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-base text-neutral-900 dark:text-white flex items-center gap-2">
                  <Edit2 className="w-4 h-4 text-[#25d366]" />
                  <span>Edit User Profile &amp; Functions</span>
                </h3>
                <button
                  onClick={() => setShowProfileEditModal(false)}
                  className="w-7 h-7 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-500 hover:text-black dark:hover:text-white flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ProfileTwoSideSwitcher
                activeSide={profileModalSide}
                onChangeSide={setProfileModalSide}
                accentHex="#25d366"
              />
              <input
                ref={profileAvatarInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarFileUpload}
                className="hidden"
              />
              <input
                ref={profileWallpaperInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
            </div>

            {profileModalSide === 'functions' ? (
              <div className="p-5 flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y no-scrollbar space-y-3">
                <ChatProfileFunctionsTable
                  accentHex="#25d366"
                  onOpenSmartCreator={
                    onOpenSmartCreator
                      ? () => {
                          setShowProfileEditModal(false);
                          onOpenSmartCreator();
                        }
                      : undefined
                  }
                  onChangePhoto={() => profileAvatarInputRef.current?.click()}
                  onAddDateDivider={() => {
                    setShowProfileEditModal(false);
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
                  showAbbreviateDivider={!isAndroid && Boolean(onToggleAutoAbbreviateDivider)}
                  autoAbbreviateDivider={autoAbbreviateDivider}
                  onToggleAutoAbbreviateDivider={onToggleAutoAbbreviateDivider}
                  sendingAs={activeSender}
                  contactName={chat.name.split(' ')[0] || 'Contact'}
                  onToggleSendingAs={() => setActiveSender((prev) => (prev === 'me' ? 'other' : 'me'))}
                  isPinned={Boolean(chat.isPinned)}
                  onTogglePin={
                    onUpdateChat
                      ? () => {
                          onUpdateChat({ isPinned: !chat.isPinned });
                          showToast(chat.isPinned ? 'Unpinned chat' : 'Pinned chat to top', '📌');
                        }
                      : undefined
                  }
                  hasWallpaper={isCustomWallpaper}
                  onChangeWallpaper={() => profileWallpaperInputRef.current?.click()}
                  onResetWallpaper={
                    isCustomWallpaper
                      ? () => {
                          onUpdateChat?.({ wallpaper: 'default' });
                          showToast('Chat wallpaper reset', '🎨');
                        }
                      : undefined
                  }
                  onStartAudioCall={onStartCall ? () => { setShowProfileEditModal(false); onStartCall(false); } : undefined}
                  onStartVideoCall={onStartCall ? () => { setShowProfileEditModal(false); onStartCall(true); } : undefined}
                  onSaveChat={onSaveChat}
                  onDeleteChat={onDeleteChat}
                />
              </div>
            ) : (
            <form onSubmit={handleSaveProfile} className="p-5 space-y-4 flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y no-scrollbar">
              <div className="flex flex-col items-center">
                <div className="relative group">
                  <div className="w-20 h-20 rounded-full overflow-hidden shadow-md border-2 border-white dark:border-neutral-800 flex items-center justify-center">
                    {editAvatarUrl ? (
                      <img
                        src={editAvatarUrl}
                        alt={editName}
                        className="w-full h-full rounded-full object-cover block"
                      />
                    ) : editAvatarType === 'whatsapp' ? (
                      <div className="w-full h-full rounded-full bg-[#25d366] flex items-center justify-center">
                        <svg className="w-10 h-10 fill-white" viewBox="0 0 24 24">
                          <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.711 2.598 2.669-.699c.969.529 1.764.78 2.791.78 3.181 0 5.767-2.586 5.768-5.766 0-3.18-2.586-5.766-5.768-5.766zm9.969 5.766c0 5.485-4.457 9.943-9.969 9.943-1.69 0-3.32-.43-4.78-1.229l-5.251 1.348 1.405-5.118c-.899-1.528-1.374-3.267-1.374-4.944 0-5.485 4.457-9.938 9.969-9.938s10 4.453 10 9.938z" />
                        </svg>
                      </div>
                    ) : editAvatarType === 'facebook' ? (
                      <div className="w-full h-full rounded-full bg-[#1877f2] flex items-center justify-center">
                        <svg className="w-10 h-10 fill-white" viewBox="0 0 24 24">
                          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                        </svg>
                      </div>
                    ) : (
                      <div
                        className="w-full h-full rounded-full flex items-center justify-center"
                        style={{ backgroundColor: editAvatarColor }}
                      >
                        <UserIcon className="w-10 h-10 text-[#2b7a37] fill-[#2b7a37]" />
                      </div>
                    )}
                  </div>

                  <label
                    htmlFor="avatar-upload"
                    className="absolute -bottom-1 -right-1 bg-[#25d366] text-white p-1.5 rounded-full shadow-md cursor-pointer hover:bg-[#128c7e] transition"
                    title="Upload profile photo"
                  >
                    <Upload className="w-4 h-4" />
                    <input
                      id="avatar-upload"
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>
                <span className="text-xs text-neutral-500 mt-2">
                  Upload file or pick avatar below
                </span>
                <div className="flex items-center gap-2 mt-2.5 flex-wrap justify-center">
                  {onSaveChat && (
                    <button
                      type="button"
                      onClick={() => onSaveChat()}
                      className="px-3 py-1 rounded-xl bg-[#25d366]/15 hover:bg-[#25d366]/25 text-[#128c7e] dark:text-[#25d366] border border-[#25d366]/35 text-xs font-bold flex items-center gap-1 transition cursor-pointer"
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
                      className={`px-3 py-1 rounded-xl text-xs font-bold flex items-center gap-1 border transition cursor-pointer ${
                        chat.isPinned
                          ? 'bg-[#25d366]/15 border-[#25d366]/40 text-[#128c7e] dark:text-[#25d366]'
                          : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200'
                      }`}
                    >
                      <Pin className="w-3.5 h-3.5" />
                      <span>{chat.isPinned ? 'Pinned' : 'Pin Chat'}</span>
                    </button>
                  )}
                  {onDeleteChat && (
                    <button
                      type="button"
                      onClick={() => onDeleteChat()}
                      className="px-3 py-1 rounded-xl bg-red-500/12 hover:bg-red-500/20 text-red-600 dark:text-red-400 text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Chat</span>
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                  Contact / User Name
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Enter name"
                  className="w-full px-3.5 py-2 bg-neutral-100 dark:bg-neutral-800 rounded-xl text-sm font-semibold text-neutral-900 dark:text-white border border-neutral-200 dark:border-neutral-700 outline-none focus:ring-2 focus:ring-[#25d366]"
                />
              </div>

              {/* User Online Status & Chat Delivery Status */}
              <div className="p-3 rounded-2xl bg-neutral-50 dark:bg-neutral-800/80 border border-neutral-200/90 dark:border-neutral-700/80 space-y-2.5 text-left">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-neutral-900 dark:text-white block">
                      User Online Status
                    </span>
                    <span className="text-[11px] text-neutral-500">
                      {editIsOnline ? 'Shown as online in header' : editSubtitle || 'tap for contact info'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditIsOnline(!editIsOnline)}
                    className={`px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
                      editIsOnline
                        ? 'bg-[#25d366] text-white'
                        : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-200'
                    }`}
                  >
                    {editIsOnline ? 'Online' : 'Offline'}
                  </button>
                </div>

                {!editIsOnline && (
                  <input
                    type="text"
                    value={editSubtitle}
                    onChange={(e) => setEditSubtitle(e.target.value)}
                    placeholder="last seen today at 2:15 PM or tap for contact info"
                    className="w-full px-3 py-1.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-xs outline-none"
                  />
                )}

                <div className="space-y-1.5 pt-1 border-t border-neutral-200/70 dark:border-neutral-700/70">
                  <span className="text-xs font-bold text-neutral-800 dark:text-neutral-200 block">
                    Chat Delivery Status
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'sent', label: 'Sent ✓' },
                        { id: 'delivered', label: 'Delivered ✓✓' },
                        { id: 'read', label: 'Read ✓✓' }
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setEditDefaultDelivery(opt.id)}
                        className={`py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                          editDefaultDelivery === opt.id
                            ? opt.id === 'read'
                              ? 'bg-[#34b7f1] border-[#34b7f1] text-white'
                              : 'bg-[#25d366] border-[#25d366] text-white'
                            : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Auto-Create Chat Divider Toggle */}
                <div className="flex items-center justify-between pt-2 border-t border-neutral-200/70 dark:border-neutral-700/70">
                  <div>
                    <span className="text-xs font-bold text-neutral-900 dark:text-white block">
                      Auto-Create Date Divider
                    </span>
                    <span className="text-[10px] text-neutral-500">
                      Automatically inserts Today divider when sending
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !chat.autoCreateDivider;
                      onUpdateChat?.({ autoCreateDivider: next });
                      showToast(next ? 'Auto-create divider enabled' : 'Auto-create divider off', '📅');
                    }}
                    className={`px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
                      chat.autoCreateDivider
                        ? 'bg-[#25d366] text-white'
                        : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-200'
                    }`}
                  >
                    {chat.autoCreateDivider ? 'On' : 'Off'}
                  </button>
                </div>
              </div>

              {/* Avatar Presets Selection */}
              <div>
                <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Preset Profile Images
                </label>
                <div className="grid grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditAvatarUrl(AVATARS.rec1);
                      setEditAvatarType('user');
                    }}
                    className={`p-1 rounded-xl border-2 transition ${
                      editAvatarUrl === AVATARS.rec1
                        ? 'border-[#25d366] scale-105'
                        : 'border-transparent hover:border-neutral-300'
                    }`}
                  >
                    <img
                      src={AVATARS.rec1}
                      alt="Alvin"
                      className="w-10 h-10 rounded-full object-cover mx-auto"
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setEditAvatarUrl(AVATARS.rberto);
                      setEditAvatarType('user');
                    }}
                    className={`p-1 rounded-xl border-2 transition ${
                      editAvatarUrl === AVATARS.rberto
                        ? 'border-[#25d366] scale-105'
                        : 'border-transparent hover:border-neutral-300'
                    }`}
                  >
                    <img
                      src={AVATARS.rberto}
                      alt="Roberto"
                      className="w-10 h-10 rounded-full object-cover mx-auto"
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setEditAvatarUrl('');
                      setEditAvatarType('whatsapp');
                    }}
                    className={`p-1 rounded-xl border-2 transition ${
                      editAvatarType === 'whatsapp' && !editAvatarUrl
                        ? 'border-[#25d366] scale-105'
                        : 'border-transparent hover:border-neutral-300'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-full bg-[#25d366] flex items-center justify-center mx-auto text-white text-xs">
                      WA
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setEditAvatarUrl('');
                      setEditAvatarType('facebook');
                    }}
                    className={`p-1 rounded-xl border-2 transition ${
                      editAvatarType === 'facebook' && !editAvatarUrl
                        ? 'border-[#25d366] scale-105'
                        : 'border-transparent hover:border-neutral-300'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-full bg-[#1877f2] flex items-center justify-center mx-auto text-white text-xs font-bold">
                      f
                    </div>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                  Or Paste Profile Image URL
                </label>
                <input
                  type="text"
                  value={editAvatarUrl}
                  onChange={(e) => {
                    setEditAvatarUrl(e.target.value);
                    if (e.target.value.trim()) setEditAvatarType('user');
                  }}
                  placeholder="https://example.com/avatar.jpg"
                  className="w-full px-3 py-1.5 bg-neutral-100 dark:bg-neutral-800 rounded-xl text-xs text-neutral-900 dark:text-white border border-neutral-200 dark:border-neutral-700 outline-none"
                />
              </div>

              {/* ================= ACTIVE GROUP DISCUSSIONS (ONLY SHOWN INSIDE CREATED GROUPS) ================= */}
              {chat.isGroup && (
                <div className="p-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-800/80 border border-neutral-200/90 dark:border-neutral-700/80 space-y-2.5 text-left">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-[#25d366]/15 text-[#128c7e] dark:text-[#25d366] flex items-center justify-center">
                        <Users className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-xs font-bold text-neutral-900 dark:text-white block">
                          Active Group Discussions
                        </span>
                        <span className="text-[10px] text-neutral-500">
                          Live member replies &amp; topic chat
                        </span>
                      </div>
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
                      className={`px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
                        editGroupActive
                          ? 'bg-[#25d366] text-white'
                          : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-200'
                      }`}
                    >
                      {editGroupActive ? 'Active' : 'Paused'}
                    </button>
                  </div>

                  {editGroupActive && (
                    <div className="space-y-2.5 pt-2 border-t border-neutral-200/70 dark:border-neutral-700/70">
                      <div>
                        <label className="block text-[11px] font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                          Group Discussion Topic
                        </label>
                        <input
                          type="text"
                          value={editGroupTopic}
                          onChange={(e) => setEditGroupTopic(e.target.value)}
                          placeholder="e.g. Beginners trading..."
                          className="w-full px-2.5 py-1.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-xs outline-none"
                        />
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {SAMPLE_GROUP_TOPICS.slice(0, 4).map((t) => (
                            <button
                              key={t}
                              type="button"
                              onClick={() => setEditGroupTopic(t)}
                              className={`text-[10px] px-2 py-0.5 rounded-full border transition cursor-pointer ${
                                editGroupTopic === t
                                  ? 'bg-[#25d366] border-[#25d366] text-white font-bold'
                                  : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300'
                              }`}
                            >
                              {t}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Voice notes toggle ONLY inside Active Group Discussions */}
                      <div className="flex items-center justify-between pt-1">
                        <div>
                          <span className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                            <Mic className="w-3.5 h-3.5 text-[#25d366]" />
                            <span>Narrated Voice Notes</span>
                          </span>
                          <span className="text-[10px] text-neutral-400 block">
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
                              ? 'bg-[#25d366] text-white'
                              : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-600 dark:text-neutral-300'
                          }`}
                        >
                          {editVoiceNotesEnabled ? 'On 🎙️' : 'Off'}
                        </button>
                      </div>

                      <MemberManager
                        members={editGroupMembers}
                        onChange={setEditGroupMembers}
                        label="Members"
                        accent="emerald"
                      />
                    </div>
                  )}

                  {!editGroupActive && (
                    <div className="pt-2 border-t border-neutral-200/70 dark:border-neutral-700/70">
                      <MemberManager
                        members={editGroupMembers}
                        onChange={setEditGroupMembers}
                        label="Members"
                        accent="emerald"
                      />
                    </div>
                  )}

                  {chat.groupInviteCode && (
                    <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/25">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 block">
                          Group Invite Code
                        </span>
                        <span className="font-mono text-xs font-extrabold text-neutral-900 dark:text-white tracking-widest">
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
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                      >
                        Copy Code
                      </button>
                    </div>
                  )}

                  {onStartGroupCall && (
                    <div className="pt-1 border-t border-neutral-200/70 dark:border-neutral-700/70">
                      <button
                        type="button"
                        onClick={() => {
                          setShowProfileEditModal(false);
                          onStartGroupCall();
                        }}
                        className="w-full py-2 rounded-xl bg-[#25d366]/15 text-[#128c7e] dark:text-[#25d366] text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Video className="w-3.5 h-3.5" />
                        <span>Start Group Call</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* ================= CHANNEL SETTINGS (ONLY FOR CHANNELS) ================= */}
              {chat.isChannel && (
                <div className="p-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-800/80 border border-neutral-200/90 dark:border-neutral-700/80 space-y-2.5 text-left">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-purple-500/15 text-purple-600 dark:text-purple-300 flex items-center justify-center">
                      <Radio className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-neutral-900 dark:text-white block">
                        Channel Details
                      </span>
                      <span className="text-[10px] text-neutral-500">
                        Broadcast description &amp; subscribers
                      </span>
                    </div>
                  </div>
                  <textarea
                    rows={2}
                    value={editChannelDescription}
                    onChange={(e) => setEditChannelDescription(e.target.value)}
                    placeholder="Channel description..."
                    className="w-full px-2.5 py-1.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-xs outline-none"
                  />
                  <div>
                    <label className="block text-[10px] font-bold text-neutral-500 mb-1">
                      Subscribers
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={editSubscribersCount}
                      onChange={(e) => setEditSubscribersCount(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full px-2.5 py-1.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-xs outline-none"
                    />
                  </div>
                  <MemberManager
                    members={editGroupMembers}
                    onChange={setEditGroupMembers}
                    label="Channel Members"
                    accent="purple"
                  />
                  {onStartLiveStream && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowProfileEditModal(false);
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

              {/* ================= AUTOMATED REPLIES SETTINGS (BEFORE BLOCK/REPORT) ================= */}
              <div className="w-full bg-neutral-50 dark:bg-neutral-800/80 rounded-2xl p-3.5 border border-neutral-200/90 dark:border-neutral-700/80 shadow-2xs text-left">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
                      editAutoReplyEnabled
                        ? editAutoReplyMode === 'argument'
                          ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400'
                          : editAutoReplyMode === 'friend'
                            ? 'bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400'
                            : 'bg-[#25d366]/20 text-[#128c7e] dark:text-[#25d366]'
                        : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-500'
                    }`}>
                      {editAutoReplyMode === 'argument' && editAutoReplyEnabled ? (
                        <Flame className="w-4 h-4" />
                      ) : editAutoReplyMode === 'friend' && editAutoReplyEnabled ? (
                        <Smile className="w-4 h-4" />
                      ) : (
                        <Sparkles className="w-4 h-4" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-xs text-neutral-900 dark:text-white">
                          Automated Replies
                        </span>
                        {editAutoReplyEnabled && (
                          <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full uppercase tracking-wider ${
                            editAutoReplyMode === 'argument'
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-300'
                              : editAutoReplyMode === 'friend'
                                ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/60 dark:text-blue-300'
                                : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300'
                          }`}>
                            {editAutoReplyMode}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        Direct contextual replies & conversation mode
                      </p>
                    </div>
                  </div>

                  {/* Toggle Button */}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={editAutoReplyEnabled}
                    onClick={() => {
                      const next = !editAutoReplyEnabled;
                      setEditAutoReplyEnabled(next);
                      const label =
                        editAutoReplyMode === 'argument'
                          ? 'Argument'
                          : editAutoReplyMode === 'friend'
                            ? 'Friend'
                            : 'Co-operation';
                      const emoji =
                        editAutoReplyMode === 'argument'
                          ? '⚔️'
                          : editAutoReplyMode === 'friend'
                            ? '💬'
                            : '🤝';
                      showToast(
                        next
                          ? `Automated replies enabled (${label})`
                          : `Automated replies disabled`,
                        next ? emoji : '⏸️'
                      );
                    }}
                    className={`w-11 h-6 flex items-center rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                      editAutoReplyEnabled ? 'bg-[#25d366]' : 'bg-neutral-300 dark:bg-neutral-700'
                    }`}
                    title={editAutoReplyEnabled ? 'Disable automated replies' : 'Enable automated replies'}
                  >
                    <div
                      className={`bg-white w-5 h-5 rounded-full shadow-md transform transition-transform ${
                        editAutoReplyEnabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Sub-settings visible when enabled */}
                {editAutoReplyEnabled && (
                  <div className="mt-3 pt-3 border-t border-neutral-200/70 dark:border-neutral-700/70 space-y-3 animate-in fade-in duration-150">
                    <div>
                      <label className="block text-[11px] font-bold text-neutral-700 dark:text-neutral-300 mb-1.5 uppercase tracking-wider">
                        Conversation Mode
                      </label>
                      <div className="space-y-1.5">
                        {/* Friend Mode */}
                        <button
                          type="button"
                          onClick={() => {
                            setEditAutoReplyMode('friend');
                            showToast("Auto-reply mode set to: Friend (Natural Conversation)", "💬");
                          }}
                          className={`w-full p-2.5 rounded-xl border text-left transition flex items-start justify-between gap-2 ${
                            editAutoReplyMode === 'friend'
                              ? 'bg-blue-50/90 dark:bg-blue-950/40 border-blue-400 dark:border-blue-700 text-blue-950 dark:text-blue-100 ring-2 ring-blue-400/30'
                              : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700 hover:border-neutral-300 text-neutral-800 dark:text-neutral-200'
                          }`}
                        >
                          <div>
                            <span className="font-bold text-xs flex items-center gap-1.5 text-blue-600 dark:text-blue-400 mb-0.5">
                              <Smile className="w-3.5 h-3.5" />
                              Friend Mode (Natural Chat)
                            </span>
                            <p className="text-[10px] text-neutral-500 dark:text-neutral-400 leading-tight">
                              Holds real multi-turn conversations & directly replies like a close friend
                            </p>
                          </div>
                          {editAutoReplyMode === 'friend' && (
                            <Check className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 stroke-[3] shrink-0 mt-0.5" />
                          )}
                        </button>

                        <div className="grid grid-cols-2 gap-2">
                          {/* Co-operation Mode */}
                          <button
                            type="button"
                            onClick={() => {
                              setEditAutoReplyMode('cooperation');
                              showToast("Auto-reply mode set to: Co-operation (Collaborative)", "🤝");
                            }}
                            className={`p-2 rounded-xl border text-left transition flex flex-col justify-between ${
                              editAutoReplyMode === 'cooperation'
                                ? 'bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-700 text-emerald-950 dark:text-emerald-100 ring-2 ring-emerald-400/30'
                                : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700 hover:border-neutral-300 text-neutral-800 dark:text-neutral-200'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-1">
                              <span className="font-bold text-xs flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Co-operation
                              </span>
                              {editAutoReplyMode === 'cooperation' && (
                                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 stroke-[3]" />
                              )}
                            </div>
                            <p className="text-[10px] text-neutral-500 dark:text-neutral-400 leading-tight">
                              Agrees, supports & helps directly
                            </p>
                          </button>

                          {/* Argument Mode */}
                          <button
                            type="button"
                            onClick={() => {
                              setEditAutoReplyMode('argument');
                              showToast("Auto-reply mode set to: Argument (Challenging)", "🔥");
                            }}
                            className={`p-2 rounded-xl border text-left transition flex flex-col justify-between ${
                              editAutoReplyMode === 'argument'
                                ? 'bg-rose-50/80 dark:bg-rose-950/40 border-rose-400 dark:border-rose-700 text-rose-950 dark:text-rose-100 ring-2 ring-rose-400/30'
                                : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700 hover:border-neutral-300 text-neutral-800 dark:text-neutral-200'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-1">
                              <span className="font-bold text-xs flex items-center gap-1 text-rose-600 dark:text-rose-400">
                                <Flame className="w-3.5 h-3.5" />
                                Argument
                              </span>
                              {editAutoReplyMode === 'argument' && (
                                <Check className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 stroke-[3]" />
                              )}
                            </div>
                            <p className="text-[10px] text-neutral-500 dark:text-neutral-400 leading-tight">
                              Disagrees & challenges your points
                            </p>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Preview */}
                    <div className="p-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-700/80 text-xs">
                      <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block mb-1">
                        Setup Preview ({editAutoReplyMode}):
                      </span>
                      <p className={`italic text-[11px] leading-snug ${
                        editAutoReplyMode === 'argument'
                          ? 'text-rose-700 dark:text-rose-300'
                          : editAutoReplyMode === 'friend'
                            ? 'text-blue-700 dark:text-blue-300'
                            : 'text-emerald-700 dark:text-emerald-300'
                      }`}>
                        {editAutoReplyCustom.trim()
                          ? `“${editAutoReplyCustom.trim()}”`
                          : getSamplePreview(editAutoReplyMode)}
                      </p>
                    </div>

                    {/* Delay */}
                    <div>
                      <label className="block text-[11px] font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                        Response Delay
                      </label>
                      <div className="flex gap-1.5">
                        {[
                          { label: 'Instant (1s)', val: 1000 },
                          { label: 'Natural (2s)', val: 2000 },
                          { label: 'Slow (3.5s)', val: 3500 }
                        ].map((d) => (
                          <button
                            key={d.val}
                            type="button"
                            onClick={() => setEditAutoReplyDelay(d.val)}
                            className={`flex-1 py-1 text-[11px] font-bold rounded-lg border transition ${
                              editAutoReplyDelay === d.val
                                ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 border-neutral-900'
                                : 'bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700'
                            }`}
                          >
                            {d.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Custom override */}
                    <div>
                      <label className="block text-[11px] font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                        Custom Fixed Reply (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="Leave empty for direct contextual AI replies..."
                        value={editAutoReplyCustom}
                        onChange={(e) => setEditAutoReplyCustom(e.target.value)}
                        className="w-full px-2.5 py-1.5 bg-white dark:bg-neutral-900 rounded-xl text-xs text-neutral-900 dark:text-white border border-neutral-200 dark:border-neutral-700 outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Wallpaper Switcher & Chat Background Image inside User Profile Modal */}
              <div className="p-3.5 bg-neutral-50 dark:bg-neutral-800 rounded-2xl border border-neutral-200 dark:border-neutral-700 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5">
                    <Palette className="w-4 h-4 text-[#25d366]" />
                    <span>Chat Wallpaper Switcher</span>
                  </span>
                  {currentWallpaper !== 'default' && (
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateChat?.({ wallpaper: 'default' });
                        showToast("Chat wallpaper reset to default doodle", "🎨");
                      }}
                      className="text-[10px] text-red-500 hover:underline font-semibold"
                    >
                      Reset Default
                    </button>
                  )}
                </div>

                {/* Preset Wallpaper Styles Grid */}
                <div className="grid grid-cols-3 gap-2">
                  {WALLPAPER_PRESETS.map((preset) => {
                    const isSelected = currentWallpaper === preset.id;
                    const isPresetDefault = preset.id === 'default';
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleSelectWallpaper(preset.id)}
                        className={`group relative h-16 rounded-xl overflow-hidden border-2 transition-all p-1 flex flex-col justify-end text-left shadow-2xs ${
                          isSelected
                            ? 'border-[#25d366] ring-2 ring-[#25d366]/40 scale-102'
                            : 'border-transparent hover:border-neutral-300'
                        }`}
                        style={
                          isPresetDefault
                            ? {
                                backgroundImage: `url(${defaultWallpaperImage})`,
                                backgroundSize: 'cover',
                                backgroundPosition: 'center'
                              }
                            : { background: resolvedDark ? preset.darkBg : preset.bg }
                        }
                      >
                        {isSelected && (
                          <div className="absolute top-1 right-1 bg-[#25d366] text-white rounded-full p-0.5 shadow-xs">
                            <CheckCircle2 className="w-3 h-3" />
                          </div>
                        )}
                        <span className="text-[9px] font-bold text-neutral-900 bg-white/85 dark:bg-black/65 dark:text-white px-1.5 py-0.5 rounded-md truncate backdrop-blur-2xs">
                          {preset.name}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Upload Custom Background Image from Device */}
                <div className="flex items-center gap-2 pt-1">
                  {isCustomWallpaper ? (
                    <div className="w-12 h-9 rounded-lg overflow-hidden border border-[#25d366] shrink-0">
                      <img src={currentWallpaper} alt="Custom wallpaper" className="w-full h-full object-cover" />
                    </div>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => profileWallpaperInputRef.current?.click()}
                    className="flex-1 py-1.5 px-3 bg-white dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border border-neutral-300 dark:border-neutral-600 transition"
                  >
                    <Upload className="w-3.5 h-3.5 text-[#25d366]" />
                    <span>{isCustomWallpaper ? 'Change BG from Device' : 'Upload BG from Device'}</span>
                  </button>
                </div>

                {/* Or Custom URL */}
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    placeholder="Or paste wallpaper image URL..."
                    value={customWallpaperUrl}
                    onChange={(e) => setCustomWallpaperUrl(e.target.value)}
                    className="flex-1 px-2.5 py-1.5 bg-white dark:bg-neutral-900 rounded-xl text-[11px] text-neutral-900 dark:text-white border border-neutral-200 dark:border-neutral-700 outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCustomWallpaper}
                    className="px-2.5 py-1.5 bg-[#25d366] text-white rounded-xl text-[11px] font-bold hover:bg-[#128c7e] transition"
                  >
                    Apply
                  </button>
                </div>
              </div>

              {/* Save Chat Action */}
              {onSaveChat && (
                <button
                  type="button"
                  onClick={onSaveChat}
                  className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 hover:bg-emerald-100 text-[#128c7e] dark:text-[#25d366] text-xs font-bold transition border border-emerald-200/70 dark:border-emerald-900/50 cursor-pointer"
                >
                  <BookmarkCheck className="w-4 h-4" />
                  <span>Save Chat</span>
                </button>
              )}

              {/* Block or Report Button (Right before Save / Cancel) */}
              <button
                type="button"
                onClick={() => showToast(`${chat.name} reported to safety team & blocked`, "🛡️")}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-red-50 dark:bg-red-950/30 hover:bg-red-100 dark:hover:bg-red-900/40 text-red-600 dark:text-red-400 text-xs font-semibold transition border border-red-200/60 dark:border-red-900/50"
              >
                <ShieldAlert className="w-4 h-4 text-red-500" />
                <span>Block or Report Contact</span>
              </button>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowProfileEditModal(false)}
                  className="flex-1 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-[#25d366] hover:bg-[#128c7e] text-white rounded-xl text-xs font-bold transition shadow-xs"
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
