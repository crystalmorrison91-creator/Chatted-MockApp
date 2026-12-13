import React, { useState, useEffect } from 'react';
import { Story } from '../types';
import { Avatar } from './Avatar';
import { X, Heart, Send, Eye, Trash2 } from 'lucide-react';

interface StoryViewerProps {
  stories: Story[];
  initialIndex?: number;
  onClose: () => void;
  onReply?: (storyUser: string, message: string) => void;
  onStoryView?: (storyId: string) => void;
  onDeleteStory?: (storyId: string) => void;
}

export const StoryViewer: React.FC<StoryViewerProps> = ({
  stories,
  initialIndex = 0,
  onClose,
  onReply,
  onStoryView,
  onDeleteStory
}) => {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [reacted, setReacted] = useState(false);

  const currentStory = stories[currentIndex];

  useEffect(() => {
    if (stories.length === 0) {
      onClose();
    } else if (currentIndex >= stories.length) {
      setCurrentIndex(stories.length - 1);
      setProgress(0);
    }
  }, [stories.length, currentIndex, onClose]);

  useEffect(() => {
    if (currentStory?.id) {
      onStoryView?.(currentStory.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStory?.id]);

  useEffect(() => {
    if (isPaused) return;

    const interval = 50; // update every 50ms
    const totalTime = 4500; // 4.5s per story
    const step = (interval / totalTime) * 100;

    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          if (currentIndex < stories.length - 1) {
            setCurrentIndex((curr) => curr + 1);
            return 0;
          } else {
            onClose();
            return 100;
          }
        }
        return prev + step;
      });
    }, interval);

    return () => clearInterval(timer);
  }, [currentIndex, isPaused, stories.length, onClose]);

  const handleNext = () => {
    if (currentIndex < stories.length - 1) {
      setCurrentIndex((curr) => curr + 1);
      setProgress(0);
    } else {
      onClose();
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex((curr) => curr - 1);
      setProgress(0);
    }
  };

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    onReply?.(currentStory.user.name, replyText.trim());
    setReplyText('');
    setReacted(true);
    setTimeout(() => setReacted(false), 1500);
  };

  const handleEmojiReact = (emoji: string) => {
    onReply?.(currentStory.user.name, emoji);
    setReacted(true);
    setTimeout(() => setReacted(false), 1500);
  };

  if (!currentStory) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 select-none">
      <div
        className="relative w-full max-w-md h-[100dvh] flex flex-col justify-between overflow-hidden bg-neutral-900"
        onMouseDown={() => setIsPaused(true)}
        onMouseUp={() => setIsPaused(false)}
        onTouchStart={() => setIsPaused(true)}
        onTouchEnd={() => setIsPaused(false)}
      >
        {/* Story Media Background */}
        <div className="absolute inset-0">
          <img
            src={currentStory.mediaUrl}
            alt={currentStory.user.name}
            className="w-full h-full object-cover brightness-90"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/80" />
        </div>

        {/* Tap navigation zones */}
        <div
          onClick={handlePrev}
          className="absolute inset-y-16 left-0 w-1/3 z-10 cursor-pointer"
        />
        <div
          onClick={handleNext}
          className="absolute inset-y-16 right-0 w-1/3 z-10 cursor-pointer"
        />

        {/* Top Progress & Header */}
        <div className="relative z-20 pt-4 px-4">
          {/* Segmented Progress Bars */}
          <div className="flex gap-1.5 mb-3">
            {stories.map((s, idx) => (
              <div
                key={s.id}
                className="flex-1 h-1 bg-white/30 rounded-full overflow-hidden"
              >
                <div
                  className="h-full bg-white transition-all duration-75 ease-linear rounded-full"
                  style={{
                    width:
                      idx === currentIndex
                        ? `${progress}%`
                        : idx < currentIndex
                        ? '100%'
                        : '0%'
                  }}
                />
              </div>
            ))}
          </div>

          {/* User info bar */}
          <div className="flex items-center justify-between text-white">
            <div className="flex items-center gap-2.5">
              <Avatar
                src={currentStory.user.avatar}
                name={currentStory.user.name}
                size="sm"
                border
              />
              <div className="leading-tight">
                <span className="font-semibold text-sm">{currentStory.user.name}</span>
                <span className="text-xs text-white/70 ml-2">{currentStory.timeAgo}</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-xs text-white text-[11px] font-semibold flex items-center gap-1">
                <Eye className="w-3.5 h-3.5 text-white/85" />
                <span>{currentStory.viewsCount ?? (currentStory.isMine ? 1 : 18)}</span>
              </div>
              {onDeleteStory && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsPaused(true);
                    onDeleteStory(currentStory.id);
                  }}
                  className="px-2.5 py-1 rounded-full bg-red-600/85 hover:bg-red-600 flex items-center gap-1 text-white text-xs font-bold transition cursor-pointer shadow-sm"
                  title="Delete Story"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              )}
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-black/40 hover:bg-black/60 flex items-center justify-center text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Caption (if any) */}
        {currentStory.caption && (
          <div className="relative z-20 px-6 py-4 text-center">
            <p className="inline-block bg-black/60 backdrop-blur-md px-4 py-2 rounded-2xl text-white text-sm font-medium shadow-lg">
              {currentStory.caption}
            </p>
          </div>
        )}

        {/* Bottom Reply Bar */}
        <div className="relative z-20 p-4 pb-6">
          {/* Quick emoji reactions */}
          <div className="flex items-center justify-around mb-3 px-2">
            {['🔥', '❤️', '😂', '😮', '👏'].map((emoji) => (
              <button
                key={emoji}
                onClick={() => handleEmojiReact(emoji)}
                className="text-2xl hover:scale-125 active:scale-95 transition-transform"
              >
                {emoji}
              </button>
            ))}
          </div>

          <form onSubmit={handleSendReply} className="flex items-center gap-2">
            <div className="flex-1 flex items-center bg-white/20 backdrop-blur-md rounded-full px-4 py-2 border border-white/20">
              <input
                type="text"
                placeholder={`Reply to ${currentStory.user.name}...`}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                className="w-full bg-transparent outline-none text-sm text-white placeholder-white/60 font-normal"
              />
            </div>
            {replyText.trim() ? (
              <button
                type="submit"
                className="w-10 h-10 rounded-full bg-[#0084fe] text-white flex items-center justify-center hover:bg-blue-600 transition"
              >
                <Send className="w-4 h-4 ml-0.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleEmojiReact('❤️')}
                className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-md text-white flex items-center justify-center hover:bg-white/30 transition"
              >
                <Heart className={`w-5 h-5 ${reacted ? 'text-red-500 fill-current' : ''}`} />
              </button>
            )}
          </form>

          {reacted && (
            <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-black/70 text-white text-xs px-3 py-1 rounded-full animate-bounce">
              Reaction sent!
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
