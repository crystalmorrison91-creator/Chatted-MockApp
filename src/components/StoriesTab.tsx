import React from 'react';
import { Story, User } from '../types';
import { Avatar } from './Avatar';
import { Plus, Eye, Trash2, Sparkles } from 'lucide-react';

interface StoriesTabProps {
  stories: Story[];
  currentUser: User;
  onSelectStory: (index: number) => void;
  onCreateStory: () => void;
  onAutoGenerateStories?: () => void;
  onDeleteStory?: (storyId: string) => void;
}

export const StoriesTab: React.FC<StoriesTabProps> = ({
  stories,
  currentUser,
  onSelectStory,
  onCreateStory,
  onAutoGenerateStories,
  onDeleteStory
}) => {
  return (
    <div className="flex-1 flex flex-col h-full overflow-y-auto no-scrollbar p-4 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-2xl font-extrabold text-neutral-900 dark:text-white">
          Stories
        </h2>
        <div className="flex items-center gap-2">
          {onAutoGenerateStories && (
            <button
              type="button"
              onClick={onAutoGenerateStories}
              className="px-2.5 py-1 rounded-full bg-[#0084fe]/12 hover:bg-[#0084fe]/20 text-[#0084fe] text-xs font-bold flex items-center gap-1 transition cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Auto Friends</span>
            </button>
          )}
          <span className="text-xs font-semibold text-[#0084fe]">Archive</span>
        </div>
      </div>

      {/* Grid of stories */}
      <div className="grid grid-cols-2 gap-3 pb-16">
        {/* Create Story Card */}
        <div
          onClick={onCreateStory}
          className="h-56 rounded-2xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 overflow-hidden relative flex flex-col cursor-pointer group shadow-xs hover:shadow-md transition"
        >
          <div className="h-36 overflow-hidden">
            <img
              src={currentUser.avatar}
              alt={currentUser.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          </div>
          <div className="flex-1 bg-white dark:bg-neutral-800 flex flex-col items-center justify-center relative pt-3">
            <div className="absolute -top-4 w-8 h-8 rounded-full bg-[#0084fe] text-white flex items-center justify-center border-2 border-white dark:border-neutral-800 shadow-sm">
              <Plus className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-neutral-900 dark:text-white">
              Create Story
            </span>
            <span className="text-[10px] text-neutral-500 dark:text-neutral-400">
              Share a photo or text
            </span>
          </div>
        </div>

        {/* Friend Story Cards */}
        {stories.map((story, idx) => (
          <div
            key={story.id}
            onClick={() => onSelectStory(idx)}
            className="h-56 rounded-2xl overflow-hidden relative cursor-pointer group shadow-xs hover:shadow-md transition"
          >
            <img
              src={story.mediaUrl}
              alt={story.user.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

            {/* Avatar badge on top left */}
            <div className="absolute top-2.5 left-2.5">
              <Avatar
                src={story.user.avatar}
                name={story.user.name}
                size="sm"
                storyBorder
              />
            </div>

            {/* Views & Delete badges on top right */}
            <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
              <div className="px-2 py-0.5 rounded-full bg-black/55 backdrop-blur-xs text-white text-[10px] font-semibold flex items-center gap-1">
                <Eye className="w-3 h-3" />
                <span>{story.viewsCount ?? (story.isMine ? 1 : 18)}</span>
              </div>
              {onDeleteStory && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteStory(story.id);
                  }}
                  className="w-6 h-6 rounded-full bg-red-600/85 hover:bg-red-600 text-white flex items-center justify-center shadow-xs transition cursor-pointer"
                  title="Delete story"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* User info at bottom */}
            <div className="absolute bottom-2.5 left-2.5 right-2.5 text-white">
              <span className="text-xs font-bold block truncate">
                {story.isMine ? 'Your Story' : story.user.name}
              </span>
              <span className="text-[10px] text-white/70 block">
                {story.timeAgo}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
