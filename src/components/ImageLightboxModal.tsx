import React from 'react';
import { X, Download } from 'lucide-react';

interface ImageLightboxModalProps {
  imageUrl: string | null;
  caption?: string;
  onClose: () => void;
}

const PLACEHOLDER_CAPTIONS = new Set([
  '📷 photo',
  '📷 sent a photo',
  'sent a photo',
  '📷',
  '[photo]',
  '[image]',
  'photo'
]);

export function isImagePlaceholderText(text?: string | null): boolean {
  if (!text) return true;
  const trimmed = text.trim();
  if (!trimmed) return true;
  return PLACEHOLDER_CAPTIONS.has(trimmed.toLowerCase());
}

export const ImageLightboxModal: React.FC<ImageLightboxModalProps> = ({
  imageUrl,
  caption,
  onClose
}) => {
  if (!imageUrl) return null;

  const cleanCaption = caption && !isImagePlaceholderText(caption) ? caption.trim() : '';

  return (
    <div
      className="fixed inset-0 z-[120] bg-black/95 flex flex-col items-center justify-center p-3 sm:p-6 select-none animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div className="w-full max-w-3xl flex items-center justify-between pb-3 text-white">
        <span className="text-xs font-semibold text-white/75">Photo Preview</span>
        <div className="flex items-center gap-2">
          <a
            href={imageUrl}
            download="photo.jpg"
            onClick={(e) => e.stopPropagation()}
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition"
            title="Download photo"
          >
            <Download className="w-4 h-4" />
          </a>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition cursor-pointer"
            title="Close photo preview"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div
        className="flex-1 min-h-0 w-full flex items-center justify-center overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={imageUrl}
          alt={cleanCaption || 'Full screen preview'}
          className="max-w-full max-h-[82dvh] object-contain rounded-xl shadow-2xl"
        />
      </div>

      {cleanCaption && (
        <div
          className="mt-3 max-w-xl px-4 py-2 rounded-2xl bg-black/70 text-white text-xs sm:text-sm text-center"
          onClick={(e) => e.stopPropagation()}
        >
          {cleanCaption}
        </div>
      )}
    </div>
  );
};
