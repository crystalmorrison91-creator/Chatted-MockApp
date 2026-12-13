import React, { useEffect, useState } from 'react';
import { Users, X, Loader2 } from 'lucide-react';
import { SharedGroupRoom } from '../types';
import { parseApiJson } from '../utils/api';
import { showToast } from '../utils/toast';

interface JoinGroupModalProps {
  authToken?: string | null;
  onClose: () => void;
  onJoinedGroup: (group: SharedGroupRoom) => void;
}

interface SharedGroupSummary {
  inviteCode: string;
  appType: string;
  name: string;
  topic: string;
  avatar?: string;
  hostName: string;
  memberCount: number;
}

export const JoinGroupModal: React.FC<JoinGroupModalProps> = ({
  authToken,
  onClose,
  onJoinedGroup
}) => {
  const [code, setCode] = useState('');
  const [joining, setJoining] = useState(false);
  const [activeGroups, setActiveGroups] = useState<SharedGroupSummary[]>([]);

  useEffect(() => {
    if (!authToken) return;
    fetch('/api/groups', {
      headers: { Authorization: `Bearer ${authToken}` }
    })
      .then((r) => parseApiJson<{ groups?: SharedGroupSummary[] }>(r))
      .then((data) => {
        if (Array.isArray(data?.groups)) setActiveGroups(data.groups);
      })
      .catch(() => {});
  }, [authToken]);

  const joinByCode = async (targetCode: string) => {
    const clean = targetCode.trim().toUpperCase();
    if (!clean) {
      showToast('Enter a group invite code.', '👥');
      return;
    }
    if (!authToken) {
      showToast('Please sign in first.', '🔐');
      return;
    }
    setJoining(true);
    try {
      const resp = await fetch('/api/groups/join', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({ inviteCode: clean })
      });
      const data = await parseApiJson<{ group?: SharedGroupRoom; error?: string }>(resp);
      if (!resp.ok || !data?.group) {
        showToast(data?.error || 'Group invite code not found.', '⚠️');
        return;
      }
      onJoinedGroup(data.group);
    } catch {
      showToast('Could not join group chat right now.', '⚠️');
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[105] bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-sm bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-t-3xl sm:rounded-3xl shadow-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-neutral-200 dark:border-neutral-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold">Join Group Chat</h3>
              <p className="text-[11px] text-neutral-500">Enter a shared group invite code to join</p>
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
              placeholder="Enter group code (e.g. G7K9P2)"
              maxLength={10}
              className="w-full rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 px-3.5 py-2.5 text-sm font-mono uppercase tracking-widest outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="submit"
              disabled={joining}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-60 cursor-pointer"
            >
              {joining ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Joining Group...</span>
                </>
              ) : (
                <>
                  <Users className="w-4 h-4" />
                  <span>Join Group With Code</span>
                </>
              )}
            </button>
          </form>

          {activeGroups.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-neutral-200 dark:border-neutral-800">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
                Available Group Chats
              </p>
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {activeGroups.map((g) => (
                  <button
                    key={g.inviteCode}
                    type="button"
                    onClick={() => void joinByCode(g.inviteCode)}
                    className="w-full text-left p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800 flex items-center justify-between gap-2 transition cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">{g.name}</div>
                      <div className="text-[11px] text-neutral-500 truncate">
                        Host: {g.hostName} · {g.topic}
                      </div>
                    </div>
                    <div className="shrink-0 flex flex-col items-end gap-0.5">
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                        {g.inviteCode}
                      </span>
                      <span className="text-[10px] text-neutral-400 inline-flex items-center gap-0.5">
                        <Users className="w-2.5 h-2.5" /> {g.memberCount}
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
