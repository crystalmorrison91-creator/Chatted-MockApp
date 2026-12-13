import { TelegramChat, TikTokChat, WhatsAppChat } from '../types';
import { AVATARS } from './initialData';
import { DEFAULT_PROFILE_NAME, getRandomAvatarUrl } from '../utils/randomUsers';
import { TikTokProfileState } from './tiktokData';

export const INITIAL_ANDROID_WHATSAPP_CHATS: WhatsAppChat[] = [
  {
    id: 'wa-and-606',
    name: '+1 (606) 301-2174',
    avatarType: 'user',
    avatarColor: '#e9edef',
    hasDisappearingTimer: true,
    isFavorite: false,
    subtitle: 'last seen today at 4:05 AM',
    lastMessage: 'Okay',
    lastMessageStatus: 'sent',
    date: '4:05 AM',
    unreadCount: 0,
    defaultDeliveryStatus: 'sent',
    autoReply: {
      enabled: false,
      mode: 'friend',
      delayMs: 1400
    },
    messages: [
      {
        id: 'waa-1',
        sender: 'me',
        text: 'This are the details',
        time: '6:09 AM',
        status: 'read'
      },
      {
        id: 'waa-timer-1',
        sender: 'system',
        noticeType: 'timer',
        text: "The message timer was updated. New messages will disappear from this chat 7 days after they're sent, except when kept. Change timer",
        time: ''
      },
      {
        id: 'waa-div-1',
        sender: 'system',
        dateDivider: 'May 18, 2025',
        text: '',
        time: ''
      },
      {
        id: 'waa-2',
        sender: 'other',
        replyTo: {
          sender: 'You',
          text: '61574776766541|rabu09|PCJEMTXWC7XMCJ2SBHKPDTHRRCBOFQBD|qruhfd751@rojaai.coffee|26/03/2025 15:17'
        },
        text: 'FACEBOOK [USE PAID VPN] not pia\n\nUse mbasic.facebook.com to login on first attempt\n\nWatch how to login\n🔗:\nhttp://tinyurl.com/fbloginace\n\n🔑: Get Login code here 👉🏼:\nhttp://2fa.live',
        time: '8:16 AM'
      },
      {
        id: 'waa-div-2',
        sender: 'system',
        dateDivider: 'Today',
        text: '',
        time: ''
      },
      {
        id: 'waa-enc-1',
        sender: 'system',
        noticeType: 'encryption',
        text: 'Messages and calls are now end-to-end encrypted. Only people in this chat can read, listen to, or share them. Learn more.',
        time: ''
      },
      {
        id: 'waa-3',
        sender: 'me',
        text: 'Okay',
        time: '4:05 AM',
        status: 'sent'
      }
    ]
  },
  {
    id: 'wa-and-ig',
    name: 'Instagram',
    avatarType: 'instagram',
    isFavorite: true,
    subtitle: 'Official business account',
    lastMessage: "660878 is your Instagram code. Don't share...",
    date: '11/15/26',
    unreadCount: 0,
    defaultDeliveryStatus: 'read',
    messages: [
      {
        id: 'ig-div-1',
        sender: 'system',
        dateDivider: 'November 15, 2026',
        text: '',
        time: ''
      },
      {
        id: 'ig-enc-1',
        sender: 'system',
        noticeType: 'meta_business',
        text: 'This business works with other companies to manage this chat. Learn more.',
        time: ''
      },
      {
        id: 'ig-1',
        sender: 'other',
        text: "660878 is your Instagram code. Don't share it.",
        time: '3:14 PM'
      }
    ]
  },
  {
    id: 'wa-and-sd',
    name: '+91 96990 46681',
    avatarType: 'monogram',
    avatarColor: '#ffffff',
    subtitle: 'Business Account',
    lastMessage: 'Thanks for contacting Shree Sulaimata Su...',
    date: '11/11/26',
    unreadCount: 0,
    defaultDeliveryStatus: 'read',
    autoReply: {
      enabled: false,
      mode: 'cooperation',
      delayMs: 1600
    },
    messages: [
      {
        id: 'sd-0',
        sender: 'me',
        text: 'fee required to complete the process',
        time: '11:46 AM',
        status: 'read'
      },
      {
        id: 'sd-div-1',
        sender: 'system',
        dateDivider: 'October 11, 2026',
        text: '',
        time: ''
      },
      {
        id: 'sd-meta-1',
        sender: 'system',
        noticeType: 'meta_business',
        text: 'This business is now using a secure service from Meta to manage this chat. Tap to learn more.',
        time: ''
      },
      {
        id: 'sd-enc-1',
        sender: 'system',
        noticeType: 'encryption',
        text: 'Messages and calls are now end-to-end encrypted. Only people in this chat can read, listen to, or share them. Learn more.',
        time: ''
      },
      {
        id: 'sd-div-2',
        sender: 'system',
        dateDivider: 'November 11, 2026',
        text: '',
        time: ''
      },
      {
        id: 'sd-1',
        sender: 'other',
        text: 'Hiii',
        time: '12:25 PM'
      },
      {
        id: 'sd-2',
        sender: 'me',
        text: 'Hi',
        time: '2:23 PM',
        status: 'read'
      },
      {
        id: 'sd-3',
        sender: 'other',
        text: 'Thanks for contacting\nShree Sulaimata Sugandhalaya & Pooja Bhandar /\nAditi Super market\nWholesalers and Retailers in all\nDevotional needs and Flower decoraters\nYour one stop solution for all your\nDevotional needs and\nWholesaler in FMCG products and Beverages\n\nSamarth Properties\nFlats / Plots / Open land / Commercial spaces\nBuy / Sale',
        time: '8:31 PM'
      }
    ]
  },
  {
    id: 'wa-and-official',
    name: 'WhatsApp',
    avatarType: 'whatsapp',
    subtitle: 'Official WhatsApp Updates',
    lastMessage: 'New: Message more safely with added privacy tools',
    date: '11/3/26',
    unreadCount: 1,
    defaultDeliveryStatus: 'read',
    messages: [
      {
        id: 'wo-div-1',
        sender: 'system',
        dateDivider: 'November 3, 2026',
        text: '',
        time: ''
      },
      {
        id: 'wo-1',
        sender: 'other',
        text: 'New: Message more safely with added account controls and enhanced privacy protections.',
        time: '10:02 AM'
      }
    ]
  },
  {
    id: 'wa-and-ace',
    name: 'Ace(2)',
    avatarType: 'community',
    isGroup: true,
    groupActive: false,
    groupTopic: 'Announcements',
    groupMembers: [
      { id: 'ace-m1', name: 'Marcus', handle: '@marcus', avatar: AVATARS.rec1, isOnline: true },
      { id: 'ace-m2', name: 'Devon', handle: '@devon', avatar: AVATARS.rberto, isOnline: true },
      { id: 'ace-m3', name: 'Chloe', handle: '@chloe', avatar: AVATARS.monicha, isOnline: false }
    ],
    subtitle: 'Announcements',
    lastMessagePrefix: 'Announcements',
    lastMessage: 'The message timer was updated',
    date: '11/1/26',
    unreadCount: 0,
    defaultDeliveryStatus: 'read',
    messages: [
      {
        id: 'ace-div-1',
        sender: 'system',
        dateDivider: 'November 1, 2026',
        text: '',
        time: ''
      },
      {
        id: 'ace-timer',
        sender: 'system',
        noticeType: 'timer',
        text: 'The message timer was updated. New messages will disappear after 7 days.',
        time: ''
      }
    ]
  },
  {
    id: 'wa-and-ch-banjis',
    name: 'BLUE BANJIS LEVEL',
    avatarType: 'user',
    avatarUrl: AVATARS.rec3,
    isChannel: true,
    subscribersCount: 4820,
    channelDescription: 'Daily alerts, community updates & live commentary',
    lastMessage: 'If you dull na you sabi as I confirm...',
    date: 'Yesterday',
    unreadCount: 32,
    defaultDeliveryStatus: 'read',
    messages: [
      {
        id: 'ch1-div',
        sender: 'system',
        dateDivider: 'Yesterday',
        text: '',
        time: ''
      },
      {
        id: 'ch1-1',
        sender: 'other',
        senderName: 'BLUE BANJIS LEVEL',
        text: 'If you dull na you sabi as I confirm the update early today 🔥',
        viewsCount: 1420,
        time: '6:40 PM'
      }
    ]
  },
  {
    id: 'wa-and-ch-irs',
    name: 'IRS TAXRF',
    avatarType: 'user',
    avatarUrl: AVATARS.el,
    isChannel: true,
    subscribersCount: 9150,
    channelDescription: 'Direct channel updates & announcements',
    lastMessage: 'Omo if you don pay but I never rep...',
    date: 'Yesterday',
    unreadCount: 36,
    defaultDeliveryStatus: 'read',
    messages: [
      {
        id: 'ch2-div',
        sender: 'system',
        dateDivider: 'Yesterday',
        text: '',
        time: ''
      },
      {
        id: 'ch2-1',
        sender: 'other',
        senderName: 'IRS TAXRF',
        text: 'Omo if you don pay but I never reply yet, drop your ticket number so we clear it fast.',
        viewsCount: 2890,
        time: '8:15 PM'
      }
    ]
  }
];

export const INITIAL_ANDROID_TIKTOK_PROFILE: TikTokProfileState = {
  displayName: DEFAULT_PROFILE_NAME,
  handle: '@alexarrow',
  avatarUrl: getRandomAvatarUrl(),
  noteText: 'Spill the tea',
  followingCount: '2,557',
  followersCount: '1,968',
  likesCount: '5,708',
  bioLines: ['sharing e-commerce tips! get started DM'],
  posts: [
    { id: 'ap1', mediaUrl: AVATARS.rec1, isVideo: true, caption: 'How I automate order fulfillment daily', views: '35', pinned: true },
    { id: 'ap2', mediaUrl: AVATARS.monicha, isVideo: true, caption: 'AI Dropshipping 101 💯', views: '179', pinned: true },
    { id: 'ap3', mediaUrl: AVATARS.paska, isVideo: true, caption: 'Deleting this later... product research strategy', views: '68', pinned: false },
    { id: 'ap4', mediaUrl: AVATARS.priscilia, isVideo: true, caption: 'Product testing checklist from home', views: '190', pinned: false },
    { id: 'ap5', mediaUrl: AVATARS.grace, isVideo: true, caption: "You don't need a 9-5, build your store", views: '38', pinned: false },
    { id: 'ap6', mediaUrl: AVATARS.rec2, isVideo: true, caption: "2099 e-commerce playbook", views: '506', pinned: false }
  ]
};

export const INITIAL_ANDROID_TIKTOK_CHATS: TikTokChat[] = [
  {
    id: 'tt-and-misslyn',
    name: 'Miss.lyn',
    handle: '@miss.lyn',
    avatarUrl: AVATARS.el,
    storyRing: 'none',
    isFollowed: false,
    lastMessage: 'started following you',
    date: 'Today',
    unreadCount: 1,
    defaultDeliveryStatus: 'seen',
    autoReply: { enabled: false, mode: 'friend', delayMs: 1400 },
    messages: [
      {
        id: 'ttam-div-1',
        sender: 'system',
        dateDivider: 'Today',
        text: '',
        time: ''
      },
      {
        id: 'ttam-1',
        sender: 'other',
        text: 'Hey! Just started following your page, love the e-commerce tips 🙌',
        time: '11:12 AM'
      }
    ]
  },
  {
    id: 'tt-and-f6',
    name: `F6, ${DEFAULT_PROFILE_NAME.split(' ')[0]}`,
    handle: '@f6group',
    avatarUrl: AVATARS.rec3,
    storyRing: 'none',
    isGroup: true,
    groupActive: false,
    groupTopic: 'E-commerce & global builders',
    voiceNotesEnabled: true,
    groupMembers: [
      { id: 'f6-1', name: 'F6', handle: '@f6', avatar: AVATARS.rberto, isOnline: true },
      { id: 'f6-2', name: 'Maya', handle: '@maya', avatar: AVATARS.monicha, isOnline: true },
      { id: 'f6-3', name: 'Liam', handle: '@liam', avatar: AVATARS.rec2, isOnline: false }
    ],
    lastMessage: "F6: I'm from Nigeria any...",
    date: '3d',
    unreadCount: 2,
    defaultDeliveryStatus: 'seen',
    messages: [
      {
        id: 'f6-div-1',
        sender: 'system',
        dateDivider: '3d ago',
        text: '',
        time: ''
      },
      {
        id: 'f6-1m',
        sender: 'other',
        senderName: 'F6',
        senderAvatar: AVATARS.rberto,
        text: "I'm from Nigeria anyone online here building stores?",
        time: '3:45 PM'
      }
    ]
  },
  {
    id: 'tt-and-soul',
    name: 'Soulscalper1',
    handle: '@soulscalper1',
    avatarUrl: AVATARS.group,
    storyRing: 'none',
    isFollowed: true,
    lastMessage: '🥰😎🥺🙏',
    date: 'Oct 28',
    unreadCount: 6,
    defaultDeliveryStatus: 'seen',
    autoReply: { enabled: false, mode: 'friend', delayMs: 1400 },
    messages: [
      {
        id: 'soul-div-1',
        sender: 'system',
        dateDivider: 'Oct 28',
        text: '',
        time: ''
      },
      {
        id: 'soul-1',
        sender: 'other',
        text: '🥰😎🥺🙏',
        isBigEmoji: true,
        time: '9:18 PM'
      }
    ]
  },
  {
    id: 'tt-and-claudette',
    name: 'Claudette | Digital Creator',
    handle: '@claudette.digital',
    avatarUrl: AVATARS.priscilia,
    storyRing: 'none',
    isFollowed: true,
    lastMessage: 'Sent',
    date: '2d',
    unreadCount: 0,
    defaultDeliveryStatus: 'seen',
    autoReply: { enabled: false, mode: 'cooperation', delayMs: 1500 },
    messages: [
      {
        id: 'cl-div-1',
        sender: 'system',
        dateDivider: '2d ago',
        text: '',
        time: ''
      },
      {
        id: 'cl-1',
        sender: 'me',
        text: 'Sent you the campaign deck!',
        time: '4:10 PM',
        status: 'sent'
      }
    ]
  },
  {
    id: 'tt-and-syama',
    name: 'Şyama ❤️',
    handle: '@syama.vibes',
    avatarUrl: AVATARS.grace,
    storyRing: 'teal',
    isFollowed: true,
    lastMessage: 'Thank you so much!',
    date: '5d',
    unreadCount: 0,
    defaultDeliveryStatus: 'seen',
    autoReply: { enabled: false, mode: 'friend', delayMs: 1400 },
    messages: [
      {
        id: 'sy-div-1',
        sender: 'system',
        dateDivider: '5d ago',
        text: '',
        time: ''
      },
      {
        id: 'sy-1',
        sender: 'other',
        text: 'Thank you so much!',
        time: '1:20 PM'
      }
    ]
  }
];

export const INITIAL_ANDROID_TELEGRAM_CHATS: TelegramChat[] = [
  {
    id: 'tg-and-saved',
    name: 'Saved Messages',
    avatarType: 'saved',
    avatarBg: '#2481cc',
    lastMessage: 'Quarterly checklist pinned for review',
    date: 'Today',
    unreadCount: 0,
    messages: [
      {
        id: 'tga-saved-div',
        sender: 'system',
        dateDivider: 'Today',
        text: '',
        time: ''
      },
      {
        id: 'tga-saved-1',
        sender: 'me',
        text: 'Quarterly checklist pinned for review',
        time: '9:15 AM',
        status: 'read'
      }
    ]
  },
  {
    id: 'tg-and-official',
    name: 'Telegram',
    avatarType: 'telegram',
    avatarBg: '#229ed9',
    isVerified: true,
    isMuted: true,
    lastMessage: 'Login code: 59482. Do not give this code to anyone.',
    date: '11/14',
    unreadCount: 1,
    badgeStyle: 'gray',
    messages: [
      {
        id: 'tga-sys-div',
        sender: 'system',
        dateDivider: 'November 14',
        text: '',
        time: ''
      },
      {
        id: 'tga-sys-1',
        sender: 'other',
        text: 'Login code: 59482. Do not give this code to anyone, even if they say they are from Telegram!',
        time: '10:22 AM'
      }
    ]
  },
  {
    id: 'tg-and-elena',
    name: 'Elena Rostova',
    avatarType: 'user',
    avatarUrl: AVATARS.monicha,
    subtitle: 'last seen recently',
    isOnline: true,
    lastMessage: 'Let me know once you review the deck!',
    date: '1:45 PM',
    unreadCount: 2,
    autoReply: { enabled: false, mode: 'friend', delayMs: 1400 },
    messages: [
      {
        id: 'tga-el-div',
        sender: 'system',
        dateDivider: 'Today',
        text: '',
        time: ''
      },
      {
        id: 'tga-el-1',
        sender: 'other',
        text: 'Hey! Sent over the updated Q4 numbers.',
        time: '1:42 PM'
      },
      {
        id: 'tga-el-2',
        sender: 'other',
        text: 'Let me know once you review the deck!',
        time: '1:45 PM'
      }
    ]
  },
  {
    id: 'tg-and-builders',
    name: 'Global Builders Hub',
    avatarType: 'user',
    avatarUrl: AVATARS.group,
    isGroup: true,
    groupActive: false,
    groupTopic: 'Startup product feedback & updates',
    voiceNotesEnabled: true,
    groupMembers: [
      { id: 'tgb-1', name: 'Marcus', handle: '@marcus', avatar: AVATARS.rec1, isOnline: true },
      { id: 'tgb-2', name: 'Priya', handle: '@priya', avatar: AVATARS.priscilia, isOnline: true },
      { id: 'tgb-3', name: 'Devon', handle: '@devon', avatar: AVATARS.rberto, isOnline: false }
    ],
    subtitle: '3 members · paused',
    lastMessage: 'Marcus: Dropping the mobile build notes tonight',
    date: 'Yesterday',
    unreadCount: 0,
    messages: [
      {
        id: 'tga-gb-div',
        sender: 'system',
        dateDivider: 'Yesterday',
        text: '',
        time: ''
      },
      {
        id: 'tga-gb-1',
        sender: 'other',
        senderName: 'Marcus',
        senderAvatar: AVATARS.rec1,
        text: 'Dropping the mobile build notes tonight',
        time: '6:10 PM'
      }
    ]
  }
];
