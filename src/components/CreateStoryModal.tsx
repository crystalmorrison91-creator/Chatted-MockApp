import React, { useState, useRef } from 'react';
import { User, Story } from '../types';
import { Avatar } from './Avatar';
import { X, Upload, Camera, Sparkles } from 'lucide-react';
import { compressImageFileToDataUrl } from '../utils/randomUsers';
import { showToast } from '../utils/toast';

interface CreateStoryModalProps {
  currentUser: User;
  onClose: () => void;
  onCreateStory: (story: Story) => void;
}

const STORY_PRESETS = [
  'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1511632765486-a01980e01a18?w=600&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=600&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600&auto=format&fit=crop&q=80'
];

export const CreateStoryModal: React.FC<CreateStoryModalProps> = ({
  currentUser,
  onClose,
  onCreateStory
}) => {
  const [mediaUrl, setMediaUrl] = useState(STORY_PRESETS[0]);
  const [caption, setCaption] = useState('');
  const [isLoadingFile, setIsLoadingFile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsLoadingFile(true);
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 720, 0.8);
      setMediaUrl(dataUrl);
      showToast('Story photo loaded from device', '📸');
    } catch {
      showToast('Could not load image file', '⚠️');
    } finally {
      setIsLoadingFile(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mediaUrl.trim()) {
      showToast('Select or upload a story image first', '⚠️');
      return;
    }

    const newStory: Story = {
      id: `story-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      user: { ...currentUser, id: 'me' },
      mediaUrl: mediaUrl.trim(),
      caption: caption.trim() || undefined,
      timeAgo: 'Just now',
      isViewed: false,
      viewsCount: 1,
      viewedByMe: true,
      isMine: true,
      createdAt: Date.now()
    };

    onCreateStory(newStory);
    showToast('Your story has been posted!', '✨');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs select-none">
      <div className="w-full max-w-sm bg-white dark:bg-neutral-900 rounded-3xl shadow-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden flex flex-col max-h-[90dvh]">
        <div className="px-5 py-3.5 border-b border-neutral-100 dark:border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Avatar src={currentUser.avatar} name={currentUser.name} size="sm" />
            <h3 className="font-bold text-base text-neutral-900 dark:text-white">
              Create Your Story
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-500 hover:text-neutral-900 dark:hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3.5 overflow-y-auto no-scrollbar">
          {/* Preview Frame */}
          <div className="relative h-56 rounded-2xl overflow-hidden bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
            <img
              src={mediaUrl}
              alt="Story Preview"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/70" />
            <div className="absolute top-3 left-3 flex items-center gap-2 text-white">
              <Avatar src={currentUser.avatar} name={currentUser.name} size="sm" />
              <span className="text-xs font-bold drop-shadow">{currentUser.name}</span>
            </div>
            {caption.trim() && (
              <div className="absolute bottom-3 inset-x-3 text-center">
                <span className="inline-block px-3 py-1 rounded-xl bg-black/60 backdrop-blur-xs text-white text-xs font-medium">
                  {caption}
                </span>
              </div>
            )}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-black/60 hover:bg-black/80 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>{isLoadingFile ? 'Loading...' : 'Upload'}</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          {/* Presets */}
          <div>
            <span className="text-[11px] font-bold text-neutral-500 dark:text-neutral-400 block mb-1.5">
              Upload from Device or Choose Backdrop
            </span>
            <div className="grid grid-cols-5 gap-1.5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="h-12 rounded-xl border-2 border-dashed border-[#0084fe]/60 flex flex-col items-center justify-center text-[#0084fe] hover:bg-blue-50 dark:hover:bg-blue-950/30 transition cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span className="text-[9px] font-bold">Device</span>
              </button>
              {STORY_PRESETS.map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setMediaUrl(preset)}
                  className={`h-12 rounded-xl overflow-hidden border-2 transition cursor-pointer ${
                    mediaUrl === preset ? 'border-[#0084fe]' : 'border-transparent'
                  }`}
                >
                  <img src={preset} alt="Preset" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
              Story Caption (Optional)
            </label>
            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Write something about your day..."
              maxLength={140}
              className="w-full px-3 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm text-neutral-900 dark:text-white border border-neutral-200 dark:border-neutral-700 outline-none focus:ring-2 focus:ring-[#0084fe]"
            />
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-[#0084fe] hover:bg-blue-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Share Story</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
