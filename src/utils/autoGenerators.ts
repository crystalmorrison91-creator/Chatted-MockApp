import {
  AppType,
  Conversation,
  IMessageChat,
  Message,
  TelegramChat,
  TelegramMessage,
  TikTokChat,
  TikTokMessage,
  TikTokProfilePost,
  User,
  WhatsAppChat,
  WhatsAppMessage,
  IMessageMessage
} from '../types';
import { AVATARS } from '../data/initialData';
import {
  createRandomUser,
  generateRandomGroupMembers,
  pickUniqueAvatar,
  SAMPLE_GROUP_TOPICS
} from './randomUsers';

interface ConversationTemplate {
  topic: string;
  turns: Array<{ sender: 'other' | 'me'; text: string }>;
}

const CHAT_SCENARIO_TEMPLATES: ConversationTemplate[] = [
  {
    topic: 'Weekend plans & coffee',
    turns: [
      { sender: 'other', text: 'Hey! Are you free for coffee later this afternoon?' },
      { sender: 'me', text: 'Yeah I finish up around 3:30, which spot were you thinking?' },
      { sender: 'other', text: 'The new roastery on 5th has amazing iced lattes. Meet you there at 4!' }
    ]
  },
  {
    topic: 'Market & trading setup',
    turns: [
      { sender: 'other', text: 'Did you see that morning breakout on NVDA?' },
      { sender: 'me', text: 'Just checked the 15m chart, volume is looking super clean today' },
      { sender: 'other', text: 'Sending over my watchlist levels once the bell closes 📈' }
    ]
  },
  {
    topic: 'Creator collab & shoot',
    turns: [
      { sender: 'other', text: 'Loved the edits on your last post! Want to film a quick collab this weekend?' },
      { sender: 'me', text: 'Down! Do you have a concept or sound in mind already?' },
      { sender: 'other', text: 'Yes! Golden hour rooftop shoot around 5 PM, I will bring the mic setup 🎬' }
    ]
  },
  {
    topic: 'Flight & trip itinerary',
    turns: [
      { sender: 'other', text: 'Just landed! Heading straight to check in at the hotel now' },
      { sender: 'me', text: 'Nice!! Let me know once you drop your bags, dinner reservation is at 7:30' },
      { sender: 'other', text: 'Perfect, see you in a bit 🙌' }
    ]
  },
  {
    topic: 'Music & studio session',
    turns: [
      { sender: 'other', text: 'Dropped a rough mix in the drive folder, tell me what you think of the hook' },
      { sender: 'me', text: 'Listening right now... that bassline in the second verse hits hard 🔥' },
      { sender: 'other', text: 'Appreciate it! Let us lock in tomorrow night to finish the bridge' }
    ]
  },
  {
    topic: 'Gym & morning run',
    turns: [
      { sender: 'other', text: 'Morning 5K done before 7 AM 🏃‍♂️💨' },
      { sender: 'me', text: 'Respect haha I barely made it out of bed by 7:15' },
      { sender: 'other', text: 'Join me Thursday morning, grabbing smoothies right after' }
    ]
  },
  {
    topic: 'Project & remote work',
    turns: [
      { sender: 'other', text: 'Hey quick check — did the client approve the updated mockups?' },
      { sender: 'me', text: 'Just got the email! They signed off on everything, zero revisions' },
      { sender: 'other', text: 'Huge win 🎉 celebrating later for sure' }
    ]
  },
  {
    topic: 'Food spot recommendation',
    turns: [
      { sender: 'other', text: 'You HAVE to try the spicy ramen spot downtown, best broth in the city' },
      { sender: 'me', text: 'Adding it to my weekend list immediately 😋 is there a wait?' },
      { sender: 'other', text: 'Go right before 6 PM and you walk straight in' }
    ]
  }
];

const POST_MEDIA_POOL: Array<{ url: string; isVideo: boolean; caption: string }> = [
  {
    url: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=720&auto=format&fit=crop',
    isVideo: true,
    caption: 'Daily routine that changed my focus completely ✨'
  },
  {
    url: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=720&auto=format&fit=crop',
    isVideo: true,
    caption: 'POV: you stopped overthinking and finally started 🚀'
  },
  {
    url: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=720&auto=format&fit=crop',
    isVideo: true,
    caption: 'Wait for the ending on this one 😂🔥'
  },
  {
    url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=720&auto=format&fit=crop',
    isVideo: false,
    caption: 'Golden hour reset by the coast 🌊🌅'
  },
  {
    url: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=720&auto=format&fit=crop',
    isVideo: true,
    caption: 'Morning espresso + market prep at 6:30 AM ☕📈'
  },
  {
    url: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=720&auto=format&fit=crop',
    isVideo: true,
    caption: 'Consistency beats motivation every single week 💪'
  },
  {
    url: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=720&auto=format&fit=crop',
    isVideo: true,
    caption: 'Behind the scenes building with the team 💻✨'
  },
  {
    url: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=720&auto=format&fit=crop',
    isVideo: true,
    caption: 'Late night studio vibe check 🎧🌃'
  },
  {
    url: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=720&auto=format&fit=crop',
    isVideo: false,
    caption: 'Weekend brunch hits different when you hit your goals 🍳'
  },
  {
    url: 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=720&auto=format&fit=crop',
    isVideo: false,
    caption: 'Quiet views before the week kicks off 🏔️'
  },
  {
    url: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=720&auto=format&fit=crop',
    isVideo: true,
    caption: '3 quick lessons I wish I knew earlier 💡'
  },
  {
    url: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=720&auto=format&fit=crop',
    isVideo: true,
    caption: 'Outfit + skincare check before heading out ✨'
  }
];

const VIEW_COUNT_PRESETS = [
  '48', '94', '142', '267', '418', '735', '912', '1.4K', '2.8K', '5.3K', '11.6K', '24.9K'
];

export function generateAutoTikTokPosts(
  count = 3,
  excludeMediaUrls: string[] = []
): TikTokProfilePost[] {
  const excluded = new Set(excludeMediaUrls.filter(Boolean));
  const freshPool = POST_MEDIA_POOL.filter((item) => !excluded.has(item.url));
  const sourcePool = freshPool.length >= count ? freshPool : POST_MEDIA_POOL;
  const shuffled = [...sourcePool].sort(() => Math.random() - 0.5);
  const shuffledViews = [...VIEW_COUNT_PRESETS].sort(() => Math.random() - 0.5);

  const safeCount = Math.max(1, Math.min(9, count));
  const out: TikTokProfilePost[] = [];
  for (let i = 0; i < safeCount; i++) {
    const item = shuffled[i % shuffled.length];
    const uid = Math.random().toString(36).slice(2, 6);
    out.push({
      id: `tt-autopost-${Date.now()}-${i}-${uid}`,
      mediaUrl: item.url,
      mediaType: item.isVideo ? 'video' : 'image',
      isVideo: item.isVideo,
      caption: item.caption,
      views: shuffledViews[i % shuffledViews.length],
      pinned: false
    });
  }
  return out;
}

function buildStepTimes(turnCount: number): string[] {
  const baseMs = Date.now() - turnCount * 9 * 60_000;
  const times: string[] = [];
  for (let i = 0; i < turnCount; i++) {
    const d = new Date(baseMs + i * 9 * 60_000);
    times.push(d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }));
  }
  return times;
}

export interface AutoGeneratedAppBatch {
  users: User[];
  conversations: Conversation[];
  whatsappChats: WhatsAppChat[];
  telegramChats: TelegramChat[];
  imessageChats: IMessageChat[];
  tiktokChats: TikTokChat[];
}

export function generateAutoChatsForApp(
  appType: AppType,
  count: number,
  excludeNames: string[] = [],
  excludeAvatars: string[] = [],
  myName = 'Alex'
): AutoGeneratedAppBatch {
  const seenNames = new Set(
    excludeNames.filter(Boolean).map((n) => n.trim().toLowerCase())
  );
  const usedAvatars = new Set(excludeAvatars.filter(Boolean));
  const templates = [...CHAT_SCENARIO_TEMPLATES].sort(() => Math.random() - 0.5);

  const users: User[] = [];
  const conversations: Conversation[] = [];
  const whatsappChats: WhatsAppChat[] = [];
  const telegramChats: TelegramChat[] = [];
  const imessageChats: IMessageChat[] = [];
  const tiktokChats: TikTokChat[] = [];

  const safeCount = Math.max(1, Math.min(6, count));

  for (let i = 0; i < safeCount; i++) {
    const user = createRandomUser(seenNames, `auto-${appType}`, usedAvatars);
    users.push(user);
    const scenario = templates[i % templates.length];
    const stepTimes = buildStepTimes(scenario.turns.length);
    const uid = `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`;
    const firstName = myName.split(' ')[0] || 'there';

    const resolvedTurns = scenario.turns.map((turn, tIdx) => ({
      ...turn,
      text:
        tIdx === 0 && turn.sender === 'other'
          ? turn.text.replace(/^Hey!/i, `Hey ${firstName}!`)
          : turn.text,
      time: stepTimes[tIdx]
    }));

    const lastTurn = resolvedTurns[resolvedTurns.length - 1];
    const includeGroup = i === safeCount - 1 && safeCount >= 3;

    if (appType === 'messenger') {
      const chatId = `auto-msg-${uid}`;
      const groupMembers = includeGroup
        ? generateRandomGroupMembers(4, Array.from(seenNames), Array.from(usedAvatars))
        : undefined;
      const msgs: Message[] = [
        {
          id: `auto-div-${uid}`,
          text: '',
          dateDivider: 'TODAY',
          sender: 'system',
          time: ''
        },
        ...resolvedTurns.map((t, idx) => ({
          id: `auto-m-${uid}-${idx}`,
          text: t.text,
          sender:
            t.sender === 'me'
              ? 'me'
              : includeGroup && groupMembers
                ? groupMembers[idx % groupMembers.length].id
                : user.id,
          senderName:
            t.sender !== 'me' && includeGroup && groupMembers
              ? groupMembers[idx % groupMembers.length].name
              : undefined,
          senderAvatar:
            t.sender !== 'me' && includeGroup && groupMembers
              ? groupMembers[idx % groupMembers.length].avatar
              : undefined,
          time: t.time,
          timestamp: Date.now() - (resolvedTurns.length - idx) * 60_000,
          status: t.sender === 'me' ? ('read' as const) : undefined
        }))
      ];
      conversations.push({
        id: chatId,
        participant: includeGroup
          ? {
              ...user,
              name: `${scenario.topic} Crew`,
              avatar: pickUniqueAvatar(Array.from(usedAvatars), scenario.topic),
              lastSeen: `${groupMembers?.length || 4} active members`
            }
          : user,
        isGroup: includeGroup,
        groupActive: includeGroup ? false : undefined,
        groupTopic: includeGroup ? SAMPLE_GROUP_TOPICS[i % SAMPLE_GROUP_TOPICS.length] : undefined,
        groupMembers,
        voiceNotesEnabled: includeGroup ? true : undefined,
        title: includeGroup ? `${scenario.topic} Crew` : user.name,
        lastMessage: lastTurn.text,
        lastMessageTime: 'Just now',
        unreadCount: lastTurn.sender === 'other' ? 1 : 0,
        unread: lastTurn.sender === 'other',
        messages: msgs
      });
    } else if (appType === 'whatsapp' || appType === 'whatsapp_android') {
      const chatId = `auto-${appType}-${uid}`;
      const groupMembers = includeGroup
        ? generateRandomGroupMembers(4, Array.from(seenNames), Array.from(usedAvatars))
        : undefined;
      const msgs: WhatsAppMessage[] = [
        {
          id: `auto-wa-div-${uid}`,
          dateDivider: 'TODAY',
          sender: 'system',
          text: '',
          time: ''
        },
        ...resolvedTurns.map((t, idx) => ({
          id: `auto-wam-${uid}-${idx}`,
          sender: t.sender,
          senderName:
            t.sender !== 'me' && includeGroup && groupMembers
              ? groupMembers[idx % groupMembers.length].name
              : undefined,
          senderAvatar:
            t.sender !== 'me' && includeGroup && groupMembers
              ? groupMembers[idx % groupMembers.length].avatar
              : undefined,
          text: t.text,
          time: t.time,
          status: t.sender === 'me' ? ('read' as const) : undefined
        }))
      ];
      whatsappChats.push({
        id: chatId,
        name: includeGroup ? `${scenario.topic} Group` : user.name,
        avatarType: 'user',
        avatarUrl: user.avatar,
        avatarColor: '#d1f4cc',
        isGroup: includeGroup,
        groupActive: includeGroup ? false : undefined,
        groupTopic: includeGroup ? SAMPLE_GROUP_TOPICS[i % SAMPLE_GROUP_TOPICS.length] : undefined,
        groupMembers,
        voiceNotesEnabled: includeGroup ? true : undefined,
        isOnline: user.isOnline,
        subtitle: includeGroup ? `${groupMembers?.length || 4} members · paused` : 'online',
        lastMessage: lastTurn.text,
        lastMessageStatus: lastTurn.sender === 'me' ? 'read' : undefined,
        date: lastTurn.time,
        unreadCount: lastTurn.sender === 'other' ? 1 : 0,
        messages: msgs
      });
    } else if (appType === 'telegram' || appType === 'telegram_android') {
      const chatId = `auto-${appType === 'telegram_android' ? 'tga' : 'tg'}-${uid}`;
      const groupMembers = includeGroup
        ? generateRandomGroupMembers(4, Array.from(seenNames), Array.from(usedAvatars))
        : undefined;
      const msgs: TelegramMessage[] = [
        {
          id: `auto-tg-div-${uid}`,
          dateDivider: 'Today',
          sender: 'system',
          text: '',
          time: ''
        },
        ...resolvedTurns.map((t, idx) => ({
          id: `auto-tgm-${uid}-${idx}`,
          sender: t.sender,
          senderName:
            t.sender !== 'me' && includeGroup && groupMembers
              ? groupMembers[idx % groupMembers.length].name
              : undefined,
          senderAvatar:
            t.sender !== 'me' && includeGroup && groupMembers
              ? groupMembers[idx % groupMembers.length].avatar
              : undefined,
          text: t.text,
          time: t.time,
          status: t.sender === 'me' ? ('read' as const) : undefined
        }))
      ];
      telegramChats.push({
        id: chatId,
        name: includeGroup ? `${scenario.topic} Chat` : user.name,
        avatarType: 'user',
        avatarUrl: user.avatar,
        isGroup: includeGroup,
        groupActive: includeGroup ? false : undefined,
        groupTopic: includeGroup ? SAMPLE_GROUP_TOPICS[i % SAMPLE_GROUP_TOPICS.length] : undefined,
        groupMembers,
        voiceNotesEnabled: includeGroup ? true : undefined,
        isOnline: user.isOnline,
        subtitle: includeGroup ? `${groupMembers?.length || 4} members · paused` : 'last seen recently',
        lastMessage: lastTurn.text,
        date: lastTurn.time,
        unreadCount: lastTurn.sender === 'other' ? 1 : 0,
        messages: msgs
      });
    } else if (appType === 'imessage') {
      const chatId = `auto-im-${uid}`;
      const msgs: IMessageMessage[] = [
        {
          id: `auto-im-div-${uid}`,
          sender: 'system',
          text: '',
          dateDivider: 'Today',
          time: ''
        },
        ...resolvedTurns.map((t, idx) => ({
          id: `auto-imm-${uid}-${idx}`,
          sender: t.sender,
          text: t.text,
          time: t.time,
          deliveryStatus: t.sender === 'me' ? ('delivered' as const) : undefined
        }))
      ];
      imessageChats.push({
        id: chatId,
        name: user.name,
        phoneOrHandle: user.handle,
        avatarUrl: user.avatar,
        isPinned: false,
        isUnknownSender: false,
        unreadCount: lastTurn.sender === 'other' ? 1 : 0,
        date: lastTurn.time,
        lastMessage: lastTurn.text,
        defaultDeliveryStatus: 'delivered',
        autoReply: {
          enabled: false,
          mode: 'friend',
          delayMs: 1400
        },
        messages: msgs
      });
    } else if (appType === 'tiktok' || appType === 'tiktok_android') {
      const chatId = `auto-${appType}-${uid}`;
      const msgs: TikTokMessage[] = [
        {
          id: `auto-tt-div-${uid}`,
          sender: 'system',
          text: '',
          dateDivider: `Today ${resolvedTurns[0].time}`,
          time: ''
        },
        ...resolvedTurns.map((t, idx) => ({
          id: `auto-ttm-${uid}-${idx}`,
          sender: t.sender,
          text: t.text,
          time: t.time,
          status: t.sender === 'me' ? ('seen' as const) : undefined
        }))
      ];
      tiktokChats.push({
        id: chatId,
        name: user.name,
        handle: user.handle,
        avatarUrl: user.avatar || AVATARS.rec1,
        storyRing: i % 2 === 0 ? 'teal' : 'pink',
        isFollowed: true,
        lastMessage: lastTurn.text,
        date: 'Today',
        unreadCount: lastTurn.sender === 'other' ? 1 : 0,
        defaultDeliveryStatus: 'seen',
        autoReply: {
          enabled: false,
          mode: 'friend',
          delayMs: 1400
        },
        messages: msgs
      });
    }
  }

  return {
    users,
    conversations,
    whatsappChats,
    telegramChats,
    imessageChats,
    tiktokChats
  };
}
