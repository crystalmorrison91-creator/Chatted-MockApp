import React from 'react';
import { Conversation, Story, User, AuthUser, OlderMessageItem } from '../types';
import { Avatar } from './Avatar';
import { Edit, X, UserPlus, Info, MessageCircle, Plus, MapPin, RefreshCw, Clock, Users, Radio, Video, Trash2, Sparkles, FileText } from 'lucide-react';
import { showToast } from '../utils/toast';

interface InboxViewProps {
  conversations: Conversation[];
  stories: Story[];
  currentUser: User;
  recommendedFriends: User[];
  moreUsers?: User[];
  olderMessages?: OlderMessageItem[];
  authUser?: AuthUser | null;
  activeFilter: 'all' | 'unread' | 'groups' | 'channels';
  onFilterChange: (filter: 'all' | 'unread' | 'groups' | 'channels') => void;
  onSelectChat: (chatId: string) => void;
  onDeleteChat?: (chatId: string) => void;
  onOpenHistoryGenerator?: () => void;
  onOpenMetaAi: () => void;
  onSelectStory: (index: number) => void;
  onCreateStory: () => void;
  onAutoGenerateStories?: () => void;
  onDeleteStory?: (storyId: string) => void;
  onComposeNew: () => void;
  onStartChat?: (user: User) => void;
  onAddFriend: (user: User) => void;
  onDismissFriend: (userId: string) => void;
  onRefreshDiscovery?: () => void;
  onSwitchApp?: () => void;
  onOpenWallet?: () => void;
  onOpenAdmin?: () => void;
  onOpenProfile?: () => void;
  onStartGroupCall?: () => void;
  onStartLiveStream?: () => void;
  onJoinLiveStream?: () => void;
  onJoinGroup?: () => void;
  showStatusBar?: boolean;
  onAutoGenerateChats?: () => void;
  onOpenSmartCreator?: () => void;
}

export const InboxView: React.FC<InboxViewProps> = ({
  conversations,
  stories,
  currentUser,
  recommendedFriends,
  moreUsers = [],
  olderMessages = [],
  activeFilter,
  onFilterChange,
  onSelectChat,
  onDeleteChat,
  onOpenHistoryGenerator,
  onOpenMetaAi,
  onSelectStory,
  onCreateStory,
  onAutoGenerateStories,
  onDeleteStory,
  onComposeNew,
  onStartChat,
  onAddFriend,
  onDismissFriend,
  onRefreshDiscovery,
  onSwitchApp,
  onOpenProfile,
  onStartGroupCall,
  onStartLiveStream,
  onJoinLiveStream,
  onJoinGroup,
  showStatusBar = true,
  onAutoGenerateChats,
  onOpenSmartCreator
}) => {
  // Filter logic
  const filteredChats = conversations.filter((chat) => {
    if (activeFilter === 'unread') return chat.unread || chat.unreadCount > 0;
    if (activeFilter === 'groups') return chat.isGroup;
    if (activeFilter === 'channels') return Boolean(chat.isChannel);
    return true;
  });

  // Automatically collect older historical messages from conversations for the "Old Messages" section
  const derivedOlderMessages: OlderMessageItem[] = React.useMemo(() => {
    if (olderMessages && olderMessages.length > 0) return olderMessages;
    const items: OlderMessageItem[] = [];
    conversations.forEach((conv) => {
      const nonDivider = conv.messages.filter((m) => !m.dateDivider && m.sender !== 'system' && m.text);
      if (nonDivider.length > 0) {
        const earliest = nonDivider[0];
        items.push({
          id: `old-${conv.id}-${earliest.id}`,
          chatId: conv.id,
          contactName: conv.title,
          avatar: conv.participant.avatar,
          preview: earliest.text,
          timeLabel: conv.lastMessageTime || earliest.time || 'Earlier',
          isGroup: conv.isGroup
        });
      }
    });
    return items.slice(0, 6);
  }, [conversations, olderMessages]);

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100">
      {/* iOS Status Bar (Removed when Phone Screen View / Fit mode is on) */}
      {showStatusBar && (
        <div className="px-6 pt-3 pb-1 flex justify-between items-center text-sm font-semibold select-none">
          <span className="flex items-center gap-1 font-bold text-base">
            9:21 <span className="text-xs">🌙</span>
          </span>
          <div className="flex items-center gap-1.5 text-neutral-900 dark:text-neutral-100">
            {/* Signal */}
            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
              <path d="M12 3c-4.97 0-9 4.03-9 9 0 2.12.74 4.07 1.97 5.61L4.35 20.7a1 1 0 0 0 1.25 1.25l3.09-.62C10.23 21.68 11.1 22 12 22c4.97 0 9-4.03 9-9s-4.03-9-9-9z" />
            </svg>
            {/* Wifi */}
            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
              <path d="M12 4C7.31 4 3.07 5.9 0 8.98L12 21 24 8.98A16.88 16.88 0 0 0 12 4z" />
            </svg>
            {/* Battery */}
            <div className="w-6 h-3 border border-neutral-400 dark:border-neutral-500 rounded-xs p-0.5 flex items-center">
              <div className="w-4/5 h-full bg-neutral-900 dark:bg-white rounded-2xs" />
            </div>
          </div>
        </div>
      )}

      {/* Top Title & Actions */}
      <div
        className={`px-4 ${
          showStatusBar ? 'py-2' : 'pt-[max(1rem,env(safe-area-inset-top))] pb-2'
        } flex items-center justify-between`}
      >
        <h1 className="text-3xl font-extrabold tracking-tight text-[#0064e0] font-sans lowercase select-none">
          messenger
        </h1>
        <div className="flex items-center gap-2">
          <button
            onClick={onComposeNew}
            className="w-9 h-9 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center text-neutral-800 dark:text-neutral-200 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition cursor-pointer"
            title="New message"
          >
            <Edit className="w-4.5 h-4.5" />
          </button>
          <button
            onClick={onSwitchApp}
            className="relative w-9 h-9 rounded-full bg-gradient-to-tr from-[#25d366]/20 to-[#0084fe]/20 dark:from-[#25d366]/30 dark:to-[#0084fe]/30 border border-[#25d366]/40 dark:border-[#25d366]/50 flex items-center justify-center text-neutral-800 dark:text-neutral-200 hover:scale-105 active:scale-95 transition-all shadow-xs group cursor-pointer"
            title="Switch App (7 Apps · iPhone & Android)"
          >
            {/* WhatsApp App Switcher Icon */}
            <svg className="w-5 h-5 fill-[#25d366] transition-transform group-hover:rotate-12" viewBox="0 0 24 24">
              <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.711 2.598 2.669-.699c.969.529 1.764.78 2.791.78 3.181 0 5.767-2.586 5.768-5.766 0-3.18-2.586-5.766-5.768-5.766zm9.969 5.766c0 5.485-4.457 9.943-9.969 9.943-1.69 0-3.32-.43-4.78-1.229l-5.251 1.348 1.405-5.118c-.899-1.528-1.374-3.267-1.374-4.944 0-5.485 4.457-9.938 9.969-9.938s10 4.453 10 9.938z" />
            </svg>
            <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-[#25d366] rounded-full border-2 border-white dark:border-neutral-900 shadow-xs flex items-center justify-center text-[7px] text-white font-extrabold animate-pulse">
              ⇄
            </span>
          </button>
        </div>
      </div>

      {/* Scrollable Main Area */}
      <div className="flex-1 overflow-y-auto no-scrollbar pb-28">
        {/* Meta AI Search Bar */}
        <div className="px-4 py-1.5">
          <div
            onClick={onOpenMetaAi}
            className="flex items-center gap-2.5 bg-neutral-100 dark:bg-neutral-800 rounded-2xl px-3 py-2 cursor-pointer hover:bg-neutral-200/80 dark:hover:bg-neutral-700/80 transition"
          >
            <div className="w-5 h-5 rounded-full border-2 border-indigo-500 border-t-pink-500 border-r-blue-500 flex items-center justify-center shrink-0">
              <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full" />
            </div>
            <span className="text-neutral-500 dark:text-neutral-400 text-sm font-normal">
              Ask Meta AI or Search
            </span>
          </div>
        </div>

        {/* Stories Tray */}
        <div className="flex items-center gap-3.5 px-4 py-3 overflow-x-auto no-scrollbar">
          {/* Create story item */}
          <div
            onClick={onCreateStory}
            className="flex flex-col items-center shrink-0 cursor-pointer group"
          >
            <div className="relative w-14 h-14 rounded-full aspect-square">
              <Avatar
                src={currentUser.avatar}
                name={currentUser.name}
                size="lg"
                className="w-14 h-14 rounded-full aspect-square overflow-hidden"
              />
              <div className="absolute -bottom-0.5 -right-0.5 bg-white dark:bg-neutral-900 rounded-full p-0.5">
                <div className="w-5 h-5 bg-[#0084fe] rounded-full flex items-center justify-center font-bold text-white text-xs">
                  +
                </div>
              </div>
            </div>
            <span className="text-[11px] text-neutral-700 dark:text-neutral-300 mt-1.5 font-medium">
              Create story
            </span>
          </div>

          {/* Auto-Generate Friends' Stories */}
          {onAutoGenerateStories && (
            <div
              onClick={onAutoGenerateStories}
              className="flex flex-col items-center shrink-0 cursor-pointer group"
              title="Auto-generate friends' stories"
            >
              <div className="w-14 h-14 rounded-full aspect-square bg-gradient-to-tr from-[#0084fe] to-indigo-500 text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                <Sparkles className="w-6 h-6" />
              </div>
              <span className="text-[11px] text-[#0084fe] mt-1.5 font-semibold truncate w-14 text-center">
                Auto Story
              </span>
            </div>
          )}

          {/* Friend stories */}
          {stories.map((s, idx) => (
            <div
              key={s.id}
              onClick={() => onSelectStory(idx)}
              className="flex flex-col items-center shrink-0 cursor-pointer group relative"
            >
              <div className="relative">
                <div className="w-14 h-14 rounded-full aspect-square border-[1.5px] border-[#0084fe]/80 p-[2px] overflow-hidden flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Avatar
                    src={s.user.avatar}
                    name={s.user.name}
                    size="lg"
                    className="w-full h-full rounded-full aspect-square"
                  />
                </div>
                {onDeleteStory && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteStory(s.id);
                    }}
                    className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-red-600/90 hover:bg-red-600 text-white flex items-center justify-center shadow-xs opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition cursor-pointer"
                    title="Delete story"
                  >
                    <Trash2 className="w-2.5 h-2.5" />
                  </button>
                )}
              </div>
              <span className="text-[11px] text-neutral-700 dark:text-neutral-300 mt-1 font-normal truncate w-14 text-center">
                {s.isMine ? 'Your Story' : s.user.name}
              </span>
            </div>
          ))}
        </div>

        {/* Filter Pills & Quick Live/Group Call */}
        <div className="flex items-center gap-2 px-4 py-1.5 select-none overflow-x-auto no-scrollbar">
          <button
            onClick={() => onFilterChange('all')}
            className={`text-xs font-semibold px-3.5 py-1.5 rounded-full transition shrink-0 ${
              activeFilter === 'all'
                ? 'bg-[#e7f3ff] text-[#0064e0] dark:bg-blue-950/60 dark:text-blue-400'
                : 'bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300 hover:bg-neutral-200'
            }`}
          >
            All
          </button>
          <button
            onClick={() => onFilterChange('unread')}
            className={`text-xs font-semibold px-3.5 py-1.5 rounded-full transition shrink-0 ${
              activeFilter === 'unread'
                ? 'bg-[#e7f3ff] text-[#0064e0] dark:bg-blue-950/60 dark:text-blue-400'
                : 'bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300 hover:bg-neutral-200'
            }`}
          >
            Unread
          </button>
          <button
            onClick={() => onFilterChange('groups')}
            className={`text-xs font-semibold px-3.5 py-1.5 rounded-full transition shrink-0 ${
              activeFilter === 'groups'
                ? 'bg-[#e7f3ff] text-[#0064e0] dark:bg-blue-950/60 dark:text-blue-400'
                : 'bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300 hover:bg-neutral-200'
            }`}
          >
            Groups
          </button>
          <button
            onClick={() => onFilterChange('channels')}
            className={`text-xs font-semibold px-3.5 py-1.5 rounded-full transition shrink-0 ${
              activeFilter === 'channels'
                ? 'bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300'
                : 'bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300 hover:bg-neutral-200'
            }`}
          >
            Channels
          </button>
          {onAutoGenerateChats && (
            <button
              type="button"
              onClick={onAutoGenerateChats}
              className="text-xs font-semibold px-3 py-1.5 rounded-full bg-purple-50 text-purple-600 dark:bg-purple-950/40 dark:text-purple-300 hover:opacity-85 transition flex items-center gap-1 shrink-0 cursor-pointer"
              title="Auto-Generate Random Users &amp; Chats"
            >
              <Sparkles className="w-3 h-3" />
              <span>Auto Chat</span>
            </button>
          )}
          {onOpenHistoryGenerator && (
            <button
              type="button"
              onClick={onOpenHistoryGenerator}
              className="text-xs font-semibold px-3 py-1.5 rounded-full bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-300 hover:opacity-85 transition flex items-center gap-1 shrink-0 cursor-pointer"
              title="Generate Chat from Prompt or Image Reference"
            >
              <Sparkles className="w-3 h-3" />
              <span>AI Chat</span>
            </button>
          )}
          {onOpenSmartCreator && (
            <button
              type="button"
              onClick={onOpenSmartCreator}
              className="text-xs font-semibold px-3 py-1.5 rounded-full bg-[#0084fe]/12 text-[#0084fe] hover:opacity-85 transition flex items-center gap-1 shrink-0 cursor-pointer"
              title="Open Smart Conversation Creator"
            >
              <FileText className="w-3 h-3" />
              <span>Smart Creator</span>
            </button>
          )}
          {onStartLiveStream && (
            <button
              type="button"
              onClick={onStartLiveStream}
              className="text-xs font-semibold px-3 py-1.5 rounded-full bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400 hover:opacity-85 transition flex items-center gap-1 shrink-0 cursor-pointer"
              title="Start Live Stream"
            >
              <Radio className="w-3 h-3" />
              <span>Live</span>
            </button>
          )}
          {onJoinLiveStream && (
            <button
              type="button"
              onClick={onJoinLiveStream}
              className="text-xs font-semibold px-3 py-1.5 rounded-full bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-300 hover:opacity-85 transition flex items-center gap-1 shrink-0 cursor-pointer"
              title="Join Live Stream with Invite Code"
            >
              <Radio className="w-3 h-3" />
              <span>Join Live</span>
            </button>
          )}
          {onJoinGroup && (
            <button
              type="button"
              onClick={onJoinGroup}
              className="text-xs font-semibold px-3 py-1.5 rounded-full bg-teal-50 text-teal-600 dark:bg-teal-950/40 dark:text-teal-300 hover:opacity-85 transition flex items-center gap-1 shrink-0 cursor-pointer"
              title="Join Group Chat with Invite Code"
            >
              <Users className="w-3 h-3" />
              <span>Join Group</span>
            </button>
          )}
          {onStartGroupCall && (
            <button
              type="button"
              onClick={onStartGroupCall}
              className="text-xs font-semibold px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400 hover:opacity-85 transition flex items-center gap-1 shrink-0 cursor-pointer"
              title="Start Group Call"
            >
              <Video className="w-3 h-3" />
              <span>Call</span>
            </button>
          )}
        </div>

        {/* Chat List */}
        <div className="divide-y divide-transparent mt-2">
          {filteredChats.map((chat) => {
            const isUnread = chat.unread || chat.unreadCount > 0;
            return (
              <div
                key={chat.id}
                onClick={() => onSelectChat(chat.id)}
                className={`flex items-center px-4 py-2.5 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 active:bg-neutral-100 dark:active:bg-neutral-800 cursor-pointer transition ${
                  chat.id === 'paska' ? 'bg-blue-50/20 dark:bg-blue-950/10' : ''
                }`}
              >
                <div className="relative shrink-0">
                  <Avatar
                    src={chat.participant.avatar}
                    name={chat.title}
                    size="lg"
                    isOnline={chat.participant.isOnline}
                  />
                </div>

                <div className="ml-3 flex-1 min-w-0">
                  <div className="flex justify-between items-center gap-1.5">
                    <h3
                      className={`text-[15px] truncate flex items-center gap-1.5 ${
                        isUnread
                          ? 'font-bold text-neutral-900 dark:text-white'
                          : 'font-semibold text-neutral-800 dark:text-neutral-200'
                      }`}
                    >
                      <span className="truncate">{chat.title}</span>
                      {chat.isGroup && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-[#0084fe]/12 text-[#0084fe] shrink-0">
                          <Users className="w-2.5 h-2.5" />
                          <span>{chat.groupMembers?.length || 3}</span>
                        </span>
                      )}
                      {chat.isChannel && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 shrink-0 uppercase">
                          CHANNEL
                        </span>
                      )}
                    </h3>
                  </div>

                  <div
                    className={`flex items-center text-xs truncate mt-0.5 ${
                      isUnread
                        ? 'font-bold text-neutral-900 dark:text-neutral-100'
                        : 'text-neutral-500 dark:text-neutral-400 font-normal'
                    }`}
                  >
                    <span className="truncate">{chat.lastMessage}</span>
                    <span className="mx-1">•</span>
                    <span className="shrink-0">{chat.lastMessageTime}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 ml-2 shrink-0">
                  {chat.showBadge && (
                    <span
                      className="w-5 h-5 bg-neutral-100 dark:bg-neutral-800 rounded-full flex items-center justify-center text-neutral-600 dark:text-neutral-400 text-xs"
                      title="Link attached"
                    >
                      🔗
                    </span>
                  )}
                  {isUnread && (
                    <span className="min-w-[20px] h-5 px-1.5 bg-[#0084fe] text-white rounded-full text-[11px] font-bold flex items-center justify-center shadow-xs">
                      {chat.unreadCount > 0 ? chat.unreadCount : 1}
                    </span>
                  )}
                </div>
              </div>
            );
          })}

          {filteredChats.length === 0 && (
            <div className="py-10 px-5 text-center space-y-3">
              <p className="text-sm font-semibold text-neutral-700 dark:text-neutral-200">
                {conversations.length === 0
                  ? 'No chats yet on this account'
                  : 'No messages found in this filter.'}
              </p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Customize your profile photo and name, then create a new chat to start messaging.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                {onOpenProfile && (
                  <button
                    type="button"
                    onClick={onOpenProfile}
                    className="px-3.5 py-2 rounded-full border border-neutral-200 dark:border-neutral-700 text-xs font-semibold text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 cursor-pointer"
                  >
                    Edit Profile
                  </button>
                )}
                <button
                  type="button"
                  onClick={onComposeNew}
                  className="px-3.5 py-2 rounded-full bg-[#0084fe] text-white text-xs font-bold inline-flex items-center gap-1 hover:opacity-90 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Chat</span>
                </button>
                {onOpenSmartCreator && (
                  <button
                    type="button"
                    onClick={onOpenSmartCreator}
                    className="px-3.5 py-2 rounded-full bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-bold inline-flex items-center gap-1 hover:opacity-90 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Smart Creator</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* People You May Know, Old Messages & More Users */}
        <div className="px-4 pt-4 pb-24">
          <div className="flex items-center justify-between text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-3 select-none">
            <span className="flex items-center gap-1 font-bold">
              People you may know <Info className="w-3.5 h-3.5 text-neutral-400" />
            </span>
            <div className="flex items-center gap-3">
              {onRefreshDiscovery && (
                <button
                  type="button"
                  onClick={onRefreshDiscovery}
                  className="text-neutral-500 hover:text-[#0084fe] font-semibold flex items-center gap-1 cursor-pointer transition"
                  title="Update People You May Know & More Users"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Update</span>
                </button>
              )}
              <button
                type="button"
                onClick={onComposeNew}
                className="text-[#0084fe] hover:underline font-bold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Chat</span>
              </button>
            </div>
          </div>

          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-3">
            {/* Quick Create Custom New Chat Card */}
            <div
              onClick={onComposeNew}
              className="w-36 shrink-0 bg-blue-50/70 dark:bg-blue-950/30 border border-dashed border-[#0084fe]/50 rounded-2xl p-3 flex flex-col items-center justify-center text-center cursor-pointer hover:bg-blue-50 dark:hover:bg-blue-950/50 transition group"
            >
              <div className="w-12 h-12 rounded-full bg-[#0084fe] text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition mt-1">
                <Plus className="w-6 h-6 stroke-[2.5]" />
              </div>
              <span className="text-xs font-bold text-neutral-900 dark:text-white mt-2.5">
                Start New Chat
              </span>
              <span className="text-[10px] text-neutral-500 dark:text-neutral-400 mt-0.5 mb-2.5 leading-tight">
                Chat or Active Group
              </span>
              <span className="w-full py-1.5 px-2 bg-[#0084fe] text-white rounded-lg text-xs font-semibold">
                Compose
              </span>
            </div>

            {recommendedFriends.map((friend) => (
              <div
                key={friend.id}
                className="w-38 shrink-0 bg-neutral-100/70 dark:bg-neutral-800/60 border border-neutral-200/80 dark:border-neutral-700/60 rounded-2xl p-3 flex flex-col items-center relative group"
              >
                <button
                  onClick={() => onDismissFriend(friend.id)}
                  className="absolute top-2 right-2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 text-xs p-1"
                  title="Dismiss"
                >
                  <X className="w-3.5 h-3.5" />
                </button>

                <Avatar
                  src={friend.avatar}
                  name={friend.name}
                  size="xl"
                  isOnline={friend.isOnline}
                  className="mt-1.5"
                />

                <span className="text-xs font-semibold text-neutral-900 dark:text-white mt-2 truncate w-full text-center">
                  {friend.name}
                </span>

                <span className="text-[10px] text-neutral-500 dark:text-neutral-400 truncate w-full text-center mb-2">
                  {friend.mutualFriends} mutual friends
                </span>

                <div className="w-full flex flex-col gap-1.5">
                  <button
                    onClick={() => (onStartChat ? onStartChat(friend) : onComposeNew())}
                    className="w-full py-1.5 px-2 bg-[#0084fe] hover:bg-blue-600 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition cursor-pointer"
                  >
                    <MessageCircle className="w-3 h-3" />
                    <span>New Chat</span>
                  </button>
                  <button
                    onClick={() => onAddFriend(friend)}
                    className="w-full py-1 px-2 bg-neutral-200/80 dark:bg-neutral-700/70 hover:bg-neutral-300 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition cursor-pointer"
                  >
                    <UserPlus className="w-3 h-3" />
                    <span>Add</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* ================= OLD MESSAGES (AFTER PEOPLE YOU MAY KNOW & BEFORE MORE USERS TO CHAT WITH) ================= */}
          {derivedOlderMessages.length > 0 && (
            <div className="mt-4 pt-4 border-t border-neutral-100 dark:border-neutral-800 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-semibold text-neutral-600 dark:text-neutral-400">
                <span className="flex items-center gap-1.5 font-bold">
                  <Clock className="w-3.5 h-3.5 text-neutral-400" />
                  <span>Old Messages</span>
                </span>
                <span className="text-[11px] text-neutral-400">
                  {derivedOlderMessages.length} earlier
                </span>
              </div>

              <div className="space-y-1.5">
                {derivedOlderMessages.map((oldItem) => (
                  <div
                    key={oldItem.id}
                    onClick={() => onSelectChat(oldItem.chatId)}
                    className="flex items-center gap-3 p-2.5 rounded-2xl bg-neutral-50/80 dark:bg-neutral-800/40 border border-neutral-200/60 dark:border-neutral-800 hover:bg-neutral-100/80 dark:hover:bg-neutral-800 cursor-pointer transition"
                  >
                    <Avatar
                      src={oldItem.avatar}
                      name={oldItem.contactName}
                      size="md"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-neutral-800 dark:text-neutral-200 truncate flex items-center gap-1">
                          <span>{oldItem.contactName}</span>
                          {oldItem.isGroup && (
                            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-blue-100 dark:bg-blue-950/60 text-[#0084fe]">
                              Group
                            </span>
                          )}
                        </span>
                        <span className="text-[10px] text-neutral-400 shrink-0">
                          {oldItem.timeLabel}
                        </span>
                      </div>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                        {oldItem.preview}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Vertical Scrollable List: More Users Below Old Messages */}
          {moreUsers.length > 0 && (
            <div className="mt-5 pt-4 border-t border-neutral-100 dark:border-neutral-800 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-semibold text-neutral-600 dark:text-neutral-400">
                <span className="font-bold">More users to chat with</span>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-neutral-400">{moreUsers.length} suggested</span>
                  {onRefreshDiscovery && (
                    <button
                      type="button"
                      onClick={onRefreshDiscovery}
                      className="text-[11px] text-[#0084fe] font-semibold hover:underline cursor-pointer"
                    >
                      Refresh
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                {moreUsers.map((person) => (
                  <div
                    key={person.id}
                    className="flex items-center justify-between gap-3 p-2.5 rounded-2xl bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-200/70 dark:border-neutral-700/50 hover:bg-neutral-100/80 dark:hover:bg-neutral-800 transition"
                  >
                    <div
                      onClick={() => (onStartChat ? onStartChat(person) : onComposeNew())}
                      className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer"
                    >
                      <Avatar
                        src={person.avatar}
                        name={person.name}
                        size="md"
                        isOnline={person.isOnline}
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-neutral-900 dark:text-white truncate">
                          {person.name}
                        </div>
                        <div className="text-[11px] text-neutral-500 dark:text-neutral-400 flex items-center gap-1 truncate">
                          {person.location && (
                            <>
                              <MapPin className="w-3 h-3 shrink-0" />
                              <span className="truncate">{person.location}</span>
                              <span>·</span>
                            </>
                          )}
                          <span className="shrink-0">{person.mutualFriends || 4} mutual</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => (onStartChat ? onStartChat(person) : onComposeNew())}
                        className="px-3 py-1.5 bg-[#0084fe] hover:bg-blue-600 text-white rounded-xl text-xs font-semibold flex items-center gap-1 transition cursor-pointer"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Chat</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onAddFriend(person)}
                        className="p-1.5 bg-neutral-200/80 dark:bg-neutral-700 hover:bg-neutral-300 dark:hover:bg-neutral-600 text-neutral-800 dark:text-neutral-100 rounded-xl transition cursor-pointer"
                        title="Add Friend"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDismissFriend(person.id)}
                        className="p-1.5 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 rounded-xl transition cursor-pointer"
                        title="Dismiss"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
