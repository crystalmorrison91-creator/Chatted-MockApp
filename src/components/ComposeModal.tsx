import React, { useState, useRef } from 'react';
import { User } from '../types';
import { Avatar } from './Avatar';
import { X, Search, Users, ChevronRight, UserPlus, Upload, Sparkles, Mic, Radio } from 'lucide-react';
import { showToast } from '../utils/toast';
import {
  SAMPLE_GROUP_TOPICS,
  generateRandomGroupMembers,
  compressImageFileToDataUrl,
  pickUniqueAvatar
} from '../utils/randomUsers';
import { MemberManager } from './MemberManager';

interface ComposeModalProps {
  contacts: User[];
  onClose: () => void;
  onSelectUser: (user: User) => void;
  onCreateCustomUser?: (user: User, initialMessage?: string) => void;
  onCreateGroupChat?: (options: {
    name: string;
    avatar: string;
    topic: string;
    members: User[];
    voiceNotesEnabled: boolean;
    initialMessage?: string;
  }) => void;
  onCreateChannel?: (options: {
    name: string;
    avatar: string;
    description: string;
    initialPost?: string;
    members?: User[];
  }) => void;
}

export const ComposeModal: React.FC<ComposeModalProps> = ({
  contacts,
  onClose,
  onSelectUser,
  onCreateCustomUser,
  onCreateGroupChat,
  onCreateChannel
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [mode, setMode] = useState<'pick' | 'custom' | 'group' | 'channel'>('pick');

  // Custom Direct Chat state
  const [customName, setCustomName] = useState('');
  const [customHandle, setCustomHandle] = useState('');
  const [customAvatar, setCustomAvatar] = useState('');
  const [initialMsg, setInitialMsg] = useState('Hey there! 👋');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Active Group Chat state
  const [groupName, setGroupName] = useState('');
  const [groupAvatar, setGroupAvatar] = useState('');
  const [groupTopic, setGroupTopic] = useState(SAMPLE_GROUP_TOPICS[0]);
  const [groupMembers, setGroupMembers] = useState<User[]>(() => generateRandomGroupMembers(4));
  const [voiceNotesEnabled, setVoiceNotesEnabled] = useState(true);
  const [groupInitialMsg, setGroupInitialMsg] = useState('');
  const groupFileInputRef = useRef<HTMLInputElement>(null);

  // Broadcast Channel state
  const [channelName, setChannelName] = useState('');
  const [channelAvatar, setChannelAvatar] = useState('');
  const [channelDesc, setChannelDesc] = useState('');
  const [channelInitialPost, setChannelInitialPost] = useState('');
  const [channelMembers, setChannelMembers] = useState<User[]>(() => generateRandomGroupMembers(4));
  const channelFileInputRef = useRef<HTMLInputElement>(null);

  const filtered = contacts.filter((c) =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleDeviceAvatarUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'custom' | 'group' | 'channel'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 360, 0.8);
      if (target === 'group') {
        setGroupAvatar(dataUrl);
      } else if (target === 'channel') {
        setChannelAvatar(dataUrl);
      } else {
        setCustomAvatar(dataUrl);
      }
      showToast('Profile image loaded from device', '🖼️');
    } catch {
      showToast('Could not read image file', '⚠️');
    }
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;

    const usedAvatars = contacts.map((c) => c.avatar).filter(Boolean);
    const newUser: User = {
      id: `custom-user-${Date.now()}`,
      name: customName.trim(),
      handle: customHandle.trim()
        ? customHandle.startsWith('@')
          ? customHandle
          : `@${customHandle}`
        : `@${customName.toLowerCase().replace(/\s+/g, '')}`,
      avatar: customAvatar || pickUniqueAvatar(usedAvatars, customName.trim()),
      isOnline: true,
      lastSeen: 'Active now'
    };

    if (onCreateCustomUser) {
      onCreateCustomUser(newUser, initialMsg.trim());
    } else {
      onSelectUser(newUser);
    }
    showToast(`New chat with ${newUser.name} created!`, '💬');
    onClose();
  };

  const handleCreateGroupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) return;
    const membersToUse = groupMembers.length > 0 ? groupMembers : generateRandomGroupMembers(4);
    if (onCreateGroupChat) {
      onCreateGroupChat({
        name: groupName.trim(),
        avatar:
          groupAvatar ||
          pickUniqueAvatar(
            contacts.map((c) => c.avatar),
            groupName.trim()
          ),
        topic: groupTopic.trim() || 'Everyday updates & casual chat',
        members: membersToUse,
        voiceNotesEnabled,
        initialMessage: groupInitialMsg.trim() || undefined
      });
    }
    showToast(`Active group "${groupName.trim()}" created!`, '👥');
    onClose();
  };

  const handleCreateChannelSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!channelName.trim()) return;
    if (onCreateChannel) {
      onCreateChannel({
        name: channelName.trim(),
        avatar:
          channelAvatar ||
          pickUniqueAvatar(
            contacts.map((c) => c.avatar),
            channelName.trim()
          ),
        description: channelDesc.trim() || 'Official broadcast channel for live updates and announcements.',
        initialPost: channelInitialPost.trim() || undefined,
        members: channelMembers
      });
    }
    showToast(`Channel "${channelName.trim()}" created!`, '📢');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs select-none p-3">
      <div className="relative w-full max-w-md max-h-[88dvh] bg-white dark:bg-neutral-900 rounded-3xl overflow-hidden shadow-2xl flex flex-col border border-neutral-200 dark:border-neutral-800 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-4 border-b border-neutral-100 dark:border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-blue-50 dark:bg-blue-950/60 text-[#0084fe] flex items-center justify-center">
              {mode === 'group' ? (
                <Users className="w-4 h-4" />
              ) : mode === 'channel' ? (
                <Radio className="w-4 h-4 text-purple-600" />
              ) : (
                <UserPlus className="w-4 h-4" />
              )}
            </div>
            <h3 className="font-bold text-lg text-neutral-900 dark:text-white">
              {mode === 'custom'
                ? 'Create New Contact / Chat'
                : mode === 'group'
                  ? 'Create Active Group Chat'
                  : mode === 'channel'
                    ? 'Create Broadcast Channel'
                    : 'New Message'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200 dark:hover:bg-neutral-700 flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {mode === 'custom' ? (
          /* CREATE NEW CUSTOM DIRECT CHAT FORM */
          <form onSubmit={handleCreateSubmit} className="p-4 overflow-y-auto space-y-3.5 flex-1 no-scrollbar">
            <div className="flex flex-col items-center gap-2 pb-1">
              <div className="relative group cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                {customAvatar ? (
                  <img
                    src={customAvatar}
                    alt="Preview"
                    className="w-20 h-20 rounded-full aspect-square object-cover border border-neutral-200 dark:border-neutral-700 block"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-full aspect-square bg-neutral-100 dark:bg-neutral-800 border-2 border-dashed border-neutral-300 dark:border-neutral-700 flex flex-col items-center justify-center text-neutral-500 hover:border-[#0084fe] transition">
                    <Upload className="w-6 h-6 text-[#0084fe]" />
                    <span className="text-[10px] font-bold mt-1">Upload</span>
                  </div>
                )}
                <div className="absolute inset-0 rounded-full bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-xs font-bold transition">
                  Change
                </div>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => handleDeviceAvatarUpload(e, 'custom')}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-xs font-semibold text-[#0084fe] hover:underline"
              >
                Upload avatar photo from device
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                Contact Name *
              </label>
              <input
                type="text"
                required
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="e.g. Maya Lin"
                className="w-full px-3 py-2 bg-neutral-100 dark:bg-neutral-800 rounded-xl text-sm font-semibold border border-neutral-300 dark:border-neutral-700 outline-none focus:ring-2 focus:ring-[#0084fe]"
                autoFocus
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                Username / Handle
              </label>
              <input
                type="text"
                value={customHandle}
                onChange={(e) => setCustomHandle(e.target.value)}
                placeholder="e.g. @mayalin"
                className="w-full px-3 py-2 bg-neutral-100 dark:bg-neutral-800 rounded-xl text-sm border border-neutral-300 dark:border-neutral-700 outline-none focus:ring-2 focus:ring-[#0084fe]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                Initial Message (Optional)
              </label>
              <input
                type="text"
                value={initialMsg}
                onChange={(e) => setInitialMsg(e.target.value)}
                placeholder="First message in chat"
                className="w-full px-3 py-2 bg-neutral-100 dark:bg-neutral-800 rounded-xl text-sm border border-neutral-300 dark:border-neutral-700 outline-none focus:ring-2 focus:ring-[#0084fe]"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMode('pick')}
                className="flex-1 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                Back
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 bg-[#0084fe] hover:bg-[#0072db] text-white rounded-xl text-xs font-bold transition shadow-md"
              >
                Create Chat
              </button>
            </div>
          </form>
        ) : mode === 'group' ? (
          /* CREATE ACTIVE GROUP CHAT FORM */
          <form onSubmit={handleCreateGroupSubmit} className="p-4 overflow-y-auto space-y-3.5 flex-1 no-scrollbar">
            {/* Group Image Upload */}
            <div className="flex flex-col items-center gap-2 pb-1">
              <div className="relative group cursor-pointer" onClick={() => groupFileInputRef.current?.click()}>
                {groupAvatar ? (
                  <img
                    src={groupAvatar}
                    alt="Group Preview"
                    className="w-20 h-20 rounded-full aspect-square object-cover border border-neutral-200 dark:border-neutral-700 block"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-full aspect-square bg-emerald-50 dark:bg-emerald-950/40 border-2 border-dashed border-emerald-400/70 flex flex-col items-center justify-center text-emerald-600 dark:text-emerald-400 transition">
                    <Users className="w-6 h-6" />
                    <span className="text-[10px] font-bold mt-0.5">Group Photo</span>
                  </div>
                )}
              </div>
              <input
                ref={groupFileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => handleDeviceAvatarUpload(e, 'group')}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => groupFileInputRef.current?.click()}
                className="text-xs font-semibold text-[#0084fe] hover:underline"
              >
                Upload group image from device
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                Group Name *
              </label>
              <input
                type="text"
                required
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="e.g. Weekend Builders Club"
                className="w-full px-3 py-2 bg-neutral-100 dark:bg-neutral-800 rounded-xl text-sm font-semibold border border-neutral-300 dark:border-neutral-700 outline-none focus:ring-2 focus:ring-[#0084fe]"
                autoFocus
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                Discussion Topic *
              </label>
              <input
                type="text"
                required
                value={groupTopic}
                onChange={(e) => setGroupTopic(e.target.value)}
                placeholder="What is the group discussing?"
                className="w-full px-3 py-2 bg-neutral-100 dark:bg-neutral-800 rounded-xl text-sm border border-neutral-300 dark:border-neutral-700 outline-none focus:ring-2 focus:ring-[#0084fe]"
              />
              <div className="flex flex-wrap gap-1 mt-1.5">
                {SAMPLE_GROUP_TOPICS.slice(0, 4).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setGroupTopic(t)}
                    className="text-[10px] px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:text-[#0084fe] border border-neutral-200 dark:border-neutral-700"
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {/* Unlimited Group Members */}
            <div className="p-3 rounded-2xl bg-neutral-50 dark:bg-neutral-800/70 border border-neutral-200 dark:border-neutral-700">
              <MemberManager
                members={groupMembers}
                onChange={setGroupMembers}
                label="Active Members"
                accent="emerald"
              />
            </div>

            {/* Voice Notes Toggle */}
            <div className="flex items-center justify-between p-3 rounded-2xl bg-neutral-50 dark:bg-neutral-800/70 border border-neutral-200 dark:border-neutral-700">
              <div className="flex items-center gap-2">
                <Mic className="w-4 h-4 text-[#0084fe]" />
                <div>
                  <span className="text-xs font-bold text-neutral-900 dark:text-white block">
                    Group Voice Notes
                  </span>
                  <span className="text-[10px] text-neutral-500">
                    Members can send real playable voice notes
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setVoiceNotesEnabled(!voiceNotesEnabled)}
                className={`w-10 h-5 rounded-full p-0.5 transition flex items-center ${
                  voiceNotesEnabled ? 'bg-[#0084fe] justify-end' : 'bg-neutral-300 dark:bg-neutral-700 justify-start'
                }`}
              >
                <div className="w-4 h-4 rounded-full bg-white shadow-xs" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                Opening Message (Optional)
              </label>
              <input
                type="text"
                value={groupInitialMsg}
                onChange={(e) => setGroupInitialMsg(e.target.value)}
                placeholder="Start the group discussion..."
                className="w-full px-3 py-2 bg-neutral-100 dark:bg-neutral-800 rounded-xl text-sm border border-neutral-300 dark:border-neutral-700 outline-none focus:ring-2 focus:ring-[#0084fe]"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMode('pick')}
                className="flex-1 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                Back
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition shadow-md"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Create Group</span>
              </button>
            </div>
          </form>
        ) : mode === 'channel' ? (
          /* CREATE BROADCAST CHANNEL FORM */
          <form onSubmit={handleCreateChannelSubmit} className="p-4 overflow-y-auto space-y-3.5 flex-1 no-scrollbar">
            <div className="flex flex-col items-center gap-2 pb-1">
              <div className="relative group cursor-pointer" onClick={() => channelFileInputRef.current?.click()}>
                {channelAvatar ? (
                  <img
                    src={channelAvatar}
                    alt="Channel Preview"
                    className="w-20 h-20 rounded-full aspect-square object-cover border border-neutral-200 dark:border-neutral-700 block"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-full aspect-square bg-purple-50 dark:bg-purple-950/40 border-2 border-dashed border-purple-400/70 flex flex-col items-center justify-center text-purple-600 dark:text-purple-400 transition">
                    <Radio className="w-6 h-6" />
                    <span className="text-[10px] font-bold mt-0.5">Channel Icon</span>
                  </div>
                )}
              </div>
              <input
                ref={channelFileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => handleDeviceAvatarUpload(e, 'channel')}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => channelFileInputRef.current?.click()}
                className="text-xs font-semibold text-purple-600 dark:text-purple-400 hover:underline"
              >
                Upload channel photo from device
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                Channel Name *
              </label>
              <input
                type="text"
                required
                value={channelName}
                onChange={(e) => setChannelName(e.target.value)}
                placeholder="e.g. Trading Signals Daily"
                className="w-full px-3 py-2 bg-neutral-100 dark:bg-neutral-800 rounded-xl text-sm font-semibold border border-neutral-300 dark:border-neutral-700 outline-none focus:ring-2 focus:ring-purple-500"
                autoFocus
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                Channel Description
              </label>
              <textarea
                rows={2}
                value={channelDesc}
                onChange={(e) => setChannelDesc(e.target.value)}
                placeholder="Share updates, announcements, or go live with subscribers..."
                className="w-full px-3 py-2 bg-neutral-100 dark:bg-neutral-800 rounded-xl text-xs border border-neutral-300 dark:border-neutral-700 outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                First Broadcast Post (Optional)
              </label>
              <input
                type="text"
                value={channelInitialPost}
                onChange={(e) => setChannelInitialPost(e.target.value)}
                placeholder="Welcome subscribers to the channel!"
                className="w-full px-3 py-2 bg-neutral-100 dark:bg-neutral-800 rounded-xl text-sm border border-neutral-300 dark:border-neutral-700 outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            {/* Unlimited Channel Members / Subscribers */}
            <div className="p-3 rounded-2xl bg-neutral-50 dark:bg-neutral-800/70 border border-neutral-200 dark:border-neutral-700">
              <MemberManager
                members={channelMembers}
                onChange={setChannelMembers}
                label="Channel Members"
                accent="purple"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMode('pick')}
                className="flex-1 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                Back
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition shadow-md"
              >
                <Radio className="w-3.5 h-3.5" />
                <span>Create Channel</span>
              </button>
            </div>
          </form>
        ) : (
          /* REGULAR COMPOSE & CHOOSE CONTACT, GROUP OR CHANNEL */
          <>
            <div className="p-3 border-b border-neutral-100 dark:border-neutral-800">
              <div className="flex items-center gap-2 bg-neutral-100 dark:bg-neutral-800 px-3 py-2 rounded-2xl">
                <Search className="w-4 h-4 text-neutral-400 shrink-0" />
                <span className="text-xs font-semibold text-neutral-500">To:</span>
                <input
                  type="text"
                  placeholder="Type a name or group"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="flex-1 bg-transparent text-sm outline-none text-neutral-900 dark:text-white placeholder-neutral-400"
                  autoFocus
                />
              </div>
            </div>

            {/* Quick actions: Create Custom Chat, Active Group Chat & Broadcast Channel */}
            <div className="p-3 border-b border-neutral-100 dark:border-neutral-800 space-y-2">
              <div
                onClick={() => setMode('group')}
                className="flex items-center justify-between p-2.5 rounded-2xl bg-emerald-50/75 dark:bg-emerald-950/35 border border-emerald-200/70 dark:border-emerald-900/40 hover:bg-emerald-100/75 dark:hover:bg-emerald-900/45 cursor-pointer transition"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-xs">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-sm font-bold text-neutral-900 dark:text-white block">
                      Create Active Group Chat
                    </span>
                    <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                      Topic discussion, random members & voice notes
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-emerald-600" />
              </div>

              <div
                onClick={() => setMode('channel')}
                className="flex items-center justify-between p-2.5 rounded-2xl bg-purple-50/75 dark:bg-purple-950/35 border border-purple-200/70 dark:border-purple-900/40 hover:bg-purple-100/75 dark:hover:bg-purple-900/45 cursor-pointer transition"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-purple-600 text-white flex items-center justify-center shadow-xs">
                    <Radio className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-sm font-bold text-neutral-900 dark:text-white block">
                      Create Broadcast Channel
                    </span>
                    <span className="text-[11px] text-purple-700 dark:text-purple-400 font-medium">
                      Broadcast posts, subscriber view counts & go live
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-purple-600" />
              </div>

              <div
                onClick={() => setMode('custom')}
                className="flex items-center justify-between p-2.5 rounded-2xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200/60 dark:border-blue-900/40 hover:bg-blue-100/70 dark:hover:bg-blue-900/50 cursor-pointer transition"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-[#0084fe] text-white flex items-center justify-center shadow-xs">
                    <UserPlus className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-sm font-bold text-neutral-900 dark:text-white block">
                      Create New Custom Chat
                    </span>
                    <span className="text-[11px] text-[#0084fe] dark:text-blue-400 font-medium">
                      Custom name, handle & device photo
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#0084fe]" />
              </div>
            </div>

            {/* Suggested Contacts list */}
            <div className="flex-1 overflow-y-auto p-3 space-y-1 no-scrollbar">
              <span className="text-xs font-bold uppercase tracking-wider text-neutral-400 px-2 block mb-2">
                Suggested Contacts
              </span>
              {filtered.map((user) => (
                <div
                  key={user.id}
                  onClick={() => {
                    onSelectUser(user);
                    onClose();
                  }}
                  className="flex items-center gap-3 p-2 rounded-xl hover:bg-neutral-50 dark:hover:bg-neutral-800 cursor-pointer transition"
                >
                  <Avatar src={user.avatar} name={user.name} size="md" isOnline={user.isOnline} />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-neutral-900 dark:text-white truncate">
                      {user.name}
                    </div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                      {user.handle || 'Active contact'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
