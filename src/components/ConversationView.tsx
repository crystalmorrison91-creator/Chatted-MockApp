import React, { useState, useRef, useEffect } from 'react';
import { Attachment, Conversation, Message, ReplyReference, User } from '../types';
import { Avatar } from './Avatar';
import {
  Phone,
  Video,
  ChevronLeft,
  Plus,
  Camera,
  Image as ImageIcon,
  Mic,
  Smile,
  Send,
  ThumbsUp,
  Volume2,
  Edit2,
  Check,
  X,
  Calendar,
  Trash2,
  Clock,
  ArrowLeftRight,
  MapPin,
  CheckCheck,
  Palette,
  Reply,
  Radio,
  Eye,
  Upload,
  Sparkles
} from 'lucide-react';
import { VoiceNoteBubble } from './VoiceNoteBubble';
import { showToast } from '../utils/toast';
import { ImageLightboxModal, isImagePlaceholderText } from './ImageLightboxModal';
import { compressImageFileToDataUrl } from '../utils/randomUsers';
import { BACK_PRIORITY, useDeviceBackHandler } from '../utils/deviceBack';

interface ConversationViewProps {
  conversation: Conversation;
  currentUser: User;
  onBack: () => void;
  onSendMessage: (
    text: string,
    attachment?: any,
    sender?: 'me' | string,
    replyTo?: ReplyReference
  ) => void;
  onEditMessage?: (messageId: number | string, updated: Partial<Message>) => void;
  onDeleteMessage?: (messageId: number | string) => void;
  onAddDateDivider?: (text: string) => void;
  onAddReaction: (messageId: number | string, emoji: string) => void;
  onStartCall: (isVideo: boolean) => void;
  onStartGroupCall?: () => void;
  onStartLiveStream?: () => void;
  onViewProfile: (user: User) => void;
  onUpdateWallpaper?: (wallpaper?: string) => void;
  onOpenHistoryGenerator?: () => void;
  onSaveChat?: () => void;
  watermarkText?: string;
  isDarkMode?: boolean;
  isTyping?: boolean;
  showStatusBar?: boolean;
}

const QUICK_REACTIONS = ['👍', '❤️', '😆', '😮', '😢', '😡', '😊'];

const SAMPLE_PHOTOS = [
  'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600',
  'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=600',
  'https://images.unsplash.com/photo-1477959858617-67f30bc75b82?w=600',
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600'
];

export const ConversationView: React.FC<ConversationViewProps> = ({
  conversation,
  currentUser,
  onBack,
  onSendMessage,
  onEditMessage,
  onDeleteMessage,
  onAddDateDivider,
  onAddReaction,
  onStartCall,
  onStartGroupCall,
  onStartLiveStream,
  onViewProfile,
  onUpdateWallpaper,
  onOpenHistoryGenerator,
  onSaveChat,
  watermarkText,
  isDarkMode = false,
  isTyping = false,
  showStatusBar = true
}) => {
  const [inputText, setInputText] = useState('');
  const [showReactionPicker, setShowReactionPicker] = useState<number | string | null>(null);
  const [replyingTo, setReplyingTo] = useState<ReplyReference | null>(null);
  const [lightboxImage, setLightboxImage] = useState<{ url: string; caption?: string } | null>(null);

  // Dual-sided sending toggle: 'me' (Right) or participant ID (Left)
  const participant = conversation.participant;
  const [activeSender, setActiveSender] = useState<'me' | string>('me');

  // Plus Action Menu Toggle
  const [showPlusMenu, setShowPlusMenu] = useState(false);

  // Date Divider Modal
  const [showDividerModal, setShowDividerModal] = useState(false);
  const [dividerInputText, setDividerInputText] = useState('TODAY');

  // Send Photo Modal
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoCaption, setPhotoCaption] = useState('');
  const [photoSender, setPhotoSender] = useState<'me' | string>('me');

  // Tap-to-edit Message Modal
  const [selectedMessageForEdit, setSelectedMessageForEdit] = useState<Message | null>(null);
  const [editMsgText, setEditMsgText] = useState('');
  const [editMsgTime, setEditMsgTime] = useState('');
  const [editMsgSender, setEditMsgSender] = useState<'me' | string>('me');
  const [editMsgStatus, setEditMsgStatus] = useState<'sent' | 'delivered' | 'read'>('read');
  const [editMsgIsEdited, setEditMsgIsEdited] = useState(false);
  const [editMsgAttachment, setEditMsgAttachment] = useState<Attachment | undefined>(undefined);

  // Tap-to-edit Date Divider Modal
  const [selectedDividerForEdit, setSelectedDividerForEdit] = useState<Message | null>(null);
  const [dividerEditText, setDividerEditText] = useState('');

  // Voice recording state
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const [audioTimer, setAudioTimer] = useState(0);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const wallpaperFileInputRef = useRef<HTMLInputElement>(null);
  const editPhotoInputRef = useRef<HTMLInputElement>(null);

  useDeviceBackHandler(
    Boolean(
      lightboxImage ||
        selectedMessageForEdit ||
        selectedDividerForEdit ||
        showPhotoModal ||
        showDividerModal ||
        showPlusMenu ||
        showReactionPicker !== null ||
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
      } else if (showPlusMenu) {
        setShowPlusMenu(false);
      } else if (showReactionPicker !== null) {
        setShowReactionPicker(null);
      } else if (replyingTo) {
        setReplyingTo(null);
      }
    },
    BACK_PRIORITY.INBOX_SUBMODAL
  );

  const handleDeviceWallpaperUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          const url = event.target.result as string;
          onUpdateWallpaper?.(url);
          showToast("Chat background wallpaper updated from device", "🖼️");
        }
      };
      reader.readAsDataURL(file);
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversation.messages, isTyping]);

  useEffect(() => {
    let timer: number | null = null;
    if (isRecordingAudio) {
      timer = window.setInterval(() => {
        setAudioTimer((prev) => prev + 1);
      }, 1000);
    } else {
      setAudioTimer(0);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isRecordingAudio]);

  const getReplyTarget = (msg: Message): ReplyReference => ({
    id: msg.id,
    sender: msg.sender === 'me' ? 'You' : msg.senderName || participant.name,
    text: msg.text || (msg.attachment?.type === 'image' ? 'Photo' : 'Voice note')
  });

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputText.trim()) return;
    onSendMessage(inputText.trim(), undefined, activeSender, replyingTo || undefined);
    setInputText('');
    setReplyingTo(null);
  };

  const handleSendThumbsUp = () => {
    onSendMessage('👍', undefined, activeSender, replyingTo || undefined);
    setReplyingTo(null);
  };

  const handleStopAndSendAudio = () => {
    setIsRecordingAudio(false);
    onSendMessage(`Voice message (${audioTimer || 3}s)`, {
      type: 'audio',
      url: '',
      duration: `${audioTimer || 3}s`
    }, activeSender, replyingTo || undefined);
    setReplyingTo(null);
  };

  // Open Message Inspector / Edit Modal when tapping a message
  const handleMessageTap = (msg: Message) => {
    if (msg.dateDivider) {
      setSelectedDividerForEdit(msg);
      setDividerEditText(msg.dateDivider);
      return;
    }
    setSelectedMessageForEdit(msg);
    setEditMsgText(msg.text);
    setEditMsgTime(msg.time);
    setEditMsgSender(msg.sender);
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

  // Handle Image File Upload from phone
  const handleImageFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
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
      photoCaption.trim() || 'Photo',
      { type: 'image', url: photoUrl },
      photoSender,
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

  return (
    <div className="flex-1 flex flex-col h-full bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 select-none overflow-hidden relative font-sans">
      {/* iOS Status Bar (Removed when Phone Screen View / Fit mode is on) */}
      {showStatusBar && (
        <div className="px-6 pt-3 pb-1 flex justify-between items-center text-sm font-semibold select-none bg-white dark:bg-neutral-900 z-20">
          <span className="flex items-center gap-1 font-bold text-base">
            9:21 <span className="text-xs">🌙</span>
          </span>
          <div className="flex items-center gap-1.5 text-neutral-900 dark:text-neutral-100">
            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
              <path d="M12 3c-4.97 0-9 4.03-9 9 0 2.12.74 4.07 1.97 5.61L4.35 20.7a1 1 0 0 0 1.25 1.25l3.09-.62C10.23 21.68 11.1 22 12 22c4.97 0 9-4.03 9-9s-4.03-9-9-9z" />
            </svg>
            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
              <path d="M12 4C7.31 4 3.07 5.9 0 8.98L12 21 24 8.98A16.88 16.88 0 0 0 12 4z" />
            </svg>
            <div className="w-6 h-3 border border-neutral-400 dark:border-neutral-500 rounded-xs p-0.5 flex items-center">
              <div className="w-4/5 h-full bg-neutral-900 dark:bg-white rounded-2xs" />
            </div>
          </div>
        </div>
      )}

      {/* Top Header Navigation Bar */}
      <div
        className={`px-3 ${
          showStatusBar ? 'py-2' : 'pt-[max(0.85rem,env(safe-area-inset-top))] pb-2'
        } flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-xs z-20`}
      >
        <div className="flex items-center gap-1 min-w-0">
          <button
            onClick={onBack}
            className="w-8 h-8 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-center text-[#0084fe] transition"
            title="Back to Chats"
          >
            <ChevronLeft className="w-6 h-6 stroke-[2.5]" />
          </button>

          {/* User info clickable to view/edit profile */}
          <div
            onClick={() => onViewProfile(participant)}
            className="flex items-center gap-2.5 cursor-pointer hover:opacity-85 transition truncate ml-0.5"
            title="View & Edit Contact Profile"
          >
            <div className="relative">
              <Avatar
                src={participant.avatar}
                name={participant.name}
                size="md"
                isOnline={participant.isOnline}
              />
            </div>
            <div className="min-w-0 truncate">
              <h2 className="font-bold text-[15px] text-neutral-900 dark:text-white leading-tight truncate flex items-center gap-1.5">
                <span className="truncate">{conversation.title}</span>
                {conversation.isGroup && (
                  <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shrink-0">
                    {conversation.groupMembers?.length || 4}
                  </span>
                )}
                {conversation.isChannel && (
                  <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-purple-500/15 text-purple-600 dark:text-purple-300 shrink-0 uppercase">
                    Channel
                  </span>
                )}
              </h2>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                {conversation.isChannel
                  ? `${(conversation.subscribersCount || 1240).toLocaleString()} subscribers · Tap for info`
                  : conversation.isGroup
                    ? `${conversation.groupMembers?.length || 4} members · Tap for info`
                    : participant.isOnline
                      ? 'Active now'
                      : participant.lastSeen || 'Active 2h ago'}
              </p>
            </div>
          </div>
        </div>

        {/* Call, Video & Live Stream Action Icons */}
        <div className="flex items-center gap-1 text-[#0084fe] shrink-0">
          {conversation.isChannel && !conversation.isGroup && onStartLiveStream && (
            <button
              type="button"
              onClick={onStartLiveStream}
              className="w-9 h-9 rounded-full hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-500 flex items-center justify-center transition"
              title="Start Live Stream"
            >
              <Radio className="w-5 h-5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => (conversation.isGroup && onStartGroupCall ? onStartGroupCall() : onStartCall(false))}
            className="w-9 h-9 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-center transition"
            title={conversation.isGroup ? 'Start Group Audio Call' : 'Start Voice Call'}
          >
            <Phone className="w-5 h-5 fill-current" />
          </button>
          <button
            type="button"
            onClick={() => (conversation.isGroup && onStartGroupCall ? onStartGroupCall() : onStartCall(true))}
            className="w-9 h-9 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-center transition"
            title={conversation.isGroup ? 'Start Group Video Call' : 'Start Video Call'}
          >
            <Video className="w-5 h-5 fill-current" />
          </button>
        </div>
      </div>

      {/* Hidden file input for device photo uploads */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleImageFileUpload}
        className="hidden"
      />

      {/* Hidden file input for custom device chat background wallpaper */}
      <input
        ref={wallpaperFileInputRef}
        type="file"
        accept="image/*"
        onChange={handleDeviceWallpaperUpload}
        className="hidden"
      />

      {/* Messages Scrollable Thread */}
      <div
        className="flex-1 overflow-y-auto px-4 py-4 space-y-3 no-scrollbar select-none relative"
        style={
          conversation.wallpaper
            ? {
                backgroundImage: `url(${conversation.wallpaper})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                backgroundRepeat: 'no-repeat'
              }
            : undefined
        }
      >
        {conversation.wallpaper && (
          <div className="absolute inset-0 bg-white/70 dark:bg-black/60 pointer-events-none z-0" />
        )}
        {watermarkText && (
          <div className="pointer-events-none sticky top-1/2 -translate-y-1/2 z-20 flex items-center justify-center h-0 overflow-visible opacity-25 select-none">
            <span className="-rotate-12 text-xl sm:text-2xl font-black tracking-widest uppercase text-neutral-700 dark:text-neutral-200 px-4 py-1 border-2 border-current rounded-xl">
              {watermarkText}
            </span>
          </div>
        )}
        <div className="relative z-10 space-y-3">
        {/* Contact info banner */}
        <div className="flex flex-col items-center py-4 text-center">
          <Avatar
            src={participant.avatar}
            name={conversation.isGroup ? conversation.title : participant.name}
            size="2xl"
            className="mb-2 shadow-sm"
          />
          <h3 className="text-lg font-bold text-neutral-900 dark:text-white">
            {conversation.isGroup || conversation.isChannel ? conversation.title : participant.name}
          </h3>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            {conversation.isChannel
              ? `Broadcast Channel · ${(conversation.subscribersCount || 1240).toLocaleString()} subscribers`
              : conversation.isGroup
                ? `Group chat · ${conversation.groupMembers?.length || 4} members`
                : "Facebook · You're friends on Facebook"}
          </p>
          {conversation.isChannel && conversation.channelDescription && (
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1 max-w-xs">
              {conversation.channelDescription}
            </p>
          )}
          <p className="text-[11px] text-[#0084fe] font-semibold mt-1">
            Tap any message to reply, edit text, time, or sender side!
          </p>
        </div>

        {/* Message Items */}
        {conversation.messages.map((msg, index) => {
          // Date Divider rendering
          if (msg.dateDivider) {
            return (
              <div
                key={msg.id}
                onClick={() => handleMessageTap(msg)}
                className="flex items-center justify-center my-3 cursor-pointer group"
                title="Click to edit date divider"
              >
                <div className="flex-1 border-t border-neutral-200 dark:border-neutral-800" />
                <span className="mx-3 text-[11px] font-bold tracking-wider text-neutral-400 dark:text-neutral-500 uppercase bg-neutral-100 dark:bg-neutral-800 px-3 py-0.5 rounded-full group-hover:text-[#0084fe] transition">
                  {msg.dateDivider}
                </span>
                <div className="flex-1 border-t border-neutral-200 dark:border-neutral-800" />
              </div>
            );
          }

          const isMe = msg.sender === 'me';

          return (
            <div key={msg.id} className="space-y-1">
              <div
                className={`flex items-end gap-2 relative group ${
                  isMe ? 'justify-end' : 'justify-start'
                }`}
              >
                {/* Contact / Group member avatar on left */}
                {!isMe && (
                  <Avatar
                    src={msg.senderAvatar || participant.avatar}
                    name={msg.senderName || participant.name}
                    size="sm"
                    className="shrink-0 mb-1"
                  />
                )}

                {/* Bubble Container: TAPPING OPENS EDIT MODAL */}
                <div
                  onClick={() => handleMessageTap(msg)}
                  className="relative max-w-[85%] cursor-pointer group/bubble"
                  title="Tap to edit message, change time, or switch sender side"
                  onMouseEnter={() => setShowReactionPicker(msg.id)}
                  onMouseLeave={() => setShowReactionPicker(null)}
                >
                  {!isMe && conversation.isGroup && (
                    <span className="block text-[11px] font-bold text-[#0084fe] dark:text-blue-400 ml-1 mb-0.5">
                      {msg.senderName || participant.name}
                    </span>
                  )}

                  {/* Quick Reaction Popup on Hover */}
                  {showReactionPicker === msg.id && (
                    <div
                      className={`absolute -top-10 z-20 flex items-center gap-1.5 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-full px-2.5 py-1 shadow-lg animate-in fade-in zoom-in-90 ${
                        isMe ? 'right-0' : 'left-0'
                      }`}
                    >
                      {QUICK_REACTIONS.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onAddReaction(msg.id, emoji);
                            setShowReactionPicker(null);
                          }}
                          className="hover:scale-130 active:scale-95 text-base transition-transform"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Attachment: Image */}
                  {msg.attachment?.type === 'image' && (
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        setLightboxImage({ url: msg.attachment!.url, caption: msg.text });
                      }}
                      className="mb-1 rounded-2xl overflow-hidden shadow-sm max-w-xs border border-black/5 dark:border-white/10 cursor-zoom-in"
                    >
                      <img
                        src={msg.attachment.url}
                        alt="attachment"
                        className="w-full h-auto object-cover max-h-64"
                      />
                    </div>
                  )}

                  {/* Attachment: Audio voice note */}
                  {msg.attachment?.type === 'audio' && (
                    <div className="space-y-1">
                      {msg.replyTo && (
                        <div
                          className={`rounded-xl px-2.5 py-1.5 text-xs border-l-2 ${
                            isMe
                              ? 'bg-[#0084fe]/15 border-[#0084fe] text-neutral-800 dark:text-neutral-200'
                              : 'bg-black/[0.05] dark:bg-white/[0.08] border-[#0084fe] text-neutral-700 dark:text-neutral-200'
                          }`}
                        >
                          <span className="font-bold block truncate text-[11px]">{msg.replyTo.sender}</span>
                          <span className="line-clamp-1 opacity-85 text-[11px]">{msg.replyTo.text}</span>
                        </div>
                      )}
                      <VoiceNoteBubble
                        id={String(msg.id)}
                        duration={msg.attachment.duration || '0:15'}
                        spokenText={msg.text || 'Voice message'}
                        time={msg.time}
                        senderAvatar={isMe ? currentUser.avatar : msg.senderAvatar || participant.avatar}
                        senderName={isMe ? currentUser.name : msg.senderName || participant.name}
                        isMe={isMe}
                        isDarkSurface={Boolean(isDarkMode)}
                        variant="messenger"
                        statusNode={
                          isMe ? (() => {
                            const st = msg.status || conversation.defaultDeliveryStatus || 'read';
                            if (st === 'read') return <CheckCheck className="w-3.5 h-3.5 text-white/95" />;
                            if (st === 'delivered') return <CheckCheck className="w-3.5 h-3.5 text-white/60" />;
                            return <Check className="w-3 h-3 text-white/60" />;
                          })() : undefined
                        }
                      />
                    </div>
                  )}

                  {/* Message Text Bubble */}
                  {(!msg.attachment || msg.attachment.type !== 'audio') &&
                    !(msg.attachment?.type === 'image' && isImagePlaceholderText(msg.text)) && (
                    <div
                      className={`px-3.5 py-2 rounded-2xl text-[15px] leading-[1.38] shadow-2xs transition ${
                        isMe
                          ? 'bg-[#0084fe] text-white rounded-br-xs'
                          : 'bg-[#f0f2f5] dark:bg-neutral-800 text-neutral-900 dark:text-white rounded-bl-xs'
                      }`}
                    >
                      {msg.replyTo && (
                        <div
                          className={`mb-1.5 rounded-xl px-2.5 py-1.5 text-xs border-l-2 ${
                            isMe
                              ? 'bg-black/15 border-white/80 text-white/95'
                              : 'bg-black/[0.05] dark:bg-white/[0.08] border-[#0084fe] text-neutral-700 dark:text-neutral-200'
                          }`}
                        >
                          <span className="font-bold block truncate text-[11px]">
                            {msg.replyTo.sender}
                          </span>
                          <span className="line-clamp-2 opacity-85 text-[11px]">
                            {msg.replyTo.text}
                          </span>
                        </div>
                      )}
                      <span className="whitespace-pre-wrap break-words [overflow-wrap:anywhere] select-text">
                        {msg.text}
                      </span>
                      {msg.isEdited && (
                        <span className="text-[10px] ml-1.5 opacity-70 italic font-normal">
                          (edited)
                        </span>
                      )}
                    </div>
                  )}

                  {/* Reaction badge under bubble */}
                  {msg.reaction && (
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowReactionPicker(msg.id);
                      }}
                      className={`absolute -bottom-3 ${
                        isMe ? 'right-2' : 'left-2'
                      } bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-full px-1.5 py-0.5 shadow-sm text-xs flex items-center gap-0.5 cursor-pointer hover:scale-110 transition-transform`}
                    >
                      <span>{msg.reaction}</span>
                      <span className="text-[10px] text-neutral-400 font-bold">+</span>
                    </div>
                  )}

                  {/* Quick Reply & Edit hint on hover */}
                  <div
                    className={`absolute top-0 ${isMe ? '-left-12' : '-right-12'} opacity-0 group-hover/bubble:opacity-100 transition-opacity flex items-center gap-0.5`}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setReplyingTo(getReplyTarget(msg));
                      }}
                      className="p-1 text-neutral-400 hover:text-[#0084fe] cursor-pointer"
                      title="Reply to message"
                    >
                      <Reply className="w-3.5 h-3.5" />
                    </button>
                    <span className="p-1 text-neutral-400 hover:text-[#0084fe]">
                      <Edit2 className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </div>

              {/* Timestamp & Delivery Status below message */}
              <div
                className={`text-[10px] text-neutral-400 dark:text-neutral-500 px-1 select-none flex items-center gap-1.5 ${
                  isMe ? 'justify-end pr-2' : 'justify-start pl-10'
                }`}
              >
                {conversation.isChannel && (
                  <span className="inline-flex items-center gap-0.5 text-neutral-400">
                    <Eye className="w-3 h-3" />
                    {(msg.viewsCount || 184).toLocaleString()}
                  </span>
                )}
                <span>{msg.time}</span>
                {isMe && (() => {
                  const st = msg.status || conversation.defaultDeliveryStatus || 'read';
                  if (st === 'read') return <CheckCheck className="w-3.5 h-3.5 text-[#0084fe]" />;
                  if (st === 'delivered') return <CheckCheck className="w-3.5 h-3.5 text-neutral-400" />;
                  return <Check className="w-3 h-3 text-neutral-400" />;
                })()}
              </div>
            </div>
          );
        })}

        {/* Typing indicator */}
        {isTyping && (
          <div className="flex items-center gap-2">
            <Avatar
              src={participant.avatar}
              name={participant.name}
              size="sm"
              className="shrink-0"
            />
            <div className="bg-[#f0f2f5] dark:bg-neutral-800 rounded-2xl rounded-bl-xs px-4 py-3 flex items-center gap-1 shadow-2xs">
              <div className="w-2 h-2 bg-neutral-400 rounded-full animate-bounce [animation-delay:-0.3s]" />
              <div className="w-2 h-2 bg-neutral-400 rounded-full animate-bounce [animation-delay:-0.15s]" />
              <div className="w-2 h-2 bg-neutral-400 rounded-full animate-bounce" />
            </div>
          </div>
        )}

        </div>
        <div ref={messagesEndRef} />
      </div>

      {/* PLUS ACTION MENU DRAWER */}
      {showPlusMenu && (
        <div className="p-3 bg-neutral-50 dark:bg-neutral-800/90 border-t border-neutral-200 dark:border-neutral-700 animate-in slide-in-from-bottom-2 duration-150 z-30">
          <div className="flex items-center justify-between mb-2 px-1">
            <span className="text-xs font-bold text-neutral-600 dark:text-neutral-300">
              Chat Tools & Additions
            </span>
            <button
              onClick={() => setShowPlusMenu(false)}
              className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
            {/* 1. Add Chat Divider */}
            <button
              type="button"
              onClick={() => {
                setShowPlusMenu(false);
                setShowDividerModal(true);
              }}
              className="flex flex-col items-center justify-center p-2 bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition group"
            >
              <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-1 group-hover:scale-105 transition">
                <Calendar className="w-4 h-4" />
              </div>
              <span className="text-[10px] font-bold text-neutral-800 dark:text-neutral-200 text-center">
                Divider
              </span>
            </button>

            {/* 2. Send Photo from Device */}
            <button
              type="button"
              onClick={() => {
                setShowPlusMenu(false);
                fileInputRef.current?.click();
              }}
              className="flex flex-col items-center justify-center p-2 bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition group"
            >
              <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-[#0084fe] flex items-center justify-center mb-1 group-hover:scale-105 transition">
                <ImageIcon className="w-4 h-4" />
              </div>
              <span className="text-[10px] font-bold text-neutral-800 dark:text-neutral-200 text-center">
                Photo
              </span>
            </button>

            {/* 3. Chat Background Wallpaper from Device */}
            <button
              type="button"
              onClick={() => {
                setShowPlusMenu(false);
                wallpaperFileInputRef.current?.click();
              }}
              className="flex flex-col items-center justify-center p-2 bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition group"
              title="Add or Change Chat Background Image from Device"
            >
              <div className="w-8 h-8 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center mb-1 group-hover:scale-105 transition">
                <Palette className="w-4 h-4" />
              </div>
              <span className="text-[10px] font-bold text-neutral-800 dark:text-neutral-200 text-center">
                Wallpaper
              </span>
            </button>

            {/* 4. Send Location */}
            <button
              type="button"
              onClick={() => {
                setShowPlusMenu(false);
                onSendMessage("📍 Shared location: Grand Indonesia, Jakarta", undefined, activeSender);
              }}
              className="flex flex-col items-center justify-center p-2 bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition group"
            >
              <div className="w-8 h-8 rounded-xl bg-red-50 dark:bg-red-950/60 text-red-500 flex items-center justify-center mb-1 group-hover:scale-105 transition">
                <MapPin className="w-4 h-4" />
              </div>
              <span className="text-[10px] font-bold text-neutral-800 dark:text-neutral-200 text-center">
                Location
              </span>
            </button>

            {/* 5. Switch Sender */}
            <button
              type="button"
              onClick={() => {
                setActiveSender(activeSender === 'me' ? participant.id : 'me');
                setShowPlusMenu(false);
              }}
              className="flex flex-col items-center justify-center p-2 bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition group"
            >
              <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center mb-1 group-hover:scale-105 transition">
                <ArrowLeftRight className="w-4 h-4" />
              </div>
              <span className="text-[10px] font-bold text-neutral-800 dark:text-neutral-200 text-center">
                Flip Side
              </span>
            </button>

            {/* 6. Prompt & Screenshot History Generator */}
            {onOpenHistoryGenerator && (
              <button
                type="button"
                onClick={() => {
                  setShowPlusMenu(false);
                  onOpenHistoryGenerator();
                }}
                className="flex flex-col items-center justify-center p-2 bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition group"
              >
                <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-500 flex items-center justify-center mb-1 group-hover:scale-105 transition">
                  <Sparkles className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-neutral-800 dark:text-neutral-200 text-center">
                  AI History
                </span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Replying To Preview Bar */}
      {replyingTo && (
        <div className="px-3 py-1.5 bg-neutral-50 dark:bg-neutral-800/95 border-t border-neutral-200 dark:border-neutral-700 flex items-center justify-between gap-2 z-20">
          <div className="border-l-2 border-[#0084fe] pl-2.5 min-w-0 flex-1">
            <span className="text-[11px] font-bold text-[#0084fe] block truncate">
              Replying to {replyingTo.sender}
            </span>
            <span className="text-xs text-neutral-600 dark:text-neutral-300 truncate block">
              {replyingTo.text}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setReplyingTo(null)}
            className="w-6 h-6 rounded-full hover:bg-neutral-200 dark:hover:bg-neutral-700 flex items-center justify-center text-neutral-500 shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Audio Recording Bar */}
      {isRecordingAudio ? (
        <div className="p-3 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between bg-red-50 dark:bg-red-950/20">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-red-500 rounded-full animate-ping" />
            <span className="text-sm font-bold text-red-600">
              Recording audio: {audioTimer}s
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsRecordingAudio(false)}
              className="text-xs text-neutral-500 hover:text-neutral-700 px-3 py-1.5"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleStopAndSendAudio}
              className="text-xs font-semibold bg-red-600 text-white px-3 py-1.5 rounded-full hover:bg-red-700 transition"
            >
              Send Audio
            </button>
          </div>
        </div>
      ) : (
        /* Regular Message Composer */
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-full overflow-hidden px-2 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-neutral-100 dark:border-neutral-800 flex items-center gap-1 sm:gap-1.5 bg-white dark:bg-neutral-900 relative z-20"
        >
          {/* Active Plus Button */}
          <button
            type="button"
            onClick={() => setShowPlusMenu(!showPlusMenu)}
            className={`p-1 sm:p-1.5 rounded-full shrink-0 transition ${
              showPlusMenu
                ? 'bg-[#0084fe] text-white'
                : 'text-[#0084fe] hover:bg-neutral-100 dark:hover:bg-neutral-800'
            }`}
            title="More chat tools (Add divider, send photo)"
          >
            <Plus className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.2]" />
          </button>

          {/* Camera Button (Opens device photo picker / modal) */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className={`${inputText.trim() ? 'hidden sm:inline-flex' : 'inline-flex'} text-[#0084fe] hover:opacity-80 p-1 sm:p-1.5 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800 shrink-0 transition`}
            title="Upload photo from phone"
          >
            <Camera className="w-5 h-5 sm:w-6 sm:h-6 stroke-[1.8]" />
          </button>

          {/* Gallery Button */}
          <button
            type="button"
            onClick={() => setShowPhotoModal(true)}
            className={`${inputText.trim() ? 'hidden sm:inline-flex' : 'inline-flex'} text-[#0084fe] hover:opacity-80 p-1 sm:p-1.5 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800 shrink-0 transition`}
            title="Choose sample photo or upload"
          >
            <ImageIcon className="w-5 h-5 sm:w-6 sm:h-6 stroke-[1.8]" />
          </button>

          {/* Mic Button */}
          <button
            type="button"
            onClick={() => setIsRecordingAudio(true)}
            className={`${inputText.trim() ? 'hidden sm:inline-flex' : 'inline-flex'} text-[#0084fe] hover:opacity-80 p-1 sm:p-1.5 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800 shrink-0 transition`}
            title="Record Voice Note"
          >
            <Mic className="w-5 h-5 sm:w-6 sm:h-6 stroke-[1.8]" />
          </button>

          {/* Text Input */}
          <div className="flex-1 min-w-0 overflow-hidden flex items-center bg-[#f0f2f5] dark:bg-neutral-800 rounded-full px-3 py-2">
            <input
              type="text"
              placeholder="Message..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              className="flex-1 min-w-0 w-full bg-transparent outline-none text-sm text-neutral-900 dark:text-white placeholder-neutral-500 font-normal"
            />
            <button
              type="button"
              onClick={() => setInputText((prev) => prev + ' 😊')}
              className="text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300 ml-1 shrink-0"
            >
              <Smile className="w-5 h-5 stroke-[1.8]" />
            </button>
          </div>

          {/* Selected Button Area: Shows the 2 sending sides buttons when user starts typing */}
          {inputText.trim() ? (
            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 relative z-10 animate-in fade-in zoom-in-95 duration-150">
              {/* Left Sending Side Button (Contact) */}
              <button
                type="button"
                onClick={() => {
                  onSendMessage(inputText.trim(), undefined, participant.id, replyingTo || undefined);
                  setInputText('');
                  setReplyingTo(null);
                }}
                className="h-9 max-w-[72px] sm:max-w-[96px] px-2.5 rounded-full bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-100 border border-neutral-300/80 dark:border-neutral-700 flex items-center gap-1 text-xs font-bold transition shadow-xs cursor-pointer active:scale-95 shrink-0 whitespace-nowrap"
                title={`Send to Left Side (${participant.name})`}
              >
                <span className="text-[11px] text-neutral-500 shrink-0">◀</span>
                <span className="truncate">{participant.name.split(' ')[0]}</span>
              </button>

              {/* Right Sending Side Button (You) */}
              <button
                type="button"
                onClick={() => {
                  onSendMessage(inputText.trim(), undefined, 'me', replyingTo || undefined);
                  setInputText('');
                  setReplyingTo(null);
                }}
                className="h-9 px-3 rounded-full bg-[#0084fe] hover:bg-blue-600 text-white flex items-center gap-1 text-xs font-bold transition shadow-xs cursor-pointer active:scale-95 shrink-0 whitespace-nowrap"
                title="Send to Right Side (You)"
              >
                <span>You</span>
                <Send className="w-3.5 h-3.5 fill-current shrink-0" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleSendThumbsUp}
              className="text-[#0084fe] hover:scale-115 active:scale-95 transition-transform p-1.5 shrink-0 cursor-pointer relative z-10"
              title="Send thumbs up"
            >
              <ThumbsUp className="w-6 h-6 fill-current" />
            </button>
          )}
        </form>
      )}

      {/* ================= MODAL 1: TAP TO EDIT MESSAGE ================= */}
      {selectedMessageForEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150 overflow-y-auto overscroll-contain">
          <div className="w-full max-w-sm max-h-[88dvh] overflow-y-auto overscroll-contain touch-pan-y no-scrollbar bg-white dark:bg-neutral-900 rounded-3xl shadow-2xl border border-neutral-200 dark:border-neutral-800 flex flex-col">
            {/* Header */}
            <div className="px-5 py-3.5 border-b border-neutral-100 dark:border-neutral-800 flex items-center justify-between">
              <h3 className="font-bold text-base text-neutral-900 dark:text-white flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-[#0084fe]" />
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

            {/* Form Body */}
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
                  className="w-full px-3 py-2 bg-neutral-100 dark:bg-neutral-800 rounded-xl text-sm text-neutral-900 dark:text-white border border-neutral-300 dark:border-neutral-700 outline-none focus:ring-2 focus:ring-[#0084fe]"
                />
              </div>

              {/* Convert Message <-> Image */}
              <div className="p-3 rounded-2xl bg-neutral-50 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-neutral-700 dark:text-neutral-200 flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-[#0084fe]" />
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
                        <Upload className="w-3.5 h-3.5 text-[#0084fe]" />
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
                    className="w-full py-2 px-3 rounded-xl bg-white dark:bg-neutral-900 border border-dashed border-neutral-300 dark:border-neutral-600 text-xs font-bold text-[#0084fe] flex items-center justify-center gap-1.5 hover:border-[#0084fe] transition cursor-pointer"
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
                        ? 'border-[#0084fe] bg-blue-50 dark:bg-blue-950/40 text-[#0084fe]'
                        : 'border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400'
                    }`}
                  >
                    <span>Me (Right / Blue)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setEditMsgSender(participant.id)}
                    className={`py-2 px-3 rounded-xl border-2 text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                      editMsgSender !== 'me'
                        ? 'border-neutral-900 dark:border-white bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-white'
                        : 'border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400'
                    }`}
                  >
                    <span>{participant.name.split(' ')[0]} (Left / Gray)</span>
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

                {/* Quick time chips */}
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {['Just now', '8:20 AM', '9:15 PM', 'Yesterday 10:30 PM', '10 Oct 2018 at 7:47 PM'].map((t) => (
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

              {/* Status & Edited Flags */}
              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-neutral-700 dark:text-neutral-300">
                  <input
                    type="checkbox"
                    checked={editMsgIsEdited}
                    onChange={(e) => setEditMsgIsEdited(e.target.checked)}
                    className="w-4 h-4 accent-[#0084fe] rounded-sm"
                  />
                  <span>Show "(edited)" badge</span>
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

              {/* Reply Action Shortcut */}
              <button
                type="button"
                onClick={() => {
                  setReplyingTo(getReplyTarget(selectedMessageForEdit));
                  setSelectedMessageForEdit(null);
                }}
                className="w-full py-2 px-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-[#0084fe] text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-blue-100 dark:hover:bg-blue-950/60 transition cursor-pointer"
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
                  className="flex-1 py-2 bg-[#0084fe] hover:bg-blue-600 text-white rounded-xl text-xs font-bold transition shadow-xs flex items-center justify-center gap-1"
                >
                  <Check className="w-4 h-4" />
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
                <Calendar className="w-4 h-4 text-[#0084fe]" />
                <span>Add Chat Date Divider</span>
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
                  placeholder="e.g. TODAY, 10 OCT 2018 AT 7:47 PM"
                  className="w-full px-3 py-2 bg-neutral-100 dark:bg-neutral-800 rounded-xl text-sm font-semibold border border-neutral-300 dark:border-neutral-700 outline-none focus:ring-2 focus:ring-[#0084fe]"
                />
              </div>

              {/* Presets */}
              <div className="flex flex-wrap gap-1.5">
                {['TODAY', 'YESTERDAY', '10 OCT 2018 AT 7:47 PM', 'NEW MESSAGES', 'NOVEMBER 8, 2026'].map((preset) => (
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
                  className="flex-1 py-2 bg-[#0084fe] hover:bg-blue-600 text-white rounded-xl text-xs font-bold transition shadow-xs"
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
                <Calendar className="w-4 h-4 text-[#0084fe]" />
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
                  placeholder="e.g. TODAY, 10 OCT 2018 AT 7:47 PM"
                  className="w-full px-3 py-2 bg-neutral-100 dark:bg-neutral-800 rounded-xl text-sm font-semibold border border-neutral-300 dark:border-neutral-700 outline-none focus:ring-2 focus:ring-[#0084fe]"
                />
              </div>

              {/* Presets */}
              <div className="flex flex-wrap gap-1.5">
                {['TODAY', 'YESTERDAY', '10 OCT 2018 AT 7:47 PM', 'NEW MESSAGES', 'NOVEMBER 8, 2026'].map((preset) => (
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
                  className="flex-1 py-2 bg-[#0084fe] hover:bg-blue-600 text-white rounded-xl text-xs font-bold transition shadow-xs"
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
                <ImageIcon className="w-4 h-4 text-[#0084fe]" />
                <span>Send Photo</span>
              </h3>
              <button
                onClick={() => setShowPhotoModal(false)}
                className="w-7 h-7 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-500 hover:text-black dark:hover:text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Photo Preview or Upload */}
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
                <label className="w-full h-32 flex flex-col items-center justify-center gap-2 border-2 border-dashed border-neutral-300 dark:border-neutral-700 hover:border-[#0084fe] rounded-2xl cursor-pointer bg-neutral-50 dark:bg-neutral-800/50 transition">
                  <Upload className="w-6 h-6 text-[#0084fe]" />
                  <span className="text-xs font-semibold text-neutral-600 dark:text-neutral-400">
                    Click to select photo from device
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageFileUpload}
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
                        photoUrl === src ? 'border-[#0084fe] scale-105' : 'border-transparent'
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
                        ? 'border-[#0084fe] bg-blue-50 dark:bg-blue-950/40 text-[#0084fe]'
                        : 'border-neutral-200 dark:border-neutral-700 text-neutral-600'
                    }`}
                  >
                    Send as Me (Right)
                  </button>

                  <button
                    type="button"
                    onClick={() => setPhotoSender(participant.id)}
                    className={`py-2 px-3 rounded-xl border-2 text-xs font-bold transition ${
                      photoSender !== 'me'
                        ? 'border-neutral-900 dark:border-white bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-white'
                        : 'border-neutral-200 dark:border-neutral-700 text-neutral-600'
                    }`}
                  >
                    Send as {participant.name.split(' ')[0]} (Left)
                  </button>
                </div>
              </div>

              {/* Optional Caption */}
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
                  className="flex-1 py-2 bg-[#0084fe] hover:bg-blue-600 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition shadow-xs"
                >
                  Send Photo
                </button>
              </div>
            </div>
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
