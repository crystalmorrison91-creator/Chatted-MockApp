import React from 'react';
import {
  FileText,
  Calendar,
  Pin,
  BookmarkCheck,
  Trash2,
  Camera,
  Image as ImageIcon,
  Phone,
  Video,
  ArrowLeftRight,
  User as UserIcon,
  Sliders,
  Sparkles,
  CalendarClock
} from 'lucide-react';

interface ProfileTwoSideSwitcherProps {
  activeSide: 'profile' | 'functions';
  onChangeSide: (side: 'profile' | 'functions') => void;
  accentHex?: string;
}

export const ProfileTwoSideSwitcher: React.FC<ProfileTwoSideSwitcherProps> = ({
  activeSide,
  onChangeSide,
  accentHex = '#0084fe'
}) => {
  return (
    <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-neutral-100 dark:bg-neutral-800 w-full select-none">
      <button
        type="button"
        onClick={() => onChangeSide('profile')}
        style={activeSide === 'profile' ? { color: accentHex } : undefined}
        className={`py-2 px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
          activeSide === 'profile'
            ? 'bg-white dark:bg-neutral-900 shadow-xs'
            : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200'
        }`}
      >
        <UserIcon className="w-3.5 h-3.5" />
        <span>Profile &amp; Photo</span>
      </button>

      <button
        type="button"
        onClick={() => onChangeSide('functions')}
        style={activeSide === 'functions' ? { color: accentHex } : undefined}
        className={`py-2 px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
          activeSide === 'functions'
            ? 'bg-white dark:bg-neutral-900 shadow-xs'
            : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200'
        }`}
      >
        <Sliders className="w-3.5 h-3.5" />
        <span>Chat Functions</span>
      </button>
    </div>
  );
};

interface ChatProfileFunctionsTableProps {
  accentHex?: string;
  onOpenSmartCreator?: () => void;
  onChangePhoto?: () => void;
  onAddDateDivider?: () => void;
  autoCreateDivider?: boolean;
  onToggleAutoCreateDivider?: () => void;
  showAbbreviateDivider?: boolean;
  autoAbbreviateDivider?: boolean;
  onToggleAutoAbbreviateDivider?: () => void;
  sendingAs?: 'me' | 'other';
  contactName?: string;
  onToggleSendingAs?: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
  hasWallpaper?: boolean;
  onChangeWallpaper?: () => void;
  onResetWallpaper?: () => void;
  onStartAudioCall?: () => void;
  onStartVideoCall?: () => void;
  onSaveChat?: () => void;
  onDeleteChat?: () => void;
}

export const ChatProfileFunctionsTable: React.FC<ChatProfileFunctionsTableProps> = ({
  accentHex = '#0084fe',
  onOpenSmartCreator,
  onChangePhoto,
  onAddDateDivider,
  autoCreateDivider,
  onToggleAutoCreateDivider,
  showAbbreviateDivider = false,
  autoAbbreviateDivider = true,
  onToggleAutoAbbreviateDivider,
  sendingAs,
  contactName,
  onToggleSendingAs,
  isPinned,
  onTogglePin,
  hasWallpaper,
  onChangeWallpaper,
  onResetWallpaper,
  onStartAudioCall,
  onStartVideoCall,
  onSaveChat,
  onDeleteChat
}) => {
  return (
    <div className="w-full rounded-2xl border border-neutral-200 dark:border-neutral-700 overflow-hidden bg-white dark:bg-neutral-900 shadow-2xs text-left">
      <div className="px-3.5 py-2.5 bg-neutral-50 dark:bg-neutral-800/80 border-b border-neutral-200 dark:border-neutral-700 flex items-center justify-between">
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
          Chat Functions &amp; Controls
        </span>
        <span className="text-[10px] font-semibold text-neutral-400">
          Table View
        </span>
      </div>

      <table className="w-full border-collapse text-xs">
        <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
          {/* Smart Conversation Creator (in individual chat!) */}
          {onOpenSmartCreator && (
            <tr className="bg-gradient-to-r from-[#0084fe]/6 to-indigo-500/6 dark:from-[#0084fe]/12 dark:to-indigo-500/12">
              <td className="px-3.5 py-2.5 align-middle border-r border-neutral-200 dark:border-neutral-800">
                <div className="font-bold text-neutral-900 dark:text-white flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#0084fe] shrink-0" />
                  <span>Smart Chat Creator</span>
                </div>
                <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                  Add messages &amp; photos to this chat
                </div>
              </td>
              <td className="px-3 py-2.5 text-right align-middle whitespace-nowrap">
                <button
                  type="button"
                  onClick={onOpenSmartCreator}
                  style={{ backgroundColor: accentHex }}
                  className="px-3 py-1.5 rounded-xl text-white text-[11px] font-extrabold inline-flex items-center gap-1 shadow-xs hover:opacity-90 transition cursor-pointer"
                >
                  <FileText className="w-3 h-3" />
                  <span>Open Creator</span>
                </button>
              </td>
            </tr>
          )}

          {/* Profile Picture */}
          {onChangePhoto && (
            <tr>
              <td className="px-3.5 py-2.5 align-middle border-r border-neutral-200 dark:border-neutral-800">
                <div className="font-semibold text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5 opacity-75 shrink-0" />
                  <span>Profile Photo</span>
                </div>
                <div className="text-[10px] text-neutral-400">Upload custom contact picture</div>
              </td>
              <td className="px-3 py-2.5 text-right align-middle whitespace-nowrap">
                <button
                  type="button"
                  onClick={onChangePhoto}
                  className="px-3 py-1.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-100 text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer"
                >
                  <Camera className="w-3 h-3" />
                  <span>Change</span>
                </button>
              </td>
            </tr>
          )}

          {/* Add Date Divider */}
          {onAddDateDivider && (
            <tr>
              <td className="px-3.5 py-2.5 align-middle border-r border-neutral-200 dark:border-neutral-800">
                <div className="font-semibold text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 opacity-75 shrink-0" />
                  <span>Date Divider</span>
                </div>
                <div className="text-[10px] text-neutral-400">Insert divider pill into chat</div>
              </td>
              <td className="px-3 py-2.5 text-right align-middle whitespace-nowrap">
                <button
                  type="button"
                  onClick={onAddDateDivider}
                  className="px-3 py-1.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-100 text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer"
                >
                  <Calendar className="w-3 h-3" />
                  <span>+ Add</span>
                </button>
              </td>
            </tr>
          )}

          {/* Auto-Create Date Divider */}
          {onToggleAutoCreateDivider && (
            <tr>
              <td className="px-3.5 py-2.5 align-middle border-r border-neutral-200 dark:border-neutral-800">
                <div className="font-semibold text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5">
                  <CalendarClock className="w-3.5 h-3.5 opacity-75 shrink-0" />
                  <span>Auto-Create Divider</span>
                </div>
                <div className="text-[10px] text-neutral-400">Insert divider on new messages</div>
              </td>
              <td className="px-3 py-2.5 text-right align-middle whitespace-nowrap">
                <button
                  type="button"
                  onClick={onToggleAutoCreateDivider}
                  style={autoCreateDivider ? { backgroundColor: accentHex } : undefined}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                    autoCreateDivider
                      ? 'text-white'
                      : 'bg-neutral-200 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300'
                  }`}
                >
                  {autoCreateDivider ? 'On' : 'Off'}
                </button>
              </td>
            </tr>
          )}

          {/* iPhone WhatsApp Auto-Abbreviate Divider */}
          {showAbbreviateDivider && onToggleAutoAbbreviateDivider && (
            <tr>
              <td className="px-3.5 py-2.5 align-middle border-r border-neutral-200 dark:border-neutral-800">
                <div className="font-semibold text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 opacity-75 shrink-0" />
                  <span>Abbreviate Dates</span>
                </div>
                <div className="text-[10px] text-neutral-400">Format dividers e.g. Mar 10, 2026</div>
              </td>
              <td className="px-3 py-2.5 text-right align-middle whitespace-nowrap">
                <button
                  type="button"
                  onClick={onToggleAutoAbbreviateDivider}
                  style={autoAbbreviateDivider ? { backgroundColor: accentHex } : undefined}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                    autoAbbreviateDivider
                      ? 'text-white'
                      : 'bg-neutral-200 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300'
                  }`}
                >
                  {autoAbbreviateDivider ? 'On' : 'Off'}
                </button>
              </td>
            </tr>
          )}

          {/* Sending As Toggle */}
          {onToggleSendingAs && sendingAs && (
            <tr>
              <td className="px-3.5 py-2.5 align-middle border-r border-neutral-200 dark:border-neutral-800">
                <div className="font-semibold text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5">
                  <ArrowLeftRight className="w-3.5 h-3.5 opacity-75 shrink-0" />
                  <span>Sending As</span>
                </div>
                <div className="text-[10px] text-neutral-400">
                  Current: {sendingAs === 'me' ? 'You ▶' : `◀ ${contactName || 'Contact'}`}
                </div>
              </td>
              <td className="px-3 py-2.5 text-right align-middle whitespace-nowrap">
                <button
                  type="button"
                  onClick={onToggleSendingAs}
                  className="px-3 py-1.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-100 text-[11px] font-bold transition cursor-pointer"
                >
                  Switch
                </button>
              </td>
            </tr>
          )}

          {/* Pin Chat */}
          {onTogglePin && (
            <tr>
              <td className="px-3.5 py-2.5 align-middle border-r border-neutral-200 dark:border-neutral-800">
                <div className="font-semibold text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5">
                  <Pin className="w-3.5 h-3.5 opacity-75 shrink-0" />
                  <span>Pin Chat</span>
                </div>
                <div className="text-[10px] text-neutral-400">Keep at top of chat list</div>
              </td>
              <td className="px-3 py-2.5 text-right align-middle whitespace-nowrap">
                <button
                  type="button"
                  onClick={onTogglePin}
                  style={isPinned ? { backgroundColor: accentHex } : undefined}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                    isPinned
                      ? 'text-white'
                      : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200'
                  }`}
                >
                  {isPinned ? 'Pinned' : 'Pin'}
                </button>
              </td>
            </tr>
          )}

          {/* Chat Wallpaper */}
          {onChangeWallpaper && (
            <tr>
              <td className="px-3.5 py-2.5 align-middle border-r border-neutral-200 dark:border-neutral-800">
                <div className="font-semibold text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 opacity-75 shrink-0" />
                  <span>Chat Wallpaper</span>
                </div>
                <div className="text-[10px] text-neutral-400">
                  {hasWallpaper ? 'Custom background active' : 'Default background'}
                </div>
              </td>
              <td className="px-3 py-2.5 text-right align-middle whitespace-nowrap">
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={onChangeWallpaper}
                    className="px-3 py-1.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-100 text-[11px] font-bold cursor-pointer"
                  >
                    {hasWallpaper ? 'Change' : 'Set'}
                  </button>
                  {hasWallpaper && onResetWallpaper && (
                    <button
                      type="button"
                      onClick={onResetWallpaper}
                      className="px-2 py-1.5 rounded-xl bg-red-500/10 text-red-600 text-[11px] font-bold cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </td>
            </tr>
          )}

          {/* Calls */}
          {(onStartAudioCall || onStartVideoCall) && (
            <tr>
              <td className="px-3.5 py-2.5 align-middle border-r border-neutral-200 dark:border-neutral-800">
                <div className="font-semibold text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 opacity-75 shrink-0" />
                  <span>Calls</span>
                </div>
                <div className="text-[10px] text-neutral-400">Start audio or video call</div>
              </td>
              <td className="px-3 py-2.5 text-right align-middle whitespace-nowrap">
                <div className="inline-flex items-center gap-1">
                  {onStartAudioCall && (
                    <button
                      type="button"
                      onClick={onStartAudioCall}
                      className="px-2.5 py-1.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 text-neutral-800 dark:text-neutral-100 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Phone className="w-3 h-3" />
                      <span>Audio</span>
                    </button>
                  )}
                  {onStartVideoCall && (
                    <button
                      type="button"
                      onClick={onStartVideoCall}
                      className="px-2.5 py-1.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 text-neutral-800 dark:text-neutral-100 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Video className="w-3 h-3" />
                      <span>Video</span>
                    </button>
                  )}
                </div>
              </td>
            </tr>
          )}

          {/* Save Chat */}
          {onSaveChat && (
            <tr>
              <td className="px-3.5 py-2.5 align-middle border-r border-neutral-200 dark:border-neutral-800">
                <div className="font-semibold text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5">
                  <BookmarkCheck className="w-3.5 h-3.5 text-[#0084fe] shrink-0" />
                  <span>Save Chat</span>
                </div>
                <div className="text-[10px] text-neutral-400">Save to your chat list</div>
              </td>
              <td className="px-3 py-2.5 text-right align-middle whitespace-nowrap">
                <button
                  type="button"
                  onClick={onSaveChat}
                  className="px-3 py-1.5 rounded-xl bg-[#0084fe]/12 hover:bg-[#0084fe]/20 text-[#0084fe] text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer"
                >
                  <BookmarkCheck className="w-3 h-3" />
                  <span>Save</span>
                </button>
              </td>
            </tr>
          )}

          {/* Delete Chat (only inside profile modal!) */}
          {onDeleteChat && (
            <tr className="bg-red-50/40 dark:bg-red-950/20">
              <td className="px-3.5 py-2.5 align-middle border-r border-neutral-200 dark:border-neutral-800">
                <div className="font-bold text-red-600 dark:text-red-400 flex items-center gap-1.5">
                  <Trash2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Delete Chat</span>
                </div>
                <div className="text-[10px] text-red-500/80">Remove this conversation</div>
              </td>
              <td className="px-3 py-2.5 text-right align-middle whitespace-nowrap">
                <button
                  type="button"
                  onClick={onDeleteChat}
                  className="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Delete</span>
                </button>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};
