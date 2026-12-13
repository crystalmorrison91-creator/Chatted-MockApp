import { Conversation, Story, User, NotificationItem } from '../types';
import { DEFAULT_PROFILE_NAME, DEFAULT_PROFILE_HANDLE, getRandomAvatarUrl } from '../utils/randomUsers';

export const AVATARS = {
  me: getRandomAvatarUrl(),
  paska: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=300&auto=format&fit=crop&q=80",
  tio: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80",
  monicha: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&auto=format&fit=crop&q=80",
  group: "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=200&auto=format&fit=crop&q=80",
  rberto: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80",
  priscilia: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=200&auto=format&fit=crop&q=80",
  grace: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&auto=format&fit=crop&q=80",
  ojak: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&auto=format&fit=crop&q=80",
  luhut: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=200&auto=format&fit=crop&q=80",
  el: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=200&auto=format&fit=crop&q=80",
  rec1: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=200&auto=format&fit=crop&q=80",
  rec2: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80",
  rec3: "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=200&auto=format&fit=crop&q=80",
  meta: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=200&auto=format&fit=crop&q=80"
};

export const CURRENT_USER: User = {
  id: "me",
  name: DEFAULT_PROFILE_NAME,
  handle: DEFAULT_PROFILE_HANDLE,
  avatar: AVATARS.me,
  isOnline: true,
  bio: "Living life in full color ✨",
  location: "Medan, Indonesia"
};

export const INITIAL_CONVERSATIONS: Conversation[] = [
  {
    id: "paska",
    participant: {
      id: "paska",
      name: "Paska",
      handle: "@paska.cihotang.5",
      avatar: AVATARS.paska,
      isOnline: true,
      lastSeen: "Active 5m ago",
      isFacebookFriend: true,
      mutualFriends: 24,
      bio: "Keep smiling, stay humble 🌻",
      location: "Pematangsiantar, Sumatera Utara"
    },
    title: "Paska",
    lastMessage: "Oh",
    lastMessageTime: "Oct 10, 2018",
    unreadCount: 1,
    unread: true,
    themeColor: "#0084fe",
    messages: [
      {
        id: 1,
        text: "dimanarumahmu",
        sender: "paska",
        time: "10 SEP 2018 AT 7:41 AM",
        timestamp: 1536561660000
      },
      {
        id: 2,
        text: "Jln nanggar suasa ujung",
        sender: "me",
        time: "10 OCT 2018 AT 9:47 AM",
        timestamp: 1539157620000
      },
      {
        id: 3,
        text: "Oh",
        sender: "paska",
        time: "10 OCT 2018 AT 7:47 PM",
        timestamp: 1539193620000,
        reaction: "😊"
      }
    ]
  },
  {
    id: "smp-tri-sakti",
    participant: {
      id: "smp_group",
      name: "SMP TRI SAKTI IS THE BEST",
      handle: "@groups/smp-tri-sakti",
      avatar: AVATARS.group,
      isOnline: false,
      isFacebookFriend: false
    },
    isGroup: true,
    title: "SMP TRI SAKTI IS THE BEST",
    lastMessage: "Aidil: 👍",
    lastMessageTime: "Aug 3, 2019",
    unreadCount: 0,
    unread: false,
    themeColor: "#0084fe",
    messages: [
      {
        id: 101,
        text: "Halo kawan-kawan semua, ada rencana reuni kecil minggu depan?",
        sender: "budi",
        time: "Aug 2, 2019 AT 3:15 PM"
      },
      {
        id: 102,
        text: "Boleh juga tuh! Kumpul di cafe dekat sekolah aja ya.",
        sender: "me",
        time: "Aug 2, 2019 AT 4:20 PM"
      },
      {
        id: 103,
        text: "Aidil: 👍",
        sender: "aidil",
        time: "Aug 3, 2019 AT 10:14 AM"
      }
    ]
  },
  {
    id: "rberto",
    participant: {
      id: "rberto",
      name: "Řbeřţò ŤmpůBoln",
      handle: "@rberto.tampubolon",
      avatar: AVATARS.rberto,
      isOnline: true,
      lastSeen: "Active now",
      isFacebookFriend: true,
      mutualFriends: 18,
      bio: "Music & Coding 🎸💻"
    },
    title: "Řbeřţò ŤmpůBoln",
    lastMessage: "7 new messages",
    lastMessageTime: "Jul 4, 2019",
    unreadCount: 7,
    unread: true,
    showBadge: true,
    themeColor: "#9b3df9",
    messages: [
      { id: 201, text: "Bro, lagi sibuk kah?", sender: "rberto", time: "Jul 4, 2019 AT 2:10 PM" },
      { id: 202, text: "Ada info materi kuliah kemarin gak?", sender: "rberto", time: "Jul 4, 2019 AT 2:12 PM" },
      { id: 203, text: "Nanti malam mau nongkrong?", sender: "rberto", time: "Jul 4, 2019 AT 2:15 PM" }
    ]
  },
  {
    id: "priscilia",
    participant: {
      id: "priscilia",
      name: "Priscilia Hulu",
      handle: "@priscilia.hulu",
      avatar: AVATARS.priscilia,
      isOnline: false,
      lastSeen: "Active 2h ago",
      isFacebookFriend: true,
      mutualFriends: 9
    },
    title: "Priscilia Hulu",
    lastMessage: "You're now friends with Pris...",
    lastMessageTime: "Jun 29, 2019",
    unreadCount: 1,
    unread: true,
    themeColor: "#ff4371",
    messages: [
      {
        id: 301,
        text: "👋 Say hello to your new Facebook friend, Priscilia!",
        sender: "system",
        time: "Jun 29, 2019 AT 11:20 AM"
      }
    ]
  },
  {
    id: "grace",
    participant: {
      id: "grace",
      name: "Grace Siahaan",
      handle: "@grace.siahaan.9",
      avatar: AVATARS.grace,
      isOnline: true,
      lastSeen: "Active now",
      isFacebookFriend: true,
      mutualFriends: 32
    },
    title: "Grace Siahaan",
    lastMessage: "2 new messages",
    lastMessageTime: "Nov 29, 2018",
    unreadCount: 2,
    unread: true,
    showBadge: true,
    themeColor: "#00c6ff",
    messages: [
      { id: 401, text: "Halo! Besok jangan lupa ya jam 9", sender: "grace", time: "Nov 29, 2018 AT 6:30 PM" },
      { id: 402, text: "Kita kumpul di lobi utama", sender: "grace", time: "Nov 29, 2018 AT 6:32 PM" }
    ]
  },
  {
    id: "ojak",
    participant: {
      id: "ojak",
      name: "Ojak Citorus",
      handle: "@ojak.sitorus",
      avatar: AVATARS.ojak,
      isOnline: false,
      lastSeen: "Active yesterday",
      isFacebookFriend: true,
      mutualFriends: 5
    },
    title: "Ojak Citorus",
    lastMessage: "You're now friends with Ojak.",
    lastMessageTime: "Nov 18, 2018",
    unreadCount: 1,
    unread: true,
    themeColor: "#0084fe",
    messages: [
      {
        id: 501,
        text: "👋 You're now connected on Messenger with Ojak.",
        sender: "system",
        time: "Nov 18, 2018 AT 4:45 PM"
      }
    ]
  }
];

export const STORIES_DATA: Story[] = [
  {
    id: "story-tio",
    user: {
      id: "tio",
      name: "Tio",
      handle: "@tio.pratama",
      avatar: AVATARS.tio
    },
    mediaUrl: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&auto=format&fit=crop&q=80",
    caption: "Weekend beach vibes 🌊☀️",
    timeAgo: "2h ago"
  },
  {
    id: "story-monicha",
    user: {
      id: "monicha",
      name: "Monicha",
      handle: "@monicha_widya",
      avatar: AVATARS.monicha
    },
    mediaUrl: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=800&auto=format&fit=crop&q=80",
    caption: "Best morning coffee in town ☕️🥐",
    timeAgo: "4h ago"
  },
  {
    id: "story-luhut",
    user: {
      id: "luhut",
      name: "Luhut P Sil...",
      handle: "@luhut_silalahi",
      avatar: AVATARS.luhut
    },
    mediaUrl: "https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=800&auto=format&fit=crop&q=80",
    caption: "Sunset over Danau Toba 🌄",
    timeAgo: "6h ago"
  },
  {
    id: "story-el",
    user: {
      id: "el",
      name: "El",
      handle: "@el.nathanael",
      avatar: AVATARS.el
    },
    mediaUrl: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&auto=format&fit=crop&q=80",
    caption: "Jam session tonight with the crew 🎸🎶",
    timeAgo: "8h ago"
  }
];

export const RECOMMENDED_FRIENDS: User[] = [
  {
    id: "rec1",
    name: "Marianto Silaen",
    handle: "@marianto.silaen",
    avatar: AVATARS.rec1,
    mutualFriends: 14,
    location: "Medan, Sumatera Utara",
    isOnline: true
  },
  {
    id: "rec2",
    name: "Kisaran Napitupulu",
    handle: "@kisaran.napitupulu",
    avatar: AVATARS.rec2,
    mutualFriends: 8,
    location: "Kisaran, Sumatera Utara"
  },
  {
    id: "rec3",
    name: "Frans Simanjuntak",
    handle: "@frans.simanjuntak",
    avatar: AVATARS.rec3,
    mutualFriends: 21,
    location: "Balige, Sumatera Utara",
    isOnline: true
  },
  {
    id: "rec4",
    name: "Elena Navarro",
    handle: "@elena.navarro",
    avatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=200&auto=format&fit=crop&q=80",
    mutualFriends: 11,
    location: "Jakarta, Indonesia",
    isOnline: true
  },
  {
    id: "rec5",
    name: "Daniel Hutabarat",
    handle: "@daniel.hutabarat",
    avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&auto=format&fit=crop&q=80",
    mutualFriends: 16,
    location: "Medan, Sumatera Utara"
  },
  {
    id: "rec6",
    name: "Nadia Siregar",
    handle: "@nadia.siregar",
    avatar: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=200&auto=format&fit=crop&q=80",
    mutualFriends: 6,
    location: "Pematangsiantar, Sumatera Utara",
    isOnline: true
  },
  {
    id: "rec7",
    name: "Kevin Tobing",
    handle: "@kevin.tobing",
    avatar: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=200&auto=format&fit=crop&q=80",
    mutualFriends: 19,
    location: "Bandung, Indonesia"
  }
];

export const MORE_PEOPLE_USERS: User[] = [
  {
    id: "more1",
    name: "Sophia Castellanos",
    handle: "@sophia.castellanos",
    avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&auto=format&fit=crop&q=80",
    mutualFriends: 27,
    location: "Singapore",
    isOnline: true
  },
  {
    id: "more2",
    name: "Marcus Lim",
    handle: "@marcus.lim",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80",
    mutualFriends: 12,
    location: "Kuala Lumpur, Malaysia",
    isOnline: true
  },
  {
    id: "more3",
    name: "Rachel Tampubolon",
    handle: "@rachel.tampubolon",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&auto=format&fit=crop&q=80",
    mutualFriends: 34,
    location: "Medan, Sumatera Utara",
    isOnline: false
  },
  {
    id: "more4",
    name: "Derrick Halim",
    handle: "@derrick.halim",
    avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80",
    mutualFriends: 9,
    location: "Jakarta, Indonesia",
    isOnline: true
  },
  {
    id: "more5",
    name: "claire.wijaya",
    handle: "@claire.wijaya",
    avatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=200&auto=format&fit=crop&q=80",
    mutualFriends: 15,
    location: "Surabaya, Indonesia",
    isOnline: false
  },
  {
    id: "more6",
    name: "Jonathan Nasution",
    handle: "@jonathan.nasution",
    avatar: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=200&auto=format&fit=crop&q=80",
    mutualFriends: 22,
    location: "Medan, Sumatera Utara",
    isOnline: true
  },
  {
    id: "more7",
    name: "Hannah Situmorang",
    handle: "@hannah.situmorang",
    avatar: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=200&auto=format&fit=crop&q=80",
    mutualFriends: 7,
    location: "Batam, Indonesia",
    isOnline: true
  },
  {
    id: "more8",
    name: "Lucas Fernandez",
    handle: "@lucas.fernandez",
    avatar: "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=200&auto=format&fit=crop&q=80",
    mutualFriends: 19,
    location: "Manila, Philippines",
    isOnline: false
  },
  {
    id: "more9",
    name: "Olivia Hutagaol",
    handle: "@olivia.hutagaol",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80",
    mutualFriends: 41,
    location: "Pematangsiantar, Sumatera Utara",
    isOnline: true
  },
  {
    id: "more10",
    name: "Andre Manurung",
    handle: "@andre.manurung",
    avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&auto=format&fit=crop&q=80",
    mutualFriends: 13,
    location: "Medan, Sumatera Utara",
    isOnline: false
  }
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "notif-1",
    avatar: AVATARS.paska,
    userName: "Paska",
    actionText: "reacted 😊 to your message: \"Jln nanggar suasa ujung\"",
    time: "Oct 10, 2018",
    read: false,
    type: "reaction"
  },
  {
    id: "notif-2",
    avatar: AVATARS.rberto,
    userName: "Řbeřţò ŤmpůBoln",
    actionText: "sent 7 new messages in your chat",
    time: "Jul 4, 2019",
    read: false,
    type: "message"
  },
  {
    id: "notif-3",
    avatar: AVATARS.priscilia,
    userName: "Priscilia Hulu",
    actionText: "accepted your Facebook friend request",
    time: "Jun 29, 2019",
    read: true,
    type: "friend"
  },
  {
    id: "notif-4",
    avatar: AVATARS.tio,
    userName: "Tio",
    actionText: "shared a new story",
    time: "2 hours ago",
    read: true,
    type: "story"
  }
];
