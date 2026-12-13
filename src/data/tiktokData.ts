import { TikTokChat, TikTokProfilePost } from '../types';
import { AVATARS } from './initialData';
import { DEFAULT_PROFILE_NAME, getRandomAvatarUrl } from '../utils/randomUsers';

export interface TikTokProfileState {
  displayName: string;
  handle: string;
  avatarUrl: string;
  noteText: string;
  followingCount: string;
  followersCount: string;
  likesCount: string;
  bioLines: string[];
  posts?: TikTokProfilePost[];
}

export const INITIAL_TIKTOK_POSTS: TikTokProfilePost[] = [
  { id: 'p1', mediaUrl: AVATARS.el, isVideo: true, caption: 'Morning market breakdown 📈', views: '45', pinned: true },
  { id: 'p2', mediaUrl: AVATARS.meta, isVideo: true, caption: 'AI copy trading recap', views: '286', pinned: false },
  { id: 'p3', mediaUrl: AVATARS.group, isVideo: true, caption: 'Live Q&A highlights', views: '1.2K', pinned: false },
  { id: 'p4', mediaUrl: AVATARS.monicha, isVideo: false, caption: 'Daily trading setup', views: '642', pinned: false },
  { id: 'p5', mediaUrl: AVATARS.paska, isVideo: true, caption: 'Risk management tips 💰', views: '918', pinned: false },
  { id: 'p6', mediaUrl: AVATARS.rec1, isVideo: false, caption: 'Weekend portfolio check', views: '3.4K', pinned: false }
];

export const INITIAL_TIKTOK_PROFILE: TikTokProfileState = {
  displayName: DEFAULT_PROFILE_NAME,
  handle: '@alexarrow',
  avatarUrl: getRandomAvatarUrl(),
  noteText: "What's up?",
  followingCount: '1,165',
  followersCount: '13.2K',
  likesCount: '47.9K',
  bioLines: [
    '📈 Helping Individuals find a way in stock market',
    '💰 1# Best Ai copy trading Strategies & Trading Expert',
    '💵 DM LEARN'
  ],
  posts: INITIAL_TIKTOK_POSTS
};

export const INITIAL_TIKTOK_CHATS: TikTokChat[] = [
  {
    id: 'user-pinned',
    name: 'User',
    handle: '@user',
    storyRing: 'none',
    isPinned: true,
    isFollowed: true,
    lastMessage: 'Thank you',
    date: 'Jan 8',
    unreadCount: 0,
    defaultDeliveryStatus: 'seen',
    messages: [
      {
        id: 'tt-u-div-1',
        sender: 'system',
        text: '',
        dateDivider: 'Jan 8, 2:14 PM',
        time: ''
      },
      {
        id: 'tt-u-1',
        sender: 'other',
        text: 'Thank you',
        time: '2:14 PM'
      }
    ]
  },
  {
    id: 'nellycali',
    name: 'nellycali',
    handle: '@nellycali',
    avatarUrl: AVATARS.rec2,
    storyRing: 'none',
    isPinned: true,
    isFollowed: true,
    lastMessage: 'Seen',
    date: '2d',
    unreadCount: 0,
    defaultDeliveryStatus: 'seen',
    messages: [
      {
        id: 'tt-nc-div-1',
        sender: 'system',
        text: '',
        dateDivider: '2d ago',
        time: ''
      },
      {
        id: 'tt-nc-1',
        sender: 'me',
        text: 'Let me know when you go live today!',
        time: '11:20 AM',
        status: 'seen'
      }
    ]
  },
  {
    id: 'dollar-wane',
    name: 'dollar wané wané',
    handle: '@dollarwanewane',
    avatarUrl: AVATARS.rec3,
    storyRing: 'teal',
    isPinned: false,
    isFollowed: false,
    followPromptDismissed: false,
    lastMessage: 'Okay whee are you from?',
    date: 'Today',
    unreadCount: 2,
    defaultDeliveryStatus: 'seen',
    autoReply: {
      enabled: false,
      mode: 'friend',
      delayMs: 1400
    },
    messages: [
      {
        id: 'tt-dw-1',
        sender: 'other',
        text: 'Salut',
        time: '10:15 PM'
      },
      {
        id: 'tt-dw-div-1',
        sender: 'system',
        text: '',
        dateDivider: 'May 31, 10:17 PM',
        time: ''
      },
      {
        id: 'tt-dw-2',
        sender: 'me',
        text: '👍',
        isBigEmoji: true,
        time: '10:17 PM',
        status: 'seen'
      },
      {
        id: 'tt-dw-div-2',
        sender: 'system',
        text: '',
        dateDivider: 'May 31, 10:29 PM',
        time: ''
      },
      {
        id: 'tt-dw-3',
        sender: 'other',
        text: 'Hey my friend, hope everything is going well with your week!',
        attachment: { type: 'audio', url: 'voice-note', duration: '0:27' },
        time: '10:29 PM'
      },
      {
        id: 'tt-dw-4',
        sender: 'me',
        text: 'Yes all good over here! Just staying busy and catching up.',
        attachment: { type: 'audio', url: 'voice-note', duration: '0:19' },
        time: '10:31 PM',
        status: 'seen'
      },
      {
        id: 'tt-dw-div-3',
        sender: 'system',
        text: '',
        dateDivider: 'Jun 1, 9:55 AM',
        time: ''
      },
      {
        id: 'tt-dw-5',
        sender: 'other',
        text: '🙏🙏',
        isBigEmoji: true,
        time: '9:55 AM'
      },
      {
        id: 'tt-dw-div-4',
        sender: 'system',
        text: '',
        dateDivider: 'Today 1:53 PM',
        time: ''
      },
      {
        id: 'tt-dw-6',
        sender: 'me',
        text: 'Okay whee are you from?',
        time: '1:53 PM',
        status: 'sent'
      }
    ]
  },
  {
    id: 'jaan-baghlan',
    name: 'Jaan Baghlan 876',
    handle: '@jaanbaghlan876',
    avatarUrl: AVATARS.rberto,
    storyRing: 'none',
    isFollowed: true,
    lastMessage: 'Say hi to Jaan Baghlan 876',
    date: '1d',
    unreadCount: 0,
    defaultDeliveryStatus: 'seen',
    messages: []
  },
  {
    id: 'cor',
    name: 'Cor',
    handle: '@cor',
    avatarUrl: AVATARS.priscilia,
    storyRing: 'none',
    isFollowed: true,
    lastMessage: 'Alright so what are you into?',
    date: 'Oct 11',
    unreadCount: 0,
    defaultDeliveryStatus: 'seen',
    autoReply: {
      enabled: false,
      mode: 'friend',
      delayMs: 1400
    },
    messages: [
      {
        id: 'tt-cor-div-1',
        sender: 'system',
        text: '',
        dateDivider: 'Dec 22, 2025 10:44 PM',
        time: ''
      },
      {
        id: 'tt-cor-1',
        sender: 'other',
        text: 'hi baby cool, in Venezuela, where do you live',
        time: '10:44 PM'
      },
      {
        id: 'tt-cor-div-2',
        sender: 'system',
        text: '',
        dateDivider: 'May 25, 4:12 PM',
        time: ''
      },
      {
        id: 'tt-cor-2',
        sender: 'me',
        text: 'I live in Florida',
        time: '4:12 PM',
        status: 'seen'
      },
      {
        id: 'tt-cor-3',
        sender: 'me',
        text: "It's nice connecting with you",
        time: '4:13 PM',
        status: 'seen'
      },
      {
        id: 'tt-cor-div-3',
        sender: 'system',
        text: '',
        dateDivider: 'May 26, 3:27 AM',
        time: ''
      },
      {
        id: 'tt-cor-del',
        sender: 'other',
        isDeleted: true,
        deletedBy: 'other',
        text: 'Cor deleted a message',
        time: '3:27 AM'
      },
      {
        id: 'tt-cor-4',
        sender: 'other',
        text: "It's nice for me toó baby, kisses..",
        time: '3:28 AM'
      },
      {
        id: 'tt-cor-div-4',
        sender: 'system',
        text: '',
        dateDivider: 'May 26, 4:04 PM',
        time: ''
      },
      {
        id: 'tt-cor-5',
        sender: 'me',
        text: 'Alright so what are you into?',
        isViolationFlagged: true,
        time: '4:04 PM',
        status: 'sent'
      },
      {
        id: 'tt-cor-div-5',
        sender: 'system',
        text: '',
        dateDivider: 'Oct 11, 7:03 AM',
        time: ''
      }
    ]
  },
  {
    id: 'kathe',
    name: 'Kathe ❤️‍🔥🀄',
    handle: '@kathe',
    avatarUrl: AVATARS.grace,
    storyRing: 'none',
    isFollowed: true,
    lastMessage: 'Seen',
    date: '3d',
    unreadCount: 0,
    defaultDeliveryStatus: 'seen',
    messages: [
      {
        id: 'tt-kt-div-1',
        sender: 'system',
        text: '',
        dateDivider: '3d ago',
        time: ''
      },
      {
        id: 'tt-kt-1',
        sender: 'me',
        text: 'Loved your last video!',
        time: '6:12 PM',
        status: 'seen'
      }
    ]
  }
];
