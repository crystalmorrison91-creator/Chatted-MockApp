import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Mic, Pause, Play, User as UserIcon } from 'lucide-react';
import {
  VoiceNotePlaybackState,
  cycleVoiceNoteRate,
  getVoiceNoteState,
  parseVoiceDurationSeconds,
  seekVoiceNote,
  subscribeVoiceNote,
  toggleVoiceNote
} from '../utils/audio';

interface VoiceNoteBubbleProps {
  id: string;
  duration?: string;
  spokenText?: string;
  time: string;
  senderAvatar?: string;
  senderName?: string;
  isMe?: boolean;
  isDarkSurface?: boolean;
  bubbleBgClass?: string;
  statusNode?: React.ReactNode;
  variant?: 'whatsapp' | 'messenger' | 'telegram' | 'imessage' | 'tiktok';
  onFinished?: () => void;
}

const WAVEFORM_PATTERN = [
  0.28, 0.55, 0.72, 0.42, 0.85, 0.62, 0.92, 0.48, 0.76, 0.38,
  0.88, 0.65, 0.52, 0.96, 0.44, 0.74, 0.34, 0.68, 0.54, 0.82,
  0.36, 0.64, 0.46, 0.78, 0.58, 0.32, 0.84, 0.5, 0.7, 0.6
];

const TELEGRAM_WAVEFORM_PATTERN = [
  0.25, 0.45, 0.25, 0.32, 0.68, 0.85, 0.38, 0.28, 0.52, 0.82,
  0.94, 0.58, 0.28, 0.42, 0.74, 0.96, 0.62, 0.44, 0.86, 0.7,
  0.54, 0.88, 0.66, 0.92, 0.48, 0.64
];

const TIKTOK_WAVEFORM_PATTERN = [
  0.22, 0.46, 0.3, 0.72, 0.52, 0.95, 0.68, 0.38, 0.84, 0.62,
  0.96, 0.42, 0.78, 0.55, 0.88, 0.34, 0.66, 0.92, 0.48, 0.74,
  0.4, 0.82, 0.56, 0.64, 0.32, 0.5
];

export const VoiceNoteBubble: React.FC<VoiceNoteBubbleProps> = ({
  id,
  duration = '0:15',
  spokenText,
  time,
  senderAvatar,
  senderName,
  isMe = false,
  isDarkSurface = false,
  bubbleBgClass,
  statusNode,
  variant = 'whatsapp',
  onFinished
}) => {
  const [voiceState, setVoiceState] = useState<VoiceNotePlaybackState>(() => getVoiceNoteState());
  const [showTranscript, setShowTranscript] = useState(false);
  const waveformRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return subscribeVoiceNote(setVoiceState);
  }, []);

  const durationSec = useMemo(() => parseVoiceDurationSeconds(duration, 6), [duration]);
  const isCurrentNote = voiceState.playingId === id;
  const isPlaying = isCurrentNote && voiceState.isPlaying;
  const isPaused = isCurrentNote && voiceState.isPaused;
  const isActiveState = isPlaying || isPaused;
  const progress = isCurrentNote ? voiceState.progress : 0;

  const pattern =
    variant === 'telegram'
      ? TELEGRAM_WAVEFORM_PATTERN
      : variant === 'tiktok'
        ? TIKTOK_WAVEFORM_PATTERN
        : WAVEFORM_PATTERN;

  const activeBarCount = isActiveState
    ? Math.max(1, Math.round(progress * pattern.length))
    : 0;
  const dotPercent = isActiveState ? Math.max(2, Math.min(96, progress * 100)) : 0;

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleVoiceNote(id, spokenText, durationSec, onFinished);
  };

  const handleWaveformClick = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const rect = waveformRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const frac = Math.max(0, Math.min(0.98, (e.clientX - rect.left) / rect.width));
    seekVoiceNote(id, frac, spokenText, durationSec);
  };

  const handleRateClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    cycleVoiceNoteRate();
  };

  const handleJumpBack = (e: React.MouseEvent) => {
    e.stopPropagation();
    const nextFrac = Math.max(0, progress - 0.25);
    seekVoiceNote(id, nextFrac, spokenText, durationSec);
  };

  // ================= TELEGRAM NATIVE VOICE NOTE (Matching image_92552f72.png) =================
  if (variant === 'telegram') {
    const bgClass =
      bubbleBgClass ||
      (isMe
        ? isDarkSurface
          ? 'bg-[#2b82eb] text-white rounded-br-[4px]'
          : 'bg-[#e2ffc7] text-black rounded-br-[4px]'
        : isDarkSurface
          ? 'bg-[#282534] text-white rounded-bl-[4px]'
          : 'bg-white text-black rounded-bl-[4px]');

    const playCircleClass = isMe
      ? isDarkSurface
        ? 'bg-white text-[#2b82eb]'
        : 'bg-[#4fae4e] text-white'
      : isDarkSurface
        ? 'bg-[#3390ec] text-white'
        : 'bg-[#3390ec] text-white';

    const unplayedBar = isMe
      ? isDarkSurface
        ? 'bg-white/45'
        : 'bg-[#94c486]'
      : isDarkSurface
        ? 'bg-white/30'
        : 'bg-[#b9d6f4]';

    const playedBar = isMe
      ? isDarkSurface
        ? 'bg-white'
        : 'bg-[#3d9c3f]'
      : 'bg-[#3390ec]';

    const metaColor = isMe
      ? isDarkSurface
        ? 'text-white/80'
        : 'text-[#4fae4e]'
      : isDarkSurface
        ? 'text-white/65'
        : 'text-[#8e8e93]';

    const dotAccent = isMe
      ? isDarkSurface
        ? 'bg-white'
        : 'bg-[#4fae4e]'
      : 'bg-[#3390ec]';

    return (
      <div className="flex flex-col gap-1 max-w-full">
        <div
          onClick={handleToggle}
          className={`relative flex items-center gap-2.5 pl-2.5 pr-3 py-2 rounded-[18px] shadow-2xs cursor-pointer select-none min-w-[230px] max-w-[280px] transition ${bgClass}`}
        >
          {/* Solid Circular Play / Pause Button */}
          <button
            type="button"
            onClick={handleToggle}
            className={`w-10 h-10 rounded-full shrink-0 flex items-center justify-center shadow-2xs hover:brightness-95 active:scale-95 transition cursor-pointer ${playCircleClass}`}
            title={isPlaying ? 'Pause voice note' : 'Play voice note'}
          >
            {isPlaying ? (
              <Pause className="w-4.5 h-4.5 fill-current" />
            ) : (
              <Play className="w-4.5 h-4.5 fill-current ml-0.5" />
            )}
          </button>

          {/* Waveform & Footer */}
          <div className="flex-1 min-w-0 flex flex-col justify-center">
            <div
              ref={waveformRef}
              onClick={handleWaveformClick}
              className="flex items-end gap-[2.5px] h-5 cursor-pointer pt-0.5"
              title="Click to seek"
            >
              {pattern.map((amp, idx) => {
                const isPlayed = isActiveState && idx < activeBarCount;
                const heightPx = Math.max(3, Math.round(amp * 18));
                return (
                  <div
                    key={idx}
                    style={{ height: `${heightPx}px` }}
                    className={`w-[2.5px] rounded-full transition-colors ${
                      isPlayed ? playedBar : unplayedBar
                    }`}
                  />
                );
              })}
            </div>

            <div className={`flex items-center justify-between text-[11px] leading-none mt-1.5 tabular-nums ${metaColor}`}>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span>{duration || '0:05'}</span>
                <span className={`w-1.5 h-1.5 rounded-full ${dotAccent}`} />
                {isActiveState && (
                  <button
                    type="button"
                    onClick={handleRateClick}
                    className="px-1.5 py-0.5 rounded-full bg-black/15 dark:bg-white/20 text-[10px] font-bold cursor-pointer"
                  >
                    {voiceState.rate}x
                  </button>
                )}
              </span>
              <span className="inline-flex items-center gap-0.5">
                <span>{time}</span>
                {statusNode}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ================= TIKTOK NATIVE VOICE NOTE (Matching image_d1c47310.png) =================
  if (variant === 'tiktok') {
    const bubbleClass =
      bubbleBgClass ||
      (isMe
        ? 'bg-[#2362ff] text-white'
        : isDarkSurface
          ? 'bg-[#2a2a2e] text-white'
          : 'bg-[#f1f1f2] text-black');

    const playBtnClass = isMe
      ? 'bg-white text-[#2362ff]'
      : isDarkSurface
        ? 'bg-white text-black'
        : 'bg-black text-white';

    const playedColor = isMe ? 'bg-white' : isDarkSurface ? 'bg-white' : 'bg-black';
    const unplayedColor = isMe
      ? 'bg-white/85'
      : isDarkSurface
        ? 'bg-white/75'
        : 'bg-black/85';

    return (
      <div className="flex flex-col gap-1 max-w-full">
        <div className={`flex items-center gap-2 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
          <div
            onClick={handleToggle}
            className={`flex items-center gap-2.5 px-3 py-2 rounded-[20px] cursor-pointer select-none min-w-[205px] max-w-[255px] transition ${bubbleClass}`}
          >
            <button
              type="button"
              onClick={handleToggle}
              className={`w-7 h-7 rounded-full shrink-0 flex items-center justify-center hover:scale-105 active:scale-95 transition cursor-pointer ${playBtnClass}`}
              title={isPlaying ? 'Pause voice note' : 'Play voice note'}
            >
              {isPlaying ? (
                <Pause className="w-3.5 h-3.5 fill-current" />
              ) : (
                <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
              )}
            </button>

            <div
              ref={waveformRef}
              onClick={handleWaveformClick}
              className="flex-1 flex items-center gap-[2px] h-6 cursor-pointer min-w-0"
              title="Click to seek"
            >
              {pattern.map((amp, idx) => {
                const isPlayed = isActiveState && idx < activeBarCount;
                const heightPx = Math.max(4, Math.round(amp * 20));
                return (
                  <div
                    key={idx}
                    style={{ height: `${heightPx}px` }}
                    className={`w-[2px] rounded-full transition-colors ${
                      isPlayed
                        ? playedColor
                        : isActiveState
                          ? isMe
                            ? 'bg-white/40'
                            : 'bg-black/30'
                          : unplayedColor
                    }`}
                  />
                );
              })}
            </div>

            <span className="text-[12.5px] font-medium tabular-nums shrink-0 pl-0.5">
              {duration || '0:19'}
            </span>
          </div>

          {!isMe && spokenText && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowTranscript((prev) => !prev);
              }}
              className={`w-8 h-8 rounded-full shrink-0 flex items-center justify-center border transition cursor-pointer ${
                showTranscript
                  ? 'bg-neutral-900 text-white border-neutral-900 dark:bg-white dark:text-black'
                  : isDarkSurface
                    ? 'bg-[#2a2a2e] text-neutral-300 border-white/10 hover:bg-neutral-700'
                    : 'bg-[#f1f1f2] text-neutral-600 border-transparent hover:bg-neutral-200'
              }`}
              title="Show audio transcript"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                <line x1="8" y1="9" x2="16" y2="9" />
                <line x1="8" y1="13" x2="13" y2="13" />
              </svg>
            </button>
          )}
        </div>

        {showTranscript && spokenText && (
          <div
            className={`text-xs px-3 py-1.5 rounded-xl max-w-[240px] ${
              isDarkSurface ? 'bg-[#232327] text-neutral-200' : 'bg-[#f1f1f2] text-neutral-700'
            }`}
          >
            {spokenText}
          </div>
        )}
      </div>
    );
  }

  // ================= iMESSAGE VOICE NOTE =================
  if (variant === 'imessage') {
    const bubbleClass =
      bubbleBgClass ||
      (isMe
        ? 'bg-[#1992fe] text-white rounded-br-[4px]'
        : isDarkSurface
          ? 'bg-[#262629] text-white rounded-bl-[4px]'
          : 'bg-[#e9e9eb] text-black rounded-bl-[4px]');

    return (
      <div
        onClick={handleToggle}
        className={`flex items-center gap-2.5 px-3 py-2 rounded-[20px] cursor-pointer select-none min-w-[215px] max-w-[270px] transition ${bubbleClass}`}
      >
        <button
          type="button"
          onClick={handleToggle}
          className={`w-7 h-7 rounded-full shrink-0 flex items-center justify-center transition cursor-pointer ${
            isMe ? 'bg-white text-[#1992fe]' : 'bg-[#1992fe] text-white'
          }`}
          title={isPlaying ? 'Pause' : 'Play'}
        >
          {isPlaying ? (
            <Pause className="w-3.5 h-3.5 fill-current" />
          ) : (
            <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
          )}
        </button>

        <div
          ref={waveformRef}
          onClick={handleWaveformClick}
          className="flex-1 flex items-center gap-[2px] h-6 cursor-pointer"
        >
          {WAVEFORM_PATTERN.slice(0, 24).map((amp, idx) => {
            const isPlayed = isActiveState && idx < activeBarCount;
            const heightPx = Math.max(4, Math.round(amp * 20));
            return (
              <div
                key={idx}
                style={{ height: `${heightPx}px` }}
                className={`w-[2px] rounded-full transition-colors ${
                  isMe
                    ? isPlayed || !isActiveState
                      ? 'bg-white'
                      : 'bg-white/40'
                    : isPlayed
                      ? 'bg-[#1992fe]'
                      : isDarkSurface
                        ? 'bg-white/50'
                        : 'bg-neutral-500/70'
                }`}
              />
            );
          })}
        </div>

        <span className="text-[12px] font-semibold tabular-nums shrink-0">
          {duration || '0:08'}
        </span>
      </div>
    );
  }

  // ================= WHATSAPP / MESSENGER VOICE NOTE =================
  const isColoredMessengerOutgoing = variant === 'messenger' && isMe;
  const useLightText = isDarkSurface || isColoredMessengerOutgoing;

  const defaultBg =
    variant === 'whatsapp'
      ? isMe
        ? isDarkSurface
          ? 'bg-[#005c4b]'
          : 'bg-[#d9fdd3]'
        : isDarkSurface
          ? 'bg-[#202c33]'
          : 'bg-white'
      : isMe
        ? 'bg-[#0084fe]'
        : isDarkSurface
          ? 'bg-neutral-800'
          : 'bg-[#efefef]';

  const playedBarColor = useLightText ? 'bg-white' : 'bg-[#111827]';
  const unplayedBarColor = isColoredMessengerOutgoing
    ? 'bg-white/45'
    : isDarkSurface
      ? 'bg-white/30'
      : 'bg-[#9ca3af]';
  const metaTextColor = isColoredMessengerOutgoing
    ? 'text-white/80'
    : isDarkSurface
      ? 'text-[#aebac1]'
      : 'text-[#667781]';
  const playIconColor = isColoredMessengerOutgoing
    ? 'text-white'
    : isDarkSurface
      ? 'text-[#aebac1]'
      : 'text-[#54656f]';

  return (
    <div
      className={`flex items-center gap-2 max-w-full ${
        isMe ? 'flex-row-reverse' : 'flex-row'
      }`}
    >
      {/* Main Voice Note Bubble */}
      <div
        onClick={handleToggle}
        className={`relative flex items-center gap-2.5 px-3 py-2 rounded-2xl shadow-2xs cursor-pointer select-none min-w-[238px] max-w-[295px] transition-all ${
          bubbleBgClass || defaultBg
        }`}
      >
        {/* Play / Pause Button */}
        <button
          type="button"
          onClick={handleToggle}
          className={`w-8 h-8 flex items-center justify-center shrink-0 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition cursor-pointer ${playIconColor}`}
          title={isPlaying ? 'Pause voice note' : 'Play voice note'}
        >
          {isPlaying ? (
            <Pause className="w-5 h-5 fill-current" />
          ) : (
            <Play className="w-5 h-5 fill-current ml-0.5" />
          )}
        </button>

        {/* Waveform + Duration & Timestamp Footer */}
        <div className="flex-1 min-w-0 flex flex-col justify-center">
          <div
            ref={waveformRef}
            onClick={handleWaveformClick}
            className="relative flex items-center gap-[2px] h-7 cursor-pointer"
            title="Click to seek"
          >
            {pattern.map((amp, idx) => {
              const isPlayedBar = isActiveState && idx < activeBarCount;
              const heightPx = Math.max(5, Math.round(amp * 22));
              return (
                <div
                  key={idx}
                  style={{ height: `${heightPx}px` }}
                  className={`w-[2.5px] rounded-full transition-colors ${
                    isPlayedBar ? playedBarColor : unplayedBarColor
                  }`}
                />
              );
            })}

            {/* Scrubber Dot: Bright Green (#25d366) when unplayed, Bright Blue (#3498db) when playing/paused */}
            <div
              style={{ left: `calc(${dotPercent}% - 4px)` }}
              className={`absolute top-1/2 -translate-y-1/2 w-[10px] h-[10px] rounded-full shadow-xs pointer-events-none transition-[left] duration-75 ${
                isActiveState ? 'bg-[#3498db]' : 'bg-[#25d366]'
              }`}
            />
          </div>

          <div className={`flex items-center justify-between text-[10.5px] leading-none mt-0.5 ${metaTextColor}`}>
            <span>{duration || '0:15'}</span>
            <span className="inline-flex items-center gap-1">
              <span>{time}</span>
              {statusNode}
            </span>
          </div>
        </div>

        {/* Right Side Inside Bubble: Speed Pill (1x / 1.5x / 2x) while playing/paused, OR Sender Avatar + Green Mic Badge when unplayed */}
        {isActiveState ? (
          <button
            type="button"
            onClick={handleRateClick}
            className={`shrink-0 px-2.5 py-1 rounded-full text-[12px] font-bold tracking-tight transition cursor-pointer ${
              isDarkSurface
                ? 'bg-neutral-600/90 hover:bg-neutral-500 text-white'
                : 'bg-[#7d8489] hover:bg-[#6a7075] text-white'
            }`}
            title="Change playback speed"
          >
            {voiceState.rate}x
          </button>
        ) : (
          <div className="relative shrink-0 w-10 h-10 flex items-center justify-center">
            {senderAvatar ? (
              <img
                src={senderAvatar}
                alt={senderName || 'Speaker'}
                className="w-10 h-10 rounded-full object-cover bg-neutral-300"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-[#8b6b3b] flex items-center justify-center text-[#f7e7c6]">
                <UserIcon className="w-5 h-5 fill-current" />
              </div>
            )}
            <span
              className="absolute -bottom-0.5 -left-1 w-4 h-4 rounded-full flex items-center justify-center"
              title="Voice note"
            >
              <Mic className="w-3.5 h-3.5 text-[#25d366] fill-[#25d366] drop-shadow-xs" />
            </span>
          </div>
        )}
      </div>

      {/* External Circular Gray Badge Beside Bubble when Voice Rec is Playing or Paused (Mic + Arrow Facing Back) */}
      {isActiveState && (
        <button
          type="button"
          onClick={handleJumpBack}
          title={isPlaying ? 'Voice recording playing (tap to rewind)' : 'Voice recording paused (tap to rewind)'}
          className={`w-8 h-8 rounded-full shrink-0 flex items-center justify-center shadow-2xs transition cursor-pointer ${
            isDarkSurface
              ? 'bg-neutral-700/90 hover:bg-neutral-600 text-white'
              : 'bg-[#c5c7c9]/90 hover:bg-[#b5b7b9] text-white'
          }`}
        >
          <svg
            viewBox="0 0 24 24"
            className="w-4.5 h-4.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="10.5" y="4" width="4" height="8.5" rx="2" fill="currentColor" stroke="none" />
            <path d="M8.5 10.5a4 4 0 0 0 8 0" />
            <path d="M12.5 14.5v3" />
            <path d="M10.5 17.5h4" />
            <path d="M7.5 13.5a4.5 4.5 0 0 1 0-5.5" />
            <polyline points="5 12 7.5 14 9 11.5" />
          </svg>
        </button>
      )}
    </div>
  );
};
