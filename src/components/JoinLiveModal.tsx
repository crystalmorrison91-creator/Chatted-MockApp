import React, { useEffect, useState } from 'react';
import { Radio, X, Loader2, Users } from 'lucide-react';
import { LiveStreamRoom } from '../types';
import { parseApiJson } from '../utils/api';
import { showToast } from '../utils/toast';

interface JoinLiveModalProps {
  authToken?: string | null;
  onClose: () => void;
  onJoinedRoom: (room: LiveStreamRoom) => void;
}

interface LiveRoomSummary {
  inviteCode: string;
  title: string;
  topic: string;
  hostName: string;
  appType: string;
  viewerCount: number;
  hasVideo: boolean;
}

export const JoinLiveModal: React.FC<JoinLiveModalProps> = ({
  authToken,
  onClose,
  onJoinedRoom
}) => {
  const [code, setCode] = useState('');
  const [joining, setJoining] = useState(false);
  const [activeRooms, setActiveRooms] = useState<LiveRoomSummary[]>([]);

  useEffect(() => {
    if (!authToken) return;
    fetch('/api/livestreams', {
      headers: { Authorization: `Bearer ${authToken}` }
    })
      .then((r) => parseApiJson<{ rooms?: LiveRoomSummary[] }>(r))
      .then((data) => {
        if (Array.isArray(data?.rooms)) setActiveRooms(data.rooms);
      })
      .catch(() => {});
  }, [authToken]);

  const joinByCode = async (targetCode: string) => {
    const clean = targetCode.trim().toUpperCase();
    if (!clean) {
      showToast('Enter a live invite code.', '📺');
      return;
    }
    if (!authToken) {
      showToast('Please sign in first.', '🔐');
      return;
    }
    setJoining(true);
    try {
      const resp = await fetch(`/api/livestreams/${encodeURIComponent(clean)}?join=1`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const data = await parseApiJson<{ room?: LiveStreamRoom; error?: string }>(resp);
      if (!resp.ok || !data?.room) {
        showToast(data?.error || 'Live stream code not found.', '⚠️');
        return;
      }
      onJoinedRoom(data.room);
    } catch {
      showToast('Could not connect to live stream.', '⚠️');
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[105] bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-sm bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-t-3xl sm:rounded-3xl shadow-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-neutral-200 dark:border-neutral-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-rose-500/15 text-rose-500 flex items-center justify-center">
              <Radio className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold">Join Live Stream</h3>
              <p className="text-[11px] text-neutral-500">Enter a shared invite code (works with or without a photo)</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-center text-neutral-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void joinByCode(code);
            }}
            className="space-y-2.5"
          >
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Enter 6-character invite code (e.g. A7K9P2)"
              maxLength={10}
              className="w-full rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 px-3.5 py-2.5 text-sm font-mono uppercase tracking-widest outline-none focus:ring-2 focus:ring-rose-500"
            />
            <button
              type="submit"
              disabled={joining}
              className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-60 cursor-pointer"
            >
              {joining ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Joining Live...</span>
                </>
              ) : (
                <>
                  <Radio className="w-4 h-4" />
                  <span>Join With Invite Code</span>
                </>
              )}
            </button>
          </form>

          {activeRooms.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-neutral-200 dark:border-neutral-800">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
                Active Live Rooms
              </p>
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {activeRooms.map((r) => (
                  <button
                    key={r.inviteCode}
                    type="button"
                    onClick={() => void joinByCode(r.inviteCode)}
                    className="w-full text-left p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800 flex items-center justify-between gap-2 transition cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">{r.title}</div>
                      <div className="text-[11px] text-neutral-500 truncate">
                        Host: {r.hostName} · {r.topic}
                      </div>
                    </div>
                    <div className="shrink-0 flex flex-col items-end gap-0.5">
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-rose-500/15 text-rose-600 dark:text-rose-400">
                        {r.inviteCode}
                      </span>
                      <span className="text-[10px] text-neutral-400 inline-flex items-center gap-0.5">
                        <Users className="w-2.5 h-2.5" /> {r.viewerCount}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
