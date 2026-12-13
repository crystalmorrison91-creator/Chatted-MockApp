import React, { useState } from 'react';
import { Conversation } from '../types';
import { Avatar } from './Avatar';
import { X, Search, Sparkles, Send, ArrowRight } from 'lucide-react';

interface MetaAIModalProps {
  conversations: Conversation[];
  onClose: () => void;
  onSelectChat: (chatId: string) => void;
}

export const MetaAIModal: React.FC<MetaAIModalProps> = ({
  conversations,
  onClose,
  onSelectChat
}) => {
  const [query, setQuery] = useState('');
  const [aiAnswers, setAiAnswers] = useState<
    { prompt: string; answer: string; time: string }[]
  >([
    {
      prompt: "What can you do?",
      answer: "I can help you search your messages, suggest quick replies, brainstorm ideas, translate between languages, or answer general questions right inside Messenger!",
      time: "Just now"
    }
  ]);
  const [isAskingAi, setIsAskingAi] = useState(false);

  // Filter conversations matching query
  const filteredChats = query.trim()
    ? conversations.filter(
        (c) =>
          c.title.toLowerCase().includes(query.toLowerCase()) ||
          c.lastMessage.toLowerCase().includes(query.toLowerCase()) ||
          c.participant.name.toLowerCase().includes(query.toLowerCase())
      )
    : [];

  const handleAskMetaAi = (promptText?: string) => {
    const textToAsk = promptText || query;
    if (!textToAsk.trim()) return;

    setIsAskingAi(true);
    setQuery('');

    // Realistic smart response generator
    setTimeout(() => {
      let response = `Here is what I found for "${textToAsk}": Messenger allows you to stay connected with friends, share stories, make HD audio and video calls, and keep track of your favourite groups anytime.`;

      const lower = textToAsk.toLowerCase();
      if (lower.includes('bali') || lower.includes('travel') || lower.includes('holiday')) {
        response = `🌴 3-Day Bali Getaway Itinerary:\n• Day 1: Seminyak beach club sunset & seafood dinner in Jimbaran\n• Day 2: Ubud monkey forest, Tegalalang rice terraces & art market\n• Day 3: Uluwatu cliff temple & Kecak fire dance at dusk!`;
      } else if (lower.includes('birthday') || lower.includes('wish')) {
        response = `🎉 Happy Birthday! Wishing you a fantastic day filled with laughter, love, and sweet surprises. May this year bring you closer to all your dreams!`;
      } else if (lower.includes('paska') || lower.includes('dimanarumahmu')) {
        response = `📍 In your chat with Paska, Paska asked "dimanarumahmu" (where is your house) and you replied "Jln nanggar suasa ujung".`;
      } else if (lower.includes('translate') || lower.includes('indonesian')) {
        response = `🇮🇩 Indonesian Translation:\n"How are you doing today?" → "Bagaimana kabarmu hari ini?"\n"Let's hang out later!" → "Yuk kita nongkrong nanti!"`;
      }

      setAiAnswers((prev) => [
        {
          prompt: textToAsk,
          answer: response,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        },
        ...prev
      ]);
      setIsAskingAi(false);
    }, 700);
  };

  const suggestions = [
    "Plan a trip to Bali 🌴",
    "Where is Paska's house? 🏠",
    "Translate to Indonesian 🇮🇩",
    "Write a birthday wish 🎂"
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs select-none">
      <div className="relative w-full max-w-md h-[90dvh] max-h-[680px] bg-white dark:bg-neutral-900 rounded-3xl overflow-hidden shadow-2xl flex flex-col border border-neutral-200 dark:border-neutral-800 animate-in fade-in zoom-in-95 duration-150">
        {/* Top Header */}
        <div className="p-4 border-b border-neutral-100 dark:border-neutral-800 flex items-center gap-3">
          <div className="w-8 h-8 rounded-full border-2 border-indigo-500 border-t-pink-500 border-r-blue-500 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 text-[#0084fe]" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-base text-neutral-900 dark:text-white leading-tight">
              Meta AI & Search
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Search chats or ask Meta AI anything
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200 dark:hover:bg-neutral-700 flex items-center justify-center transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search input bar */}
        <div className="p-3 bg-neutral-50 dark:bg-neutral-800/40 border-b border-neutral-100 dark:border-neutral-800">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAskMetaAi();
            }}
            className="flex items-center gap-2 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-2xl px-3 py-2 shadow-xs"
          >
            <Search className="w-4 h-4 text-neutral-400 shrink-0" />
            <input
              type="text"
              placeholder="Ask Meta AI or search chats..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="flex-1 bg-transparent text-sm outline-none text-neutral-900 dark:text-white placeholder-neutral-400"
              autoFocus
            />
            {query.trim() && (
              <button
                type="submit"
                className="w-7 h-7 rounded-full bg-[#0084fe] text-white flex items-center justify-center hover:bg-blue-600 transition shrink-0"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </form>

          {/* Quick prompts */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar mt-2 pt-1">
            {suggestions.map((s, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleAskMetaAi(s)}
                className="whitespace-nowrap shrink-0 text-xs px-2.5 py-1 bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 rounded-full hover:bg-neutral-200 dark:hover:bg-neutral-700 transition"
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Results Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar">
          {/* Matching Chats section if query entered */}
          {filteredChats.length > 0 && (
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-neutral-500 mb-2 block">
                Matching Chats ({filteredChats.length})
              </span>
              <div className="space-y-1">
                {filteredChats.map((chat) => (
                  <div
                    key={chat.id}
                    onClick={() => {
                      onSelectChat(chat.id);
                      onClose();
                    }}
                    className="flex items-center gap-3 p-2 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer transition"
                  >
                    <Avatar
                      src={chat.participant.avatar}
                      name={chat.title}
                      size="sm"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-sm text-neutral-900 dark:text-white truncate">
                        {chat.title}
                      </div>
                      <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                        {chat.lastMessage}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* AI Answers History */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-neutral-500 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#0084fe]" />
                Meta AI Responses
              </span>
              {isAskingAi && (
                <span className="text-xs text-[#0084fe] font-medium animate-pulse">
                  Thinking...
                </span>
              )}
            </div>

            <div className="space-y-3">
              {aiAnswers.map((item, idx) => (
                <div
                  key={idx}
                  className="bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-100 dark:border-neutral-800 rounded-2xl p-3.5 space-y-2 text-sm shadow-xs"
                >
                  <div className="font-semibold text-neutral-900 dark:text-white flex items-center justify-between">
                    <span>Q: {item.prompt}</span>
                    <span className="text-[10px] text-neutral-400 font-normal">
                      {item.time}
                    </span>
                  </div>
                  <div className="text-neutral-700 dark:text-neutral-300 leading-relaxed whitespace-pre-line text-[13px]">
                    {item.answer}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
