import { TelegramChat } from '../types';

export const INITIAL_TELEGRAM_CHATS: TelegramChat[] = [
  {
    id: 'archived',
    name: 'Archived Chats',
    avatarType: 'archive',
    avatarBg: '#2aabee',
    lastMessage: 'Real Method World OTP group, Fzers Community ♻️, LucidTheGOAT 🐐, RNAQOD...',
    date: '',
    unreadCount: 580,
    badgeStyle: 'gray',
    messages: [
      {
        id: 'arch-1',
        sender: 'other',
        text: 'OTP group session and community messages archived.',
        time: 'Yesterday'
      }
    ]
  },
  {
    id: 'telegram',
    name: 'Telegram',
    avatarType: 'telegram',
    avatarBg: '#229ed9',
    isVerified: true,
    isMuted: true,
    lastMessage: 'New login. Dear Profit Management, we detected a login into your account from a new device on 1...',
    date: '06/14',
    unreadCount: 2,
    badgeStyle: 'gray',
    messages: [
      {
        id: 'tg-sys-1',
        sender: 'other',
        text: 'New login. Dear Profit Management, we detected a login into your account from a new device on 10/11/2026 at 04:15 UTC.',
        time: '06/14'
      },
      {
        id: 'tg-sys-2',
        sender: 'other',
        text: 'Device: Apple iPhone 15 Pro Max\nLocation: London, UK\nIP: 194.26.29.112',
        time: '06/14'
      }
    ]
  },
  {
    id: 'saved',
    name: 'Saved Messages',
    avatarType: 'saved',
    avatarBg: '#2aabee',
    lastMessage: 'https://t.me/+DACn-AGtSTs2YTdh',
    date: '05/20',
    messages: [
      {
        id: 'saved-1',
        sender: 'me',
        text: 'https://t.me/+DACn-AGtSTs2YTdh',
        time: '05/20',
        status: 'read'
      }
    ]
  },
  {
    id: 'zara',
    name: 'Zara',
    avatarType: 'user',
    avatarBg: '#59c2c8',
    avatarEmoji: '🙈',
    subtitle: 'last seen 01/06/26',
    lastMessage: '🎤 Voice note (0:05)',
    date: '1:52 PM',
    unreadCount: 24,
    messages: [
      {
        id: 'zara-div-1',
        sender: 'system',
        text: '',
        dateDivider: 'December 9, 2025',
        time: ''
      },
      {
        id: 'zara-msg-1',
        sender: 'other',
        text: 'Join fast sir public session start now please join me',
        time: '1:39 PM'
      },
      {
        id: 'zara-msg-2',
        sender: 'other',
        text: 'Please reply me',
        time: '1:39 PM'
      },
      {
        id: 'zara-div-2',
        sender: 'system',
        text: '',
        dateDivider: 'November 5',
        time: ''
      },
      {
        id: 'zara-msg-3',
        sender: 'me',
        text: 'Hi',
        time: '10:17 AM',
        status: 'sent'
      },
      {
        id: 'zara-div-3',
        sender: 'system',
        text: '',
        dateDivider: 'Today',
        time: ''
      },
      {
        id: 'zara-msg-4',
        sender: 'me',
        text: 'Voice note',
        attachment: { type: 'audio', url: 'voice-note', duration: '0:05' },
        time: '1:52 PM',
        status: 'sent'
      }
    ]
  }
];
