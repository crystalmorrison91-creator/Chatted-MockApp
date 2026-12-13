import React, { useState, useEffect, useRef } from 'react';
import { AppType, LiveStreamRoom, User } from '../types';
import {
  createRandomUser,
  generateRandomGroupMembers,
  generateRandomViewerName,
  pickUniqueAvatar,
  compressImageFileToDataUrl
} from '../utils/randomUsers';
import { fetchLiveStreamRandomComment, generateLiveStreamComment } from '../utils/autoReply';
import { parseApiJson } from '../utils/api';
import { showToast } from '../utils/toast';
import {
  X,
  Mic,
  MicOff,
  Video,
  VideoOff,
  PhoneOff,
  UserPlus,
  Radio,
  Eye,
  Send,
  Volume2,
  Heart,
  Flame,
  Users,
  Copy,
  Film,
  Upload,
  Shuffle,
  Sparkles,
  Image as ImageIcon,
  User as UserIcon
} from 'lucide-react';

interface LiveStreamGroupCallModalProps {
  mode: 'group-call' | 'live-stream';
  appType: AppType;
  title: string;
  topic?: string;
  avatar?: string;
  members?: User[];
  hostName: string;
  hostAvatar?: string;
  authToken?: string | null;
  defaultVideoUrl?: string;
  initialRoom?: LiveStreamRoom | null;
  onClose: () => void;
}

interface StreamComment {
  id: string;
  author: string;
  avatar?: string;
  text: string;
  isHost?: boolean;
}

interface FloatingReaction {
  id: string;
  emoji: string;
  offsetX: number;
}

export const LiveStreamGroupCallModal: React.FC<LiveStreamGroupCallModalProps> = ({
  mode,
  appType,
  title,
  topic = 'Live community session',
  avatar,
  members,
  hostName,
  hostAvatar,
  authToken,
  defaultVideoUrl = '',
  initialRoom = null,
  onClose
}) => {
  const [participants, setParticipants] = useState<User[]>(() =>
    members && members.length > 0 ? members : generateRandomGroupMembers(4)
  );
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOn, setIsVideoOn] = useState(true);
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [activeSpeakerIdx, setActiveSpeakerIdx] = useState(0);

  // Live Stream & Group Call Media state
  const [inviteCode, setInviteCode] = useState<string>(initialRoom?.inviteCode || '');
  const [streamTitle, setStreamTitle] = useState<string>(initialRoom?.title || title);
  const [streamTopic, setStreamTopic] = useState<string>(initialRoom?.topic || topic);
  const [streamHostName] = useState<string>(initialRoom?.hostName || hostName);
  const [streamHostAvatar] = useState<string>(initialRoom?.hostAvatar ?? hostAvatar ?? avatar ?? '');
  const [videoUrl, setVideoUrl] = useState<string>(initialRoom?.videoUrl || defaultVideoUrl || '');
  const [imageUrl, setImageUrl] = useState<string>(initialRoom?.imageUrl || '');
  const [mediaType, setMediaType] = useState<'camera' | 'video' | 'image'>(
    initialRoom?.mediaType ||
      (initialRoom?.imageUrl ? 'image' : initialRoom?.videoUrl || defaultVideoUrl ? 'video' : 'camera')
  );
  const [showMediaSetup, setShowMediaSetup] = useState(false);
  const [mediaTab, setMediaTab] = useState<'video' | 'image'>('video');
  const [videoUrlDraft, setVideoUrlDraft] = useState<string>(initialRoom?.videoUrl || defaultVideoUrl || '');
  const [imageUrlDraft, setImageUrlDraft] = useState<string>(initialRoom?.imageUrl || '');
  const videoFileInputRef = useRef<HTMLInputElement>(null);
  const imageFileInputRef = useRef<HTMLInputElement>(null);

  const [viewerCount, setViewerCount] = useState(() =>
    initialRoom?.viewerCount ? initialRoom.viewerCount : Math.floor(42 + Math.random() * 90)
  );
  const [comments, setComments] = useState<StreamComment[]>(() => {
    if (initialRoom?.comments && initialRoom.comments.length > 0) {
      return initialRoom.comments;
    }
    const starterPool = members && members.length > 0 ? members : generateRandomGroupMembers(3);
    return starterPool.slice(0, 2).map((m, idx) => ({
      id: `init-${idx}-${Date.now()}`,
      author: m.name,
      avatar: m.avatar,
      text: generateLiveStreamComment(topic, m.name)
    }));
  });

  // Comment-as-anyone controls
  const [commentAsMode, setCommentAsMode] = useState<'host' | 'custom' | 'random'>(
    initialRoom ? 'random' : 'host'
  );
  const [customAuthorName, setCustomAuthorName] = useState<string>(() =>
    generateRandomViewerName([hostName])
  );
  const [commentWithNoPhoto, setCommentWithNoPhoto] = useState<boolean>(!hostAvatar);
  const [commentInput, setCommentInput] = useState('');
  const [generatingComment, setGeneratingComment] = useState(false);
  const [floatingReactions, setFloatingReactions] = useState<FloatingReaction[]>([]);
  const commentsEndRef = useRef<HTMLDivElement>(null);

  const brandColor =
    appType === 'whatsapp' || appType === 'whatsapp_android'
      ? '#25d366'
      : appType === 'telegram'
        ? '#2481cc'
        : appType === 'imessage'
          ? '#007aff'
          : appType === 'tiktok' || appType === 'tiktok_android'
            ? '#fe2c55'
            : '#0084fe';

  // Register live stream room on backend to obtain shareable invite code when starting as host
  useEffect(() => {
    if (mode !== 'live-stream' || initialRoom || !authToken || inviteCode) return;
    let cancelled = false;

    fetch('/api/livestreams', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`
      },
      body: JSON.stringify({
        appType,
        title: streamTitle,
        topic: streamTopic,
        hostName: streamHostName,
        hostAvatar: streamHostAvatar,
        videoUrl,
        imageUrl,
        mediaType,
        viewerCount,
        comments
      })
    })
      .then((r) => parseApiJson<{ room?: LiveStreamRoom }>(r))
      .then((data) => {
        if (!cancelled && data?.room?.inviteCode) {
          setInviteCode(data.room.inviteCode);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, authToken, initialRoom]);

  // Poll live stream room if inviteCode exists so multiple users see video/image/comments live
  useEffect(() => {
    if (mode !== 'live-stream' || !inviteCode || !authToken) return;
    const poller = setInterval(() => {
      fetch(`/api/livestreams/${encodeURIComponent(inviteCode)}`, {
        headers: { Authorization: `Bearer ${authToken}` }
      })
        .then((r) => parseApiJson<{ room?: LiveStreamRoom }>(r))
        .then((data) => {
          const room = data?.room;
          if (!room) return;
          if (typeof room.videoUrl === 'string' && room.videoUrl !== videoUrl) {
            setVideoUrl(room.videoUrl);
            setVideoUrlDraft(room.videoUrl);
          }
          if (typeof room.imageUrl === 'string' && room.imageUrl !== imageUrl) {
            setImageUrl(room.imageUrl);
            setImageUrlDraft(room.imageUrl);
          }
          if (room.mediaType && room.mediaType !== mediaType) {
            setMediaType(room.mediaType);
          }
          if (room.title) setStreamTitle(room.title);
          if (room.topic) setStreamTopic(room.topic);
          if (Array.isArray(room.comments)) {
            setComments((prev) => {
              const seen = new Set(prev.map((p) => p.id));
              const merged = [...prev];
              room.comments.forEach((c) => {
                if (!seen.has(c.id)) {
                  merged.push({
                    id: c.id,
                    author: c.author,
                    avatar: c.avatar,
                    text: c.text,
                    isHost: c.isHost
                  });
                }
              });
              return merged.slice(-50);
            });
          }
        })
        .catch(() => {});
    }, 3500);
    return () => clearInterval(poller);
  }, [mode, inviteCode, authToken, videoUrl, imageUrl, mediaType]);

  // Call / stream timer
  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Active speaker switching in group call
  useEffect(() => {
    if (mode !== 'group-call') return;
    const interval = setInterval(() => {
      setActiveSpeakerIdx((prev) => (prev + 1) % Math.max(1, participants.length + 1));
    }, 2600);
    return () => clearInterval(interval);
  }, [mode, participants.length]);

  // Live stream organic viewer ticks & real-time related comments (mixed with occasional no-photo guests)
  useEffect(() => {
    if (mode !== 'live-stream') return;
    const interval = setInterval(() => {
      setViewerCount((prev) => Math.max(18, prev + Math.floor(Math.random() * 7) - 2));
      const useRandomViewer = Math.random() > 0.45;
      const speakerName = useRandomViewer
        ? generateRandomViewerName([streamHostName])
        : (participants[Math.floor(Math.random() * participants.length)]?.name ||
          generateRandomViewerName([streamHostName]));
      const speakerAvatar =
        Math.random() > 0.3
          ? participants.find((p) => p.name === speakerName)?.avatar || pickUniqueAvatar([], speakerName)
          : '';
      const text = generateLiveStreamComment(streamTopic, speakerName);
      setComments((prev) => [
        ...prev.slice(-35),
        {
          id: `cmt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          author: speakerName,
          avatar: speakerAvatar,
          text
        }
      ]);
    }, 4500);
    return () => clearInterval(interval);
  }, [mode, participants, streamTopic, streamHostName]);

  useEffect(() => {
    commentsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [comments]);

  const formatDuration = (total: number) => {
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const triggerReaction = (emoji: string) => {
    const id = `react-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    const offsetX = Math.floor(Math.random() * 44) - 22;
    setFloatingReactions((prev) => [...prev.slice(-10), { id, emoji, offsetX }]);
    setTimeout(() => {
      setFloatingReactions((prev) => prev.filter((r) => r.id !== id));
    }, 1300);
  };

  const handleInviteRandomMember = () => {
    const newcomer = createRandomUser(
      new Set(participants.map((p) => p.name.toLowerCase())),
      'call',
      new Set(participants.map((p) => p.avatar))
    );
    setParticipants((prev) => [...prev, newcomer]);
    showToast(`${newcomer.name} joined the ${mode === 'group-call' ? 'group call' : 'live stream'}`, '👋');
  };

  const syncMediaToRoom = async (patch: {
    videoUrl?: string;
    imageUrl?: string;
    mediaType: 'camera' | 'video' | 'image';
  }) => {
    const nextVideo = patch.videoUrl !== undefined ? patch.videoUrl : videoUrl;
    const nextImage = patch.imageUrl !== undefined ? patch.imageUrl : imageUrl;
    setVideoUrl(nextVideo);
    setVideoUrlDraft(nextVideo);
    setImageUrl(nextImage);
    setImageUrlDraft(nextImage);
    setMediaType(patch.mediaType);

    if (mode === 'live-stream' && inviteCode && authToken) {
      try {
        await fetch(`/api/livestreams/${encodeURIComponent(inviteCode)}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`
          },
          body: JSON.stringify({
            videoUrl: nextVideo,
            imageUrl: nextImage,
            mediaType: patch.mediaType
          })
        });
      } catch {}
    }
    showToast(
      patch.mediaType === 'video'
        ? 'Video applied to live stage!'
        : patch.mediaType === 'image'
          ? 'Image applied to live stage!'
          : 'Switched back to camera view',
      patch.mediaType === 'image' ? '🖼️' : '🎬'
    );
    setShowMediaSetup(false);
  };

  const handleVideoFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 16 * 1024 * 1024) {
      showToast('Large video loaded locally for this session.', '🎬');
      const objectUrl = URL.createObjectURL(file);
      setVideoUrl(objectUrl);
      setVideoUrlDraft(objectUrl);
      setMediaType('video');
      setShowMediaSetup(false);
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (result) {
        void syncMediaToRoom({ videoUrl: result, mediaType: 'video' });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleImageFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 1080, 0.84);
      await syncMediaToRoom({ imageUrl: dataUrl, mediaType: 'image' });
    } catch {
      showToast('Could not read selected image file.', '⚠️');
    }
    e.target.value = '';
  };

  const renderMediaSetupDrawer = () => (
    <div className="mx-3 mb-2 p-3 rounded-2xl bg-neutral-900 border border-white/15 space-y-2.5 z-30">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMediaTab('video')}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer ${
              mediaTab === 'video' ? 'bg-sky-600 text-white' : 'bg-white/10 text-white/75'
            }`}
          >
            <Film className="w-3.5 h-3.5" />
            <span>Add Video</span>
          </button>
          <button
            type="button"
            onClick={() => setMediaTab('image')}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer ${
              mediaTab === 'image' ? 'bg-emerald-600 text-white' : 'bg-white/10 text-white/75'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Add Image</span>
          </button>
        </div>
        <button
          type="button"
          onClick={() => setShowMediaSetup(false)}
          className="text-white/60 hover:text-white cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {mediaTab === 'video' ? (
        <>
          <div className="flex gap-2">
            <input
              type="url"
              value={videoUrlDraft}
              onChange={(e) => setVideoUrlDraft(e.target.value)}
              placeholder="Paste MP4 / WebM video link..."
              className="flex-1 px-3 py-1.5 rounded-xl bg-black/60 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
            />
            <button
              type="button"
              onClick={() =>
                void syncMediaToRoom({
                  videoUrl: videoUrlDraft.trim(),
                  mediaType: videoUrlDraft.trim() ? 'video' : 'camera'
                })
              }
              className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-xs font-bold cursor-pointer"
            >
              Apply
            </button>
          </div>
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => videoFileInputRef.current?.click()}
              className="flex-1 py-1.5 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-sky-400" />
              <span>Upload Video from Device</span>
            </button>
            <input
              ref={videoFileInputRef}
              type="file"
              accept="video/*"
              onChange={handleVideoFileUpload}
              className="hidden"
            />
            {(videoUrl || imageUrl) && (
              <button
                type="button"
                onClick={() => void syncMediaToRoom({ videoUrl: '', imageUrl: '', mediaType: 'camera' })}
                className="px-3 py-1.5 rounded-xl bg-rose-500/20 text-rose-300 text-xs font-semibold cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </>
      ) : (
        <>
          <div className="flex gap-2">
            <input
              type="url"
              value={imageUrlDraft}
              onChange={(e) => setImageUrlDraft(e.target.value)}
              placeholder="Paste image link (JPG / PNG / WebP)..."
              className="flex-1 px-3 py-1.5 rounded-xl bg-black/60 border border-white/15 text-xs text-white outline-none focus:border-emerald-400"
            />
            <button
              type="button"
              onClick={() =>
                void syncMediaToRoom({
                  imageUrl: imageUrlDraft.trim(),
                  mediaType: imageUrlDraft.trim() ? 'image' : 'camera'
                })
              }
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-xs font-bold cursor-pointer"
            >
              Apply
            </button>
          </div>
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => imageFileInputRef.current?.click()}
              className="flex-1 py-1.5 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ImageIcon className="w-3.5 h-3.5 text-emerald-400" />
              <span>Upload Image from Device</span>
            </button>
            <input
              ref={imageFileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageFileUpload}
              className="hidden"
            />
            {(videoUrl || imageUrl) && (
              <button
                type="button"
                onClick={() => void syncMediaToRoom({ videoUrl: '', imageUrl: '', mediaType: 'camera' })}
                className="px-3 py-1.5 rounded-xl bg-rose-500/20 text-rose-300 text-xs font-semibold cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );

  const resolveCommentIdentity = () => {
    if (commentAsMode === 'host') {
      return {
        author: streamHostName || hostName || 'You',
        avatar: commentWithNoPhoto ? '' : streamHostAvatar || hostAvatar || '',
        isHost: !initialRoom
      };
    }
    if (commentAsMode === 'custom') {
      const name = customAuthorName.trim() || generateRandomViewerName();
      return {
        author: name,
        avatar: commentWithNoPhoto ? '' : pickUniqueAvatar([], name),
        isHost: false
      };
    }
    const randomName = generateRandomViewerName([streamHostName]);
    return {
      author: randomName,
      avatar: commentWithNoPhoto ? '' : pickUniqueAvatar([], randomName),
      isHost: false
    };
  };

  const postCommentToStream = async (payload: {
    author: string;
    avatar: string;
    text: string;
    isHost: boolean;
  }) => {
    const localComment: StreamComment = {
      id: `cmt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      author: payload.author,
      avatar: payload.avatar,
      text: payload.text,
      isHost: payload.isHost
    };
    setComments((prev) => [...prev.slice(-35), localComment]);

    if (inviteCode && authToken) {
      try {
        await fetch(`/api/livestreams/${encodeURIComponent(inviteCode)}/comments`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`
          },
          body: JSON.stringify(payload)
        });
      } catch {}
    }
  };

  const handleSendComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentInput.trim()) return;
    const identity = resolveCommentIdentity();
    void postCommentToStream({
      ...identity,
      text: commentInput.trim()
    });
    setCommentInput('');
  };

  const handleGenerateRelatedComment = async () => {
    setGeneratingComment(true);
    try {
      const identity =
        commentAsMode === 'host'
          ? {
              author: generateRandomViewerName([streamHostName]),
              avatar: commentWithNoPhoto ? '' : pickUniqueAvatar([], 'viewer'),
              isHost: false
            }
          : resolveCommentIdentity();

      const text = await fetchLiveStreamRandomComment({
        authToken,
        inviteCode,
        topic: streamTopic,
        viewerName: identity.author,
        recentComments: comments.map((c) => ({ author: c.author, text: c.text }))
      });
      if (text) {
        if (!inviteCode || !authToken) {
          await postCommentToStream({ ...identity, text });
        } else {
          await postCommentToStream({ ...identity, text });
        }
      }
    } finally {
      setGeneratingComment(false);
    }
  };

  const handleCopyInviteCode = () => {
    if (!inviteCode) return;
    try {
      navigator.clipboard.writeText(inviteCode);
      showToast(`Invite code ${inviteCode} copied!`, '📋');
    } catch {
      showToast(`Share code: ${inviteCode}`, '📡');
    }
  };

  const handleEndSession = () => {
    showToast(
      mode === 'live-stream'
        ? `Live stream ended (${formatDuration(elapsedSeconds)} · ${viewerCount} viewers)`
        : `Group call ended (${formatDuration(elapsedSeconds)})`,
      mode === 'live-stream' ? '📡' : '📞'
    );
    onClose();
  };

  if (mode === 'live-stream') {
    return (
      <div className="fixed inset-0 z-50 bg-black/95 text-white flex flex-col select-none animate-in fade-in duration-150">
        {/* Top Live Header */}
        <div className="px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-2.5 flex items-center justify-between bg-gradient-to-b from-black/85 to-transparent z-20 gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {streamHostAvatar ? (
              <img
                src={streamHostAvatar}
                alt={streamTitle}
                className="w-10 h-10 rounded-full object-cover border-2 border-rose-500 shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-neutral-800 border-2 border-rose-500 flex items-center justify-center shrink-0">
                <UserIcon className="w-5 h-5 text-white/80" />
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="font-bold text-sm truncate">{streamTitle}</h3>
                <span className="px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-extrabold tracking-wider flex items-center gap-1 shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                  LIVE
                </span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-white/75 truncate">
                <span className="truncate">{streamTopic} · {formatDuration(elapsedSeconds)}</span>
                {inviteCode && (
                  <button
                    type="button"
                    onClick={handleCopyInviteCode}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/15 hover:bg-white/25 text-white font-mono text-[10px] font-bold shrink-0 cursor-pointer"
                    title="Copy live invite code so others can join"
                  >
                    <span>Code: {inviteCode}</span>
                    <Copy className="w-2.5 h-2.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowMediaSetup(!showMediaSetup)}
              className="px-2.5 py-1 rounded-full bg-white/15 hover:bg-white/25 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              title="Add or change video / image"
            >
              <Film className="w-3.5 h-3.5 text-sky-400" />
              <span className="hidden sm:inline">Add Video / Image</span>
            </button>
            <div className="px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-md text-xs font-bold flex items-center gap-1">
              <Eye className="w-3.5 h-3.5 text-rose-400" />
              <span>{viewerCount}</span>
            </div>
            <button
              type="button"
              onClick={handleEndSession}
              className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition cursor-pointer"
              title="Leave / End Live Stream"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Video / Image Setter Drawer */}
        {showMediaSetup && renderMediaSetupDrawer()}

        {/* Center Video / Image Stage */}
        <div className="flex-1 relative flex flex-col justify-between overflow-hidden mx-3 mb-2 rounded-3xl bg-gradient-to-br from-neutral-900 via-slate-900 to-neutral-950 border border-white/10">
          {mediaType === 'video' && videoUrl && isVideoOn ? (
            <video
              key={videoUrl}
              src={videoUrl}
              autoPlay
              loop
              playsInline
              controls
              muted={isMuted}
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : mediaType === 'image' && imageUrl && isVideoOn ? (
            <img
              src={imageUrl}
              alt={streamTitle}
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
              {isVideoOn ? (
                <div className="flex flex-col items-center gap-3">
                  <div className="relative">
                    {streamHostAvatar ? (
                      <img
                        src={streamHostAvatar}
                        alt={streamHostName}
                        className="w-28 h-28 rounded-full object-cover border-4 border-rose-500/80 shadow-2xl"
                      />
                    ) : (
                      <div className="w-28 h-28 rounded-full bg-neutral-800 border-4 border-rose-500/80 shadow-2xl flex items-center justify-center">
                        <UserIcon className="w-12 h-12 text-white/75" />
                      </div>
                    )}
                    {!isMuted && (
                      <span className="absolute -bottom-1 right-1 w-7 h-7 rounded-full bg-emerald-500 border-2 border-black flex items-center justify-center">
                        <Radio className="w-3.5 h-3.5 text-white animate-pulse" />
                      </span>
                    )}
                  </div>
                  <div>
                    <p className="text-base font-bold">{streamHostName} (Host)</p>
                    <p className="text-xs text-white/65 mt-0.5 max-w-xs">{streamTopic}</p>
                    <button
                      type="button"
                      onClick={() => setShowMediaSetup(true)}
                      className="mt-2.5 px-3 py-1 rounded-full bg-white/15 hover:bg-white/25 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Film className="w-3 h-3 text-sky-400" />
                      <span>Add Video or Image to Stream</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2 text-white/60">
                  <VideoOff className="w-10 h-10" />
                  <p className="text-xs font-semibold">Camera paused (Audio live)</p>
                </div>
              )}
            </div>
          )}

          {/* Floating Reactions */}
          <div className="absolute bottom-28 right-5 pointer-events-none flex flex-col items-center z-10">
            {floatingReactions.map((r) => (
              <span
                key={r.id}
                className="text-2xl animate-bounce mb-1 drop-shadow"
                style={{ transform: `translateX(${r.offsetX}px)` }}
              >
                {r.emoji}
              </span>
            ))}
          </div>

          {/* Scrolling Live Viewer Comments Overlay */}
          <div className="relative z-10 mt-auto max-h-56 overflow-y-auto px-3.5 pb-3 pt-8 bg-gradient-to-t from-black/90 via-black/55 to-transparent space-y-2 no-scrollbar">
            {comments.map((c) => (
              <div key={c.id} className="flex items-start gap-2 animate-in fade-in slide-in-from-bottom-1">
                {c.avatar ? (
                  <img
                    src={c.avatar}
                    alt={c.author}
                    className="w-6 h-6 rounded-full object-cover shrink-0 mt-0.5 border border-white/20"
                  />
                ) : (
                  <div className="w-6 h-6 rounded-full bg-neutral-700 border border-white/20 flex items-center justify-center shrink-0 mt-0.5">
                    <UserIcon className="w-3.5 h-3.5 text-white/80" />
                  </div>
                )}
                <div className="bg-black/50 backdrop-blur-xs px-2.5 py-1.5 rounded-2xl border border-white/10 max-w-[85%]">
                  <span
                    className={`text-[11px] font-bold mr-1.5 ${
                      c.isHost ? 'text-rose-400' : 'text-sky-300'
                    }`}
                  >
                    {c.author}
                    {c.isHost ? ' (Host)' : ''}
                  </span>
                  <span className="text-xs text-white/95 leading-snug">{c.text}</span>
                </div>
              </div>
            ))}
            <div ref={commentsEndRef} />
          </div>
        </div>

        {/* Bottom Stream Controls & Comment-As-Anyone Composer */}
        <div className="px-3 pb-[max(1rem,env(safe-area-inset-bottom))] pt-1 space-y-2">
          {/* Comment Identity Switcher Row */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="text-white/60 font-semibold">Comment as:</span>
            <button
              type="button"
              onClick={() => setCommentAsMode('host')}
              className={`px-2 py-0.5 rounded-full font-bold cursor-pointer ${
                commentAsMode === 'host' ? 'bg-rose-600 text-white' : 'bg-white/10 text-white/75'
              }`}
            >
              Me ({streamHostName.split(' ')[0]})
            </button>
            <button
              type="button"
              onClick={() => setCommentAsMode('custom')}
              className={`px-2 py-0.5 rounded-full font-bold cursor-pointer ${
                commentAsMode === 'custom' ? 'bg-sky-600 text-white' : 'bg-white/10 text-white/75'
              }`}
            >
              Custom
            </button>
            <button
              type="button"
              onClick={() => setCommentAsMode('random')}
              className={`px-2 py-0.5 rounded-full font-bold cursor-pointer ${
                commentAsMode === 'random' ? 'bg-emerald-600 text-white' : 'bg-white/10 text-white/75'
              }`}
            >
              Random Viewer
            </button>

            <button
              type="button"
              onClick={() => setCommentWithNoPhoto(!commentWithNoPhoto)}
              className={`px-2 py-0.5 rounded-full font-semibold cursor-pointer ${
                commentWithNoPhoto ? 'bg-amber-500/25 text-amber-300' : 'bg-white/10 text-white/70'
              }`}
              title="Toggle whether viewer comment uses no profile picture"
            >
              {commentWithNoPhoto ? 'No Photo ✓' : 'With Photo'}
            </button>

            <button
              type="button"
              onClick={handleGenerateRelatedComment}
              disabled={generatingComment}
              className="ml-auto px-2.5 py-0.5 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
              title="Generate a random related viewer comment"
            >
              <Sparkles className="w-3 h-3" />
              <span>{generatingComment ? 'Thinking...' : '+ Related Comment'}</span>
            </button>
          </div>

          {commentAsMode === 'custom' && (
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={customAuthorName}
                onChange={(e) => setCustomAuthorName(e.target.value)}
                placeholder="Viewer name..."
                className="flex-1 px-3 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs text-white placeholder-white/50 outline-none focus:border-sky-400"
              />
              <button
                type="button"
                onClick={() => setCustomAuthorName(generateRandomViewerName([streamHostName]))}
                className="px-2.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Shuffle className="w-3 h-3" />
                <span>Random Name</span>
              </button>
            </div>
          )}

          <form onSubmit={handleSendComment} className="flex items-center gap-2">
            <input
              type="text"
              value={commentInput}
              onChange={(e) => setCommentInput(e.target.value)}
              placeholder={
                commentAsMode === 'custom'
                  ? `Comment as ${customAuthorName || 'Viewer'}...`
                  : commentAsMode === 'random'
                    ? 'Comment as a random viewer...'
                    : 'Say something in the live stream...'
              }
              className="flex-1 px-3.5 py-2 rounded-full bg-white/10 border border-white/15 text-xs text-white placeholder-white/50 outline-none focus:border-rose-400"
            />
            <button
              type="submit"
              className="w-9 h-9 rounded-full flex items-center justify-center text-white shrink-0 cursor-pointer"
              style={{ backgroundColor: brandColor }}
              title="Send comment"
            >
              <Send className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => triggerReaction('❤️')}
              className="w-9 h-9 rounded-full bg-rose-500/25 hover:bg-rose-500/40 text-rose-400 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Heart className="w-4 h-4 fill-current" />
            </button>
            <button
              type="button"
              onClick={() => triggerReaction('🔥')}
              className="w-9 h-9 rounded-full bg-amber-500/25 hover:bg-amber-500/40 text-amber-400 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Flame className="w-4 h-4 fill-current" />
            </button>
          </form>

          <div className="flex items-center justify-around py-1">
            <button
              type="button"
              onClick={() => setIsMuted(!isMuted)}
              className={`px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                isMuted ? 'bg-red-500/25 text-red-300' : 'bg-white/15 text-white'
              }`}
            >
              {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              <span>{isMuted ? 'Muted' : 'Mic On'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsVideoOn(!isVideoOn)}
              className={`px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                !isVideoOn ? 'bg-red-500/25 text-red-300' : 'bg-white/15 text-white'
              }`}
            >
              {isVideoOn ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
              <span>{isVideoOn ? 'Cam On' : 'Cam Off'}</span>
            </button>

            <button
              type="button"
              onClick={handleEndSession}
              className="px-4 py-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <PhoneOff className="w-4 h-4" />
              <span>{initialRoom ? 'Leave Live' : 'End Live'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // GROUP CALL UI
  const allTiles = [
    {
      id: 'host-me',
      name: `${hostName} (You)`,
      avatar: hostAvatar || avatar || participants[0]?.avatar,
      isSelf: true
    },
    ...participants.map((p) => ({
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      isSelf: false
    }))
  ];

  return (
    <div className="fixed inset-0 z-50 bg-neutral-950 text-white flex flex-col select-none animate-in fade-in duration-150">
      {/* Header */}
      <div className="px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-3 flex items-center justify-between gap-2 border-b border-white/10">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="w-7 h-7 rounded-full flex items-center justify-center text-white shrink-0"
              style={{ backgroundColor: brandColor }}
            >
              <Users className="w-4 h-4" />
            </span>
            <h3 className="font-bold text-base truncate">{title}</h3>
          </div>
          <p className="text-xs text-emerald-400 font-semibold mt-0.5">
            Live Video Call · {allTiles.length} connected · {formatDuration(elapsedSeconds)}
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowMediaSetup(!showMediaSetup)}
            className="px-3 py-1.5 rounded-full bg-sky-600/80 hover:bg-sky-600 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            title="Add video or image to live video call"
          >
            <Film className="w-3.5 h-3.5" />
            <span>Video / Image</span>
          </button>
          <button
            type="button"
            onClick={handleInviteRandomMember}
            className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </div>
      </div>

      {/* Video / Image Drawer inside Live Video Call */}
      {showMediaSetup && <div className="pt-2">{renderMediaSetupDrawer()}</div>}

      {/* Active Shared Video or Image Stage when added to Live Video Call */}
      {isVideoOn && ((mediaType === 'video' && videoUrl) || (mediaType === 'image' && imageUrl)) && (
        <div className="mx-4 mt-3 relative rounded-3xl overflow-hidden bg-black border border-white/15 aspect-video max-h-64 shrink-0">
          {mediaType === 'video' && videoUrl ? (
            <video
              key={videoUrl}
              src={videoUrl}
              autoPlay
              loop
              playsInline
              controls
              muted={isMuted}
              className="w-full h-full object-cover"
            />
          ) : (
            <img src={imageUrl} alt={title} className="w-full h-full object-cover" />
          )}
          <button
            type="button"
            onClick={() => void syncMediaToRoom({ videoUrl: '', imageUrl: '', mediaType: 'camera' })}
            className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full bg-black/70 hover:bg-black/90 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
          >
            <X className="w-3 h-3" />
            <span>Close Media</span>
          </button>
        </div>
      )}

      {/* Participant Grid */}
      <div className="flex-1 overflow-y-auto p-4 grid grid-cols-2 gap-3 content-start">
        {allTiles.map((tile, idx) => {
          const isSpeaking = idx === activeSpeakerIdx && !(tile.isSelf && isMuted);
          return (
            <div
              key={tile.id}
              className={`relative aspect-[4/4.3] rounded-3xl bg-neutral-900 border-2 flex flex-col items-center justify-center p-3 transition-all ${
                isSpeaking ? 'border-emerald-400 shadow-[0_0_24px_rgba(52,211,153,0.22)]' : 'border-white/10'
              }`}
            >
              <div className="relative">
                {tile.avatar ? (
                  <img
                    src={tile.avatar}
                    alt={tile.name}
                    className={`w-20 h-20 rounded-full object-cover border-2 ${
                      isSpeaking ? 'border-emerald-400 scale-105' : 'border-white/20'
                    } transition`}
                  />
                ) : (
                  <div
                    className={`w-20 h-20 rounded-full bg-neutral-800 border-2 flex items-center justify-center ${
                      isSpeaking ? 'border-emerald-400 scale-105' : 'border-white/20'
                    } transition`}
                  >
                    <UserIcon className="w-9 h-9 text-white/75" />
                  </div>
                )}
                {isSpeaking && (
                  <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center border-2 border-neutral-900">
                    <Volume2 className="w-3 h-3 animate-pulse" />
                  </span>
                )}
              </div>
              <span className="text-xs font-bold mt-3 truncate max-w-full text-center">
                {tile.name}
              </span>
              <span className="text-[10px] text-white/55 mt-0.5">
                {tile.isSelf && isMuted ? 'Muted' : isSpeaking ? 'Speaking...' : 'Connected'}
              </span>
            </div>
          );
        })}
      </div>

      {/* Controls */}
      <div className="px-6 py-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] bg-neutral-900/90 border-t border-white/10 flex items-center justify-around">
        <button
          type="button"
          onClick={() => setIsSpeakerOn(!isSpeakerOn)}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition cursor-pointer ${
            isSpeakerOn ? 'bg-white text-neutral-900' : 'bg-white/15 text-white'
          }`}
          title="Speaker"
        >
          <Volume2 className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => setIsVideoOn(!isVideoOn)}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition cursor-pointer ${
            isVideoOn ? 'bg-white/20 text-white' : 'bg-red-500/25 text-red-300'
          }`}
          title="Toggle Video"
        >
          {isVideoOn ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
        </button>

        <button
          type="button"
          onClick={() => setShowMediaSetup(!showMediaSetup)}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition cursor-pointer ${
            showMediaSetup || videoUrl || imageUrl ? 'bg-sky-600 text-white' : 'bg-white/20 text-white'
          }`}
          title="Add Video or Image"
        >
          <ImageIcon className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => setIsMuted(!isMuted)}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition cursor-pointer ${
            isMuted ? 'bg-red-500/25 text-red-300' : 'bg-white/20 text-white'
          }`}
          title="Toggle Microphone"
        >
          {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>

        <button
          type="button"
          onClick={handleEndSession}
          className="w-14 h-12 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shadow-lg transition cursor-pointer"
          title="End Group Call"
        >
          <PhoneOff className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
