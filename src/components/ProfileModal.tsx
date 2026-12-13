import React, { useState, useRef } from 'react';
import { User, AutoReplyMode, AutoReplyConfig, Conversation, DeliveryStatus } from '../types';
import { Avatar } from './Avatar';
import { X, Phone, Video, Bell, Search, ShieldAlert, UserCheck, MapPin, Edit2, Upload, Check, Flame, Sparkles, CheckCircle2, Palette, Calendar, Maximize2, Minimize2, CheckCheck, Radio, Smile, Users, Mic, BookmarkCheck, Trash2 } from 'lucide-react';
import { showToast } from '../utils/toast';
import { getSamplePreview } from '../utils/autoReply';
import { SAMPLE_GROUP_TOPICS, generateRandomGroupMembers, compressImageFileToDataUrl } from '../utils/randomUsers';
import { MemberManager } from './MemberManager';
import { ProfileTwoSideSwitcher, ChatProfileFunctionsTable } from './ChatProfileFunctionsTable';

interface ProfileModalProps {
  user: User;
  onClose: () => void;
  onStartCall: (isVideo: boolean) => void;
  onStartGroupCall?: () => void;
  onStartLiveStream?: () => void;
  onEnsureGroupInvite?: () => void;
  onUpdateUser?: (updated: Partial<User>) => void;
  conversation?: Conversation;
  onUpdateConversation?: (updated: Partial<Conversation>) => void;
  onUpdateWallpaper?: (wallpaperUrl?: string) => void;
  onUpdateDefaultDeliveryStatus?: (status: DeliveryStatus) => void;
  onAddDateDivider?: (text: string) => void;
  onSaveChat?: () => void;
  onDeleteChat?: () => void;
  onOpenSmartCreator?: () => void;
  isPhoneScreenFit?: boolean;
  onTogglePhoneScreenFit?: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  user,
  onClose,
  onStartCall,
  onStartGroupCall,
  onStartLiveStream,
  onEnsureGroupInvite,
  onUpdateUser,
  conversation,
  onUpdateConversation,
  onUpdateWallpaper,
  onUpdateDefaultDeliveryStatus,
  onAddDateDivider,
  onSaveChat,
  onDeleteChat,
  onOpenSmartCreator,
  isPhoneScreenFit,
  onTogglePhoneScreenFit
}) => {
  const [profileModalSide, setProfileModalSide] = useState<'profile' | 'functions'>('profile');
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(
    conversation?.isGroup || conversation?.isChannel ? conversation.title : user.name
  );
  const [avatar, setAvatar] = useState(user.avatar);
  const [isOnline, setIsOnline] = useState<boolean>(user.isOnline ?? true);
  const [lastSeen, setLastSeen] = useState<string>(user.lastSeen || 'Active 2h ago');
  const [defaultDelivery, setDefaultDelivery] = useState<DeliveryStatus>(
    conversation?.defaultDeliveryStatus || 'read'
  );
  const profileWallpaperFileRef = useRef<HTMLInputElement>(null);

  // Active Group Chat Settings (only shown for created group chats)
  const isGroup = Boolean(conversation?.isGroup);
  const isChannel = Boolean(conversation?.isChannel);
  const [groupActive, setGroupActive] = useState<boolean>(conversation?.groupActive ?? false);
  const [groupTopic, setGroupTopic] = useState<string>(
    conversation?.groupTopic || SAMPLE_GROUP_TOPICS[0]
  );
  const [voiceNotesEnabled, setVoiceNotesEnabled] = useState<boolean>(
    conversation?.voiceNotesEnabled ?? false
  );
  const [groupMembers, setGroupMembers] = useState<User[]>(
    conversation?.groupMembers && conversation.groupMembers.length > 0
      ? conversation.groupMembers
      : generateRandomGroupMembers(4)
  );
  const [channelDescription, setChannelDescription] = useState<string>(
    conversation?.channelDescription || ''
  );
  const [subscribersCount, setSubscribersCount] = useState<number>(
    conversation?.subscribersCount ?? 1240
  );

  // Automated Replies State
  const [autoReplyEnabled, setAutoReplyEnabled] = useState(user.autoReply?.enabled ?? false);
  const [autoReplyMode, setAutoReplyMode] = useState<AutoReplyMode>(user.autoReply?.mode ?? 'cooperation');
  const [autoReplyDelay, setAutoReplyDelay] = useState<number>(user.autoReply?.delayMs ?? 1500);
  const [autoReplyCustom, setAutoReplyCustom] = useState<string>(user.autoReply?.customReply ?? '');

  const persistAutoReply = (config: AutoReplyConfig) => {
    onUpdateUser?.({ autoReply: config });
  };

  const handleToggleAutoReply = () => {
    const nextState = !autoReplyEnabled;
    setAutoReplyEnabled(nextState);
    const newConfig: AutoReplyConfig = {
      enabled: nextState,
      mode: autoReplyMode,
      delayMs: autoReplyDelay,
      customReply: autoReplyCustom
    };
    persistAutoReply(newConfig);
    const modeLabel =
      autoReplyMode === 'argument'
        ? 'Argument'
        : autoReplyMode === 'friend'
          ? 'Friend'
          : 'Co-operation';
    const modeEmoji =
      autoReplyMode === 'argument' ? '⚔️' : autoReplyMode === 'friend' ? '💬' : '🤝';
    showToast(
      nextState
        ? `Automated replies enabled (${modeLabel})`
        : `Automated replies disabled for ${user.name}`,
      nextState ? modeEmoji : '⏸️'
    );
  };

  const handleModeSelect = (mode: AutoReplyMode) => {
    setAutoReplyMode(mode);
    const newConfig: AutoReplyConfig = {
      enabled: autoReplyEnabled,
      mode,
      delayMs: autoReplyDelay,
      customReply: autoReplyCustom
    };
    persistAutoReply(newConfig);
    const modeLabel =
      mode === 'argument'
        ? 'Argument (Challenging)'
        : mode === 'friend'
          ? 'Friend (Natural Conversation)'
          : 'Co-operation (Collaborative)';
    const modeEmoji = mode === 'argument' ? '🔥' : mode === 'friend' ? '💬' : '🤝';
    showToast(`Auto-reply mode set to: ${modeLabel}`, modeEmoji);
  };

  const handleDelaySelect = (delayMs: number) => {
    setAutoReplyDelay(delayMs);
    const newConfig: AutoReplyConfig = {
      enabled: autoReplyEnabled,
      mode: autoReplyMode,
      delayMs,
      customReply: autoReplyCustom
    };
    persistAutoReply(newConfig);
  };

  const handleCustomReplyChange = (customReply: string) => {
    setAutoReplyCustom(customReply);
    const newConfig: AutoReplyConfig = {
      enabled: autoReplyEnabled,
      mode: autoReplyMode,
      delayMs: autoReplyDelay,
      customReply
    };
    persistAutoReply(newConfig);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onUpdateUser?.({
      name: name.trim(),
      avatar,
      isOnline,
      lastSeen: lastSeen.trim() || 'Active 2h ago',
      autoReply: {
        enabled: autoReplyEnabled,
        mode: autoReplyMode,
        delayMs: autoReplyDelay,
        customReply: autoReplyCustom
      }
    });
    if (conversation) {
      onUpdateConversation?.({
        title: name.trim(),
        isGroup,
        groupActive: isGroup ? groupActive : false,
        groupTopic: groupTopic.trim() || SAMPLE_GROUP_TOPICS[0],
        voiceNotesEnabled,
        groupMembers: isGroup || isChannel ? groupMembers : conversation.groupMembers,
        channelDescription: isChannel ? channelDescription.trim() : conversation.channelDescription,
        subscribersCount: isChannel ? Math.max(subscribersCount, groupMembers.length) : conversation.subscribersCount
      });
    }
    setIsEditing(false);
    showToast('Profile settings saved', '✅');
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 360, 0.8);
      setAvatar(dataUrl);
      showToast('Profile photo updated from device', '🖼️');
    } catch {
      showToast('Could not read image file', '⚠️');
    }
  };

  const handleProfileWallpaperUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await compressImageFileToDataUrl(file, 900, 0.8);
      onUpdateWallpaper?.(url);
      showToast('Chat background image updated from device', '🖼️');
    } catch {
      showToast('Could not load wallpaper image', '⚠️');
    }
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/60 backdrop-blur-xs select-none overflow-y-auto overscroll-contain">
      <div className="relative w-full max-w-sm max-h-[90dvh] flex flex-col bg-white dark:bg-neutral-900 rounded-3xl overflow-hidden shadow-2xl border border-neutral-200 dark:border-neutral-800 animate-in fade-in zoom-in-95 duration-150">
        {/* Scrollable Container */}
        <div className="overflow-y-auto overscroll-contain touch-pan-y no-scrollbar flex-1 min-h-0 pb-4">
          {/* Cover gradient */}
          <div className="h-28 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 relative shrink-0">
            <button
              onClick={onClose}
              className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/30 hover:bg-black/50 text-white flex items-center justify-center transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

        {/* Profile Card Body */}
        <div className="px-6 pb-6 pt-0 flex flex-col items-center text-center -mt-14">
          <div className="relative group">
            <Avatar
              src={avatar}
              name={name}
              size="2xl"
              border
              className="shadow-xl"
            />
            {isEditing ? (
              <label
                htmlFor="profile-avatar-upload"
                className="absolute -bottom-1 -right-1 bg-[#0084fe] text-white p-2 rounded-full shadow-md cursor-pointer hover:bg-blue-600 transition"
                title="Upload new photo"
              >
                <Upload className="w-4 h-4" />
                <input
                  id="profile-avatar-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            ) : (
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                className="absolute -bottom-1 -right-1 bg-[#0084fe] text-white p-2 rounded-full shadow-md cursor-pointer hover:bg-blue-600 transition"
                title="Change profile photo & name"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {isEditing ? (
            <form onSubmit={handleSave} className="w-full mt-4 space-y-3">
              <div>
                <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 text-left mb-1">
                  Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-1.5 bg-neutral-100 dark:bg-neutral-800 rounded-xl text-sm font-semibold text-neutral-900 dark:text-white border border-neutral-300 dark:border-neutral-700 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 text-left mb-1">
                  Or Photo URL
                </label>
                <input
                  type="text"
                  value={avatar}
                  onChange={(e) => setAvatar(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-1.5 bg-neutral-100 dark:bg-neutral-800 rounded-xl text-xs text-neutral-900 dark:text-white border border-neutral-300 dark:border-neutral-700 outline-none"
                />
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setName(conversation?.isGroup || conversation?.isChannel ? conversation.title : user.name);
                    setAvatar(user.avatar);
                    setIsEditing(false);
                  }}
                  className="flex-1 py-1.5 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-1.5 bg-[#0084fe] text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1"
                >
                  <Check className="w-4 h-4" />
                  <span>Save</span>
                </button>
              </div>
              {(onSaveChat || onDeleteChat) && (
                <div className="flex items-center gap-2">
                  {onSaveChat && (
                    <button
                      type="button"
                      onClick={() => onSaveChat()}
                      className="flex-1 py-2 rounded-xl bg-[#0084fe]/12 hover:bg-[#0084fe]/20 text-[#0084fe] text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <BookmarkCheck className="w-3.5 h-3.5" />
                      <span>Save Chat</span>
                    </button>
                  )}
                  {onDeleteChat && (
                    <button
                      type="button"
                      onClick={() => onDeleteChat()}
                      className="flex-1 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Chat</span>
                    </button>
                  )}
                </div>
              )}
            </form>
          ) : (
            <>
              <div className="flex items-center gap-2 mt-3">
                <h2 className="text-xl font-bold text-neutral-900 dark:text-white">
                  {user.name}
                </h2>
                <button
                  onClick={() => setIsEditing(true)}
                  className="p-1 rounded-full text-neutral-400 hover:text-[#0084fe] hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
                  title="Edit name & photo"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
              </div>

              <span className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">
                {user.handle}
              </span>

              {user.bio && (
                <p className="text-sm text-neutral-700 dark:text-neutral-300 mt-2 font-normal italic">
                  "{user.bio}"
                </p>
              )}

              {user.location && (
                <div className="flex items-center gap-1 text-xs text-neutral-500 dark:text-neutral-400 mt-2">
                  <MapPin className="w-3.5 h-3.5 text-neutral-400" />
                  <span>{user.location}</span>
                </div>
              )}

              {onSaveChat && (
                <div className="flex items-center gap-2 mt-2.5">
                  <button
                    type="button"
                    onClick={() => setIsEditing(true)}
                    className="px-3 py-1.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-[#0084fe]" />
                    <span>Change Photo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSaveChat()}
                    className="px-3 py-1.5 rounded-xl bg-[#0084fe]/15 hover:bg-[#0084fe]/25 text-[#0084fe] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <BookmarkCheck className="w-3.5 h-3.5" />
                    <span>Save Chat</span>
                  </button>
                </div>
              )}
            </>
          )}

          {/* Two-Side Switcher: Profile & Photo <-> Chat Functions Table */}
          <div className="w-full mt-4 space-y-3">
            <ProfileTwoSideSwitcher
              activeSide={profileModalSide}
              onChangeSide={setProfileModalSide}
              accentHex="#0084fe"
            />
          </div>

          <input
            ref={profileWallpaperFileRef}
            type="file"
            accept="image/*"
            onChange={handleProfileWallpaperUpload}
            className="hidden"
          />

          {profileModalSide === 'functions' ? (
            <div className="w-full mt-3">
              <ChatProfileFunctionsTable
                accentHex="#0084fe"
                onOpenSmartCreator={
                  onOpenSmartCreator
                    ? () => {
                        onClose();
                        onOpenSmartCreator();
                      }
                    : undefined
                }
                onChangePhoto={() => {
                  setProfileModalSide('profile');
                  setIsEditing(true);
                }}
                onAddDateDivider={
                  onAddDateDivider
                    ? () => {
                        onAddDateDivider('TODAY');
                        showToast('Date divider added to conversation', '📅');
                      }
                    : undefined
                }
                autoCreateDivider={Boolean(conversation?.autoCreateDivider)}
                onToggleAutoCreateDivider={
                  onUpdateConversation
                    ? () => {
                        const next = !conversation?.autoCreateDivider;
                        onUpdateConversation({ autoCreateDivider: next });
                        showToast(next ? 'Auto-create divider enabled' : 'Auto-create divider disabled', '📅');
                      }
                    : undefined
                }
                isPinned={Boolean(conversation?.isPinned)}
                onTogglePin={
                  onUpdateConversation
                    ? () => {
                        onUpdateConversation({ isPinned: !conversation?.isPinned });
                        showToast(conversation?.isPinned ? 'Unpinned chat' : 'Pinned chat', '📌');
                      }
                    : undefined
                }
                hasWallpaper={Boolean(conversation?.wallpaper)}
                onChangeWallpaper={() => profileWallpaperFileRef.current?.click()}
                onResetWallpaper={
                  conversation?.wallpaper
                    ? () => {
                        onUpdateWallpaper?.('');
                        showToast('Chat background reset to default', '🎨');
                      }
                    : undefined
                }
                onStartAudioCall={() => {
                  onClose();
                  onStartCall(false);
                }}
                onStartVideoCall={() => {
                  onClose();
                  onStartCall(true);
                }}
                onSaveChat={onSaveChat}
                onDeleteChat={onDeleteChat}
              />
            </div>
          ) : (
            <>

          {/* Social Proof info */}
          <div className="w-full bg-neutral-50 dark:bg-neutral-800/60 rounded-2xl p-3 mt-4 border border-neutral-100 dark:border-neutral-800">
            <div className="flex items-center justify-between text-xs text-neutral-600 dark:text-neutral-400 font-medium">
              <span className="flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-[#0084fe]" />
                Friends on Facebook
              </span>
              <span>{user.mutualFriends || 24} mutual friends</span>
            </div>
          </div>

          {/* Quick Action Buttons */}
          <div className="grid grid-cols-3 gap-2 w-full mt-4">
            <button
              onClick={() => onStartCall(false)}
              className="flex flex-col items-center justify-center py-2.5 px-2 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 rounded-xl transition text-neutral-800 dark:text-neutral-200"
            >
              <Phone className="w-5 h-5 text-[#0084fe] mb-1" />
              <span className="text-xs font-semibold">Audio</span>
            </button>

            <button
              onClick={() => onStartCall(true)}
              className="flex flex-col items-center justify-center py-2.5 px-2 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 rounded-xl transition text-neutral-800 dark:text-neutral-200"
            >
              <Video className="w-5 h-5 text-[#0084fe] mb-1" />
              <span className="text-xs font-semibold">Video</span>
            </button>

            <button
              onClick={() => showToast(`Notifications for ${user.name} muted`, "🔕")}
              className="flex flex-col items-center justify-center py-2.5 px-2 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 rounded-xl transition text-neutral-800 dark:text-neutral-200"
            >
              <Bell className="w-5 h-5 text-neutral-500 mb-1" />
              <span className="text-xs font-semibold">Mute</span>
            </button>
          </div>

          {(isGroup || isChannel) && (
            <div className="grid grid-cols-2 gap-2 w-full mt-2">
              {isGroup && onStartGroupCall && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onStartGroupCall();
                  }}
                  className="col-span-2 py-2 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <Users className="w-4 h-4" />
                  <span>Start Group Call</span>
                </button>
              )}
              {isChannel && !isGroup && onStartLiveStream && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onStartLiveStream();
                  }}
                  className="col-span-2 py-2 px-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-600 dark:text-rose-300 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <Radio className="w-4 h-4" />
                  <span>Start Live Stream</span>
                </button>
              )}
            </div>
          )}

          {/* Action List */}
          <div className="w-full mt-4 space-y-2 text-left text-sm text-neutral-700 dark:text-neutral-300">
            <button
              onClick={() => showToast(`Search in conversation with ${user.name} ready`, "🔍")}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
            >
              <Search className="w-4 h-4 text-neutral-500" />
              <span>Search in conversation</span>
            </button>

            {/* ================= CHAT QUICK CONTROLS & BACKGROUND IMAGE FROM DEVICE ================= */}
            <div className="w-full bg-neutral-50 dark:bg-neutral-800/80 rounded-2xl p-3.5 border border-neutral-200/90 dark:border-neutral-700/80 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5">
                  <Palette className="w-4 h-4 text-[#0084fe]" />
                  <span>Chat Quick Controls</span>
                </span>
                <span className="text-[10px] text-neutral-400 font-semibold uppercase tracking-wider">
                  Toolbar Actions
                </span>
              </div>

              {/* Chat Background Image from Device */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300">
                    Chat Background Image
                  </span>
                  {conversation?.wallpaper && (
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateWallpaper?.('');
                        showToast("Chat background reset to default", "🎨");
                      }}
                      className="text-[10px] text-red-500 hover:underline font-semibold"
                    >
                      Reset
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2.5">
                  {conversation?.wallpaper ? (
                    <div className="w-14 h-10 rounded-lg overflow-hidden border border-[#0084fe] shrink-0">
                      <img
                        src={conversation.wallpaper}
                        alt="Chat Wallpaper"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="w-14 h-10 rounded-lg bg-neutral-200 dark:bg-neutral-700 flex items-center justify-center text-[10px] text-neutral-500 shrink-0 font-medium">
                      Default
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => profileWallpaperFileRef.current?.click()}
                    className="flex-1 py-1.5 px-3 bg-white dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border border-neutral-300 dark:border-neutral-600 transition"
                  >
                    <Upload className="w-3.5 h-3.5 text-[#0084fe]" />
                    <span>{conversation?.wallpaper ? 'Change from Device' : 'Add Image from Device'}</span>
                  </button>
                </div>
              </div>

              {/* Insert Date Divider shortcut & Auto-Create Divider */}
              <div className="space-y-2 pt-2 border-t border-neutral-200 dark:border-neutral-700">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-neutral-600 dark:text-neutral-400 font-medium">
                    Date Divider Shortcut
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onAddDateDivider?.('TODAY');
                      showToast("Date divider added to conversation", "📅");
                    }}
                    className="text-xs text-[#0084fe] hover:underline font-semibold flex items-center gap-1"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    <span>+ Date Divider</span>
                  </button>
                </div>
                {onUpdateConversation && (
                  <div className="flex items-center justify-between">
                    <div className="text-left">
                      <span className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block">
                        Auto-Create Date Divider
                      </span>
                      <span className="text-[10px] text-neutral-400">
                        Automatically insert TODAY divider when messaging
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const next = !conversation?.autoCreateDivider;
                        onUpdateConversation({ autoCreateDivider: next });
                        showToast(next ? 'Auto-create divider enabled' : 'Auto-create divider disabled', '📅');
                      }}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                        conversation?.autoCreateDivider
                          ? 'bg-[#0084fe] text-white'
                          : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-200'
                      }`}
                    >
                      {conversation?.autoCreateDivider ? 'On' : 'Off'}
                    </button>
                  </div>
                )}
              </div>

              {/* Phone Screen Fit toggle in profile */}
              {onTogglePhoneScreenFit && (
                <div className="flex items-center justify-between pt-2 border-t border-neutral-200 dark:border-neutral-700">
                  <div className="text-left">
                    <span className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block">
                      Screen Display Fit
                    </span>
                    <span className="text-[10px] text-neutral-400">
                      {isPhoneScreenFit ? 'Fits user phone screen' : 'Phone frame mockup'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={onTogglePhoneScreenFit}
                    className="px-2.5 py-1 rounded-lg text-xs font-bold bg-[#0084fe] text-white flex items-center gap-1 shadow-2xs hover:bg-blue-600 transition"
                  >
                    {isPhoneScreenFit ? (
                      <>
                        <Minimize2 className="w-3 h-3" />
                        <span>Phone Frame</span>
                      </>
                    ) : (
                      <>
                        <Maximize2 className="w-3 h-3" />
                        <span>Fit Screen</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* User Online Status & Chat Delivery Status Controls */}
              <div className="pt-2 border-t border-neutral-200 dark:border-neutral-700 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="text-left">
                    <span className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 flex items-center gap-1">
                      <Radio className={`w-3.5 h-3.5 ${isOnline ? 'text-emerald-500' : 'text-neutral-400'}`} />
                      <span>Contact Online Status</span>
                    </span>
                    <span className="text-[10px] text-neutral-400">
                      {isOnline ? 'Showing Active now' : lastSeen}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !isOnline;
                      setIsOnline(next);
                      onUpdateUser?.({ isOnline: next, lastSeen: lastSeen.trim() || 'Active 2h ago' });
                      showToast(next ? `${user.name} is now Online` : `${user.name} set to Offline`, next ? '🟢' : '⚪');
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                      isOnline
                        ? 'bg-emerald-500 text-white'
                        : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-200'
                    }`}
                  >
                    {isOnline ? 'Online' : 'Offline'}
                  </button>
                </div>

                {!isOnline && (
                  <input
                    type="text"
                    value={lastSeen}
                    onChange={(e) => {
                      setLastSeen(e.target.value);
                      onUpdateUser?.({ isOnline: false, lastSeen: e.target.value });
                    }}
                    placeholder="e.g. Active 2h ago"
                    className="w-full px-2.5 py-1 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs"
                  />
                )}

                {onUpdateDefaultDeliveryStatus && (
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 flex items-center gap-1">
                      <CheckCheck className="w-3.5 h-3.5 text-[#0084fe]" />
                      <span>Chat Delivery Status</span>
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
                          onClick={() => {
                            setDefaultDelivery(opt.id);
                            onUpdateDefaultDeliveryStatus(opt.id);
                            showToast(`Delivery status set to ${opt.label}`, '✓');
                          }}
                          className={`py-1.5 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                            defaultDelivery === opt.id
                              ? 'bg-[#0084fe] border-[#0084fe] text-white'
                              : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* ================= ACTIVE GROUP DISCUSSIONS (ONLY FOR CREATED GROUP CHATS) ================= */}
            {isGroup && (
              <div className="w-full bg-neutral-50 dark:bg-neutral-800/80 rounded-2xl p-3.5 border border-neutral-200/90 dark:border-neutral-700/80 shadow-2xs space-y-3 text-left">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-[#0084fe] flex items-center justify-center shrink-0">
                      <Users className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="font-bold text-xs text-neutral-900 dark:text-white block">
                        Active Group Discussions
                      </span>
                      <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        Live member replies &amp; topic chat
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={groupActive}
                    onClick={() => {
                      const next = !groupActive;
                      setGroupActive(next);
                      onUpdateConversation?.({
                        groupActive: next,
                        groupTopic: groupTopic.trim() || SAMPLE_GROUP_TOPICS[0],
                        voiceNotesEnabled,
                        groupMembers
                      });
                      showToast(next ? 'Active Group Discussions enabled' : 'Active Group Discussions paused', next ? '👥' : '⏸️');
                    }}
                    className={`w-11 h-6 flex items-center rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                      groupActive ? 'bg-[#0084fe]' : 'bg-neutral-300 dark:bg-neutral-700'
                    }`}
                  >
                    <div
                      className={`bg-white w-5 h-5 rounded-full shadow-md transform transition-transform ${
                        groupActive ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Group Invite Code Share Row */}
                {conversation?.groupInviteCode ? (
                  <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/25">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 block">
                        Group Invite Code (Others Can Join)
                      </span>
                      <span className="font-mono text-xs font-extrabold text-neutral-900 dark:text-white tracking-widest">
                        {conversation.groupInviteCode}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        try {
                          navigator.clipboard?.writeText(conversation.groupInviteCode || '');
                        } catch {}
                        showToast(`Group code ${conversation.groupInviteCode} copied!`, '📋');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                    >
                      Copy Code
                    </button>
                  </div>
                ) : (
                  onEnsureGroupInvite && (
                    <button
                      type="button"
                      onClick={onEnsureGroupInvite}
                      className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                    >
                      Generate Group Invite Code So Others Can Join
                    </button>
                  )
                )}

                {groupActive && (
                  <div className="space-y-2.5 pt-2 border-t border-neutral-200/80 dark:border-neutral-700/80">
                    <div>
                      <label className="block text-[11px] font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                        Group Discussion Topic
                      </label>
                      <input
                        type="text"
                        value={groupTopic}
                        onChange={(e) => {
                          setGroupTopic(e.target.value);
                          onUpdateConversation?.({ groupTopic: e.target.value });
                        }}
                        placeholder="e.g. Beginners trading..."
                        className="w-full px-2.5 py-1.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-xs outline-none focus:ring-2 focus:ring-[#0084fe]"
                      />
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {SAMPLE_GROUP_TOPICS.slice(0, 4).map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => {
                              setGroupTopic(t);
                              onUpdateConversation?.({ groupTopic: t });
                            }}
                            className={`text-[10px] px-2 py-0.5 rounded-full border transition cursor-pointer ${
                              groupTopic === t
                                ? 'bg-[#0084fe] border-[#0084fe] text-white font-bold'
                                : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300'
                            }`}
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Voice notes setting ONLY inside Active Group Discussions */}
                    <div className="flex items-center justify-between pt-1">
                      <div>
                        <span className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                          <Mic className="w-3.5 h-3.5 text-[#0084fe]" />
                          <span>Narrated Voice Notes</span>
                        </span>
                        <span className="text-[10px] text-neutral-400 block">
                          Members occasionally drop voice notes
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const next = !voiceNotesEnabled;
                          setVoiceNotesEnabled(next);
                          onUpdateConversation?.({ voiceNotesEnabled: next });
                          showToast(next ? 'Narrated voice notes enabled' : 'Narrated voice notes disabled', next ? '🎙️' : '🔇');
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer ${
                          voiceNotesEnabled
                            ? 'bg-[#0084fe] text-white'
                            : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-600 dark:text-neutral-300'
                        }`}
                      >
                        {voiceNotesEnabled ? 'On 🎙️' : 'Off'}
                      </button>
                    </div>

                    <div className="pt-1 border-t border-neutral-200/80 dark:border-neutral-700/80">
                      <MemberManager
                        members={groupMembers}
                        onChange={(next) => {
                          setGroupMembers(next);
                          onUpdateConversation?.({ groupMembers: next });
                        }}
                        label="Group Members"
                        accent="blue"
                      />
                    </div>
                  </div>
                )}

                {!groupActive && (
                  <div className="pt-2 border-t border-neutral-200/80 dark:border-neutral-700/80">
                    <MemberManager
                      members={groupMembers}
                      onChange={(next) => {
                        setGroupMembers(next);
                        onUpdateConversation?.({ groupMembers: next });
                      }}
                      label="Group Members"
                      accent="blue"
                    />
                  </div>
                )}
              </div>
            )}

            {/* ================= CHANNEL SETTINGS (ONLY FOR CHANNELS) ================= */}
            {isChannel && (
              <div className="w-full bg-neutral-50 dark:bg-neutral-800/80 rounded-2xl p-3.5 border border-neutral-200/90 dark:border-neutral-700/80 shadow-2xs space-y-2.5 text-left">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-300 flex items-center justify-center shrink-0">
                    <Radio className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-bold text-xs text-neutral-900 dark:text-white block">
                      Channel Settings
                    </span>
                    <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      Broadcast description, members &amp; subscribers
                    </span>
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                    Channel Description
                  </label>
                  <textarea
                    rows={2}
                    value={channelDescription}
                    onChange={(e) => {
                      setChannelDescription(e.target.value);
                      onUpdateConversation?.({ channelDescription: e.target.value });
                    }}
                    placeholder="What subscribers get in this channel..."
                    className="w-full px-2.5 py-1.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-xs outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                    Subscribers Count
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={subscribersCount}
                    onChange={(e) => {
                      const val = Math.max(1, Number(e.target.value) || 1);
                      setSubscribersCount(val);
                      onUpdateConversation?.({ subscribersCount: val });
                    }}
                    className="w-full px-2.5 py-1.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-xs outline-none"
                  />
                </div>
                <div className="pt-1 border-t border-neutral-200/80 dark:border-neutral-700/80">
                  <MemberManager
                    members={groupMembers}
                    onChange={(next) => {
                      setGroupMembers(next);
                      const nextSubs = Math.max(subscribersCount, next.length);
                      setSubscribersCount(nextSubs);
                      onUpdateConversation?.({
                        groupMembers: next,
                        subscribersCount: nextSubs
                      });
                    }}
                    label="Channel Members"
                    accent="purple"
                  />
                </div>
              </div>
            )}

            {/* ================= AUTOMATED REPLIES SETTING (BEFORE BLOCK/REPORT) ================= */}
            <div className="w-full bg-neutral-50 dark:bg-neutral-800/80 rounded-2xl p-3.5 border border-neutral-200/90 dark:border-neutral-700/80 shadow-2xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
                    autoReplyEnabled
                      ? autoReplyMode === 'argument'
                        ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400'
                        : autoReplyMode === 'friend'
                          ? 'bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400'
                          : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400'
                      : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-500'
                  }`}>
                    {autoReplyMode === 'argument' && autoReplyEnabled ? (
                      <Flame className="w-4 h-4" />
                    ) : autoReplyMode === 'friend' && autoReplyEnabled ? (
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
                      {autoReplyEnabled && (
                        <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full uppercase tracking-wider ${
                          autoReplyMode === 'argument'
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-300'
                            : autoReplyMode === 'friend'
                              ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/60 dark:text-blue-300'
                              : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300'
                        }`}>
                          {autoReplyMode}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      Direct contextual responses & conversation mode
                    </p>
                  </div>
                </div>

                {/* iOS-style toggle */}
                <button
                  type="button"
                  role="switch"
                  aria-checked={autoReplyEnabled}
                  onClick={handleToggleAutoReply}
                  className={`w-11 h-6 flex items-center rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                    autoReplyEnabled ? 'bg-[#0084fe]' : 'bg-neutral-300 dark:bg-neutral-700'
                  }`}
                  title={autoReplyEnabled ? 'Disable automated replies' : 'Enable automated replies'}
                >
                  <div
                    className={`bg-white w-5 h-5 rounded-full shadow-md transform transition-transform ${
                      autoReplyEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Sub-settings visible when enabled */}
              {autoReplyEnabled && (
                <div className="mt-3 pt-3 border-t border-neutral-200/70 dark:border-neutral-700/70 space-y-3 animate-in fade-in duration-150">
                  <div>
                    <label className="block text-[11px] font-bold text-neutral-700 dark:text-neutral-300 mb-1.5 uppercase tracking-wider">
                      Conversation Mode
                    </label>
                    <div className="space-y-1.5">
                      {/* Friend Mode */}
                      <button
                        type="button"
                        onClick={() => handleModeSelect('friend')}
                        className={`w-full p-2.5 rounded-xl border text-left transition flex items-start justify-between gap-2 ${
                          autoReplyMode === 'friend'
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
                        {autoReplyMode === 'friend' && (
                          <Check className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 stroke-[3] shrink-0 mt-0.5" />
                        )}
                      </button>

                      <div className="grid grid-cols-2 gap-2">
                        {/* Co-operation Mode */}
                        <button
                          type="button"
                          onClick={() => handleModeSelect('cooperation')}
                          className={`p-2 rounded-xl border text-left transition flex flex-col justify-between ${
                            autoReplyMode === 'cooperation'
                              ? 'bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-700 text-emerald-950 dark:text-emerald-100 ring-2 ring-emerald-400/30'
                              : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700 hover:border-neutral-300 text-neutral-800 dark:text-neutral-200'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-bold text-xs flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Co-operation
                            </span>
                            {autoReplyMode === 'cooperation' && (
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
                          onClick={() => handleModeSelect('argument')}
                          className={`p-2 rounded-xl border text-left transition flex flex-col justify-between ${
                            autoReplyMode === 'argument'
                              ? 'bg-rose-50/80 dark:bg-rose-950/40 border-rose-400 dark:border-rose-700 text-rose-950 dark:text-rose-100 ring-2 ring-rose-400/30'
                              : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700 hover:border-neutral-300 text-neutral-800 dark:text-neutral-200'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-bold text-xs flex items-center gap-1 text-rose-600 dark:text-rose-400">
                              <Flame className="w-3.5 h-3.5" />
                              Argument
                            </span>
                            {autoReplyMode === 'argument' && (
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

                  {/* Sample Live Preview */}
                  <div className="p-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-700/80 text-xs">
                    <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block mb-1">
                      Setup Preview ({autoReplyMode}):
                    </span>
                    <p className={`italic text-[11px] leading-snug ${
                      autoReplyMode === 'argument'
                        ? 'text-rose-700 dark:text-rose-300'
                        : autoReplyMode === 'friend'
                          ? 'text-blue-700 dark:text-blue-300'
                          : 'text-emerald-700 dark:text-emerald-300'
                    }`}>
                      {autoReplyCustom.trim()
                        ? `“${autoReplyCustom.trim()}”`
                        : getSamplePreview(autoReplyMode)}
                    </p>
                  </div>

                  {/* Reply Speed Delay */}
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
                          onClick={() => handleDelaySelect(d.val)}
                          className={`flex-1 py-1 text-[11px] font-bold rounded-lg border transition ${
                            autoReplyDelay === d.val
                              ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 border-neutral-900'
                              : 'bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700'
                          }`}
                        >
                          {d.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Custom Reply Override Optional */}
                  <div>
                    <label className="block text-[11px] font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                      Custom Fixed Reply (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="Leave empty for direct contextual AI replies..."
                      value={autoReplyCustom}
                      onChange={(e) => handleCustomReplyChange(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-neutral-900 rounded-xl text-xs text-neutral-900 dark:text-white border border-neutral-200 dark:border-neutral-700 outline-none"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Block or Report Button */}
            <button
              onClick={() => showToast(`${user.name} reported to safety team`, "🛡️")}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-red-50 dark:hover:bg-red-950/30 text-red-600 transition"
            >
              <ShieldAlert className="w-4 h-4 text-red-500" />
              <span>Block or Report</span>
            </button>
          </div>
          </>
          )}
        </div>
        </div>
      </div>
    </div>
  );
};
