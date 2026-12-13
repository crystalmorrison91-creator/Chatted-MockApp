import React, { useState } from 'react';
import { User } from '../types';
import { RefreshCw, UserPlus, Users, X } from 'lucide-react';
import {
  generateRandomGroupMembers,
  generateRandomUsers,
  pickUniqueAvatar
} from '../utils/randomUsers';
import { showToast } from '../utils/toast';

interface MemberManagerProps {
  members: User[];
  onChange: (nextMembers: User[]) => void;
  label?: string;
  accent?: 'blue' | 'emerald' | 'purple' | 'rose';
  isDarkMode?: boolean;
  minMembers?: number;
  usedAvatars?: string[];
}

export const MemberManager: React.FC<MemberManagerProps> = ({
  members,
  onChange,
  label = 'Members',
  accent = 'blue',
  isDarkMode,
  minMembers = 0,
  usedAvatars = []
}) => {
  const [customName, setCustomName] = useState('');
  const [bulkCount, setBulkCount] = useState('10');
  const [showAllMembers, setShowAllMembers] = useState(false);

  const accentText =
    accent === 'emerald'
      ? 'text-emerald-600 dark:text-emerald-400'
      : accent === 'purple'
        ? 'text-purple-600 dark:text-purple-400'
        : accent === 'rose'
          ? 'text-[#fe2c55]'
          : 'text-[#0084fe]';

  const accentBg =
    accent === 'emerald'
      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
      : accent === 'purple'
        ? 'bg-purple-600 hover:bg-purple-700 text-white'
        : accent === 'rose'
          ? 'bg-[#fe2c55] hover:bg-[#e4244a] text-white'
          : 'bg-[#0084fe] hover:bg-[#0070d8] text-white';

  const handleAddCustom = () => {
    const trimmed = customName.trim();
    if (!trimmed) return;
    const rawNames = trimmed
      .split(',')
      .map((n) => n.trim())
      .filter(Boolean);
    if (rawNames.length === 0) return;

    const currentAvatars = [
      ...usedAvatars,
      ...members.map((m) => m.avatar).filter(Boolean)
    ];

    const created: User[] = rawNames.map((name, idx) => {
      const avatar = pickUniqueAvatar(currentAvatars, name);
      currentAvatars.push(avatar);
      return {
        id: `custom-m-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        name,
        handle: `@${name.toLowerCase().replace(/[^a-z0-9]+/g, '.') || 'member'}`,
        avatar,
        isOnline: true,
        lastSeen: 'Active now',
        autoReply: {
          enabled: true,
          mode: 'friend',
          delayMs: 1400
        }
      };
    });

    onChange([...members, ...created]);
    setCustomName('');
    showToast(
      created.length === 1
        ? `Added ${created[0].name}`
        : `Added ${created.length} members`,
      '👥'
    );
  };

  const handleAddRandomBatch = (count: number) => {
    const safeCount = Math.max(1, Math.floor(count));
    const existingNames = members.map((m) => m.name);
    const existingAvatars = [
      ...usedAvatars,
      ...members.map((m) => m.avatar).filter(Boolean)
    ];
    const added = generateRandomUsers(safeCount, existingNames, 'member', existingAvatars);
    onChange([...members, ...added]);
    if (safeCount > 1) {
      showToast(`Added ${added.length} members`, '👥');
    }
  };

  const handleRemoveMember = (id: string) => {
    if (members.length <= minMembers) return;
    onChange(members.filter((m) => m.id !== id));
  };

  const inputClass =
    isDarkMode === true
      ? 'bg-[#2c2c2e] border-white/10 text-white placeholder-[#8e8e93]'
      : isDarkMode === false
        ? 'bg-white border-neutral-200 text-neutral-900 placeholder-neutral-400'
        : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-white placeholder-neutral-400';

  const chipClass =
    isDarkMode === true
      ? 'bg-[#2c2c2e] border-white/10 text-neutral-200'
      : isDarkMode === false
        ? 'bg-white border-neutral-200 text-neutral-800'
        : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200';

  const visibleLimit = showAllMembers ? members.length : 80;
  const visibleMembers = members.slice(0, visibleLimit);
  const hiddenCount = Math.max(0, members.length - visibleMembers.length);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-[11px] font-bold opacity-85 flex items-center gap-1">
          <Users className="w-3.5 h-3.5" />
          <span>
            {label} ({members.length.toLocaleString()})
          </span>
        </span>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => {
              const nextCount = Math.max(4, Math.min(members.length || 4, 24));
              onChange(generateRandomGroupMembers(nextCount));
              showToast('Shuffled members', '🎲');
            }}
            className={`text-[10px] font-bold hover:underline flex items-center gap-0.5 cursor-pointer ${accentText}`}
          >
            <RefreshCw className="w-3 h-3" />
            <span>Shuffle</span>
          </button>
          <button
            type="button"
            onClick={() => handleAddRandomBatch(1)}
            className={`text-[10px] font-bold hover:underline cursor-pointer ${accentText}`}
          >
            +1
          </button>
          <button
            type="button"
            onClick={() => handleAddRandomBatch(10)}
            className={`text-[10px] font-bold hover:underline cursor-pointer ${accentText}`}
          >
            +10
          </button>
          <button
            type="button"
            onClick={() => handleAddRandomBatch(50)}
            className={`text-[10px] font-bold hover:underline cursor-pointer ${accentText}`}
          >
            +50
          </button>
        </div>
      </div>

      {/* Custom member name input + unlimited bulk count */}
      <div className="flex items-center gap-1.5">
        <input
          type="text"
          value={customName}
          onChange={(e) => setCustomName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAddCustom();
            }
          }}
          placeholder="Name or comma-separated list..."
          className={`flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border text-[11px] outline-none ${inputClass}`}
        />
        <button
          type="button"
          onClick={handleAddCustom}
          disabled={!customName.trim()}
          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 shrink-0 disabled:opacity-45 cursor-pointer ${accentBg}`}
        >
          <UserPlus className="w-3 h-3" />
          <span>Add</span>
        </button>
      </div>

      <div className="flex items-center gap-1.5">
        <span className="text-[10px] opacity-70 shrink-0">Bulk random:</span>
        <input
          type="number"
          min={1}
          value={bulkCount}
          onChange={(e) => setBulkCount(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              const parsed = parseInt(bulkCount, 10);
              if (parsed > 0) handleAddRandomBatch(parsed);
            }
          }}
          className={`w-16 px-2 py-1 rounded-lg border text-[11px] outline-none ${inputClass}`}
        />
        <button
          type="button"
          onClick={() => {
            const parsed = parseInt(bulkCount, 10);
            if (Number.isFinite(parsed) && parsed > 0) {
              handleAddRandomBatch(parsed);
            }
          }}
          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${accentBg}`}
        >
          + Add Any Amount
        </button>
      </div>

      {/* Scrollable Member Chips */}
      {members.length > 0 && (
        <div className="max-h-36 overflow-y-auto pr-0.5 space-y-1.5">
          <div className="flex flex-wrap gap-1.5">
            {visibleMembers.map((m) => (
              <span
                key={m.id}
                className={`inline-flex items-center gap-1 border rounded-full pl-1 pr-1.5 py-0.5 text-[10px] font-medium ${chipClass}`}
              >
                <img
                  src={m.avatar}
                  alt={m.name}
                  className="w-4 h-4 rounded-full aspect-square object-cover shrink-0"
                />
                <span className="truncate max-w-[96px]">{m.name}</span>
                {members.length > minMembers && (
                  <button
                    type="button"
                    onClick={() => handleRemoveMember(m.id)}
                    className="text-neutral-400 hover:text-red-500 ml-0.5 cursor-pointer"
                    title={`Remove ${m.name}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </span>
            ))}
          </div>
          {hiddenCount > 0 && (
            <button
              type="button"
              onClick={() => setShowAllMembers(true)}
              className={`text-[10px] font-bold hover:underline cursor-pointer ${accentText}`}
            >
              Show all {members.length.toLocaleString()} members (+{hiddenCount.toLocaleString()} more)
            </button>
          )}
          {showAllMembers && members.length > 80 && (
            <button
              type="button"
              onClick={() => setShowAllMembers(false)}
              className={`text-[10px] font-bold hover:underline cursor-pointer ${accentText}`}
            >
              Collapse list
            </button>
          )}
        </div>
      )}
    </div>
  );
};
