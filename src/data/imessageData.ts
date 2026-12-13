import { IMessageChat } from '../types';

export const INITIAL_IMESSAGE_CHATS: IMessageChat[] = [
  {
    id: 'airtel-erc',
    name: 'AirtelERC',
    phoneOrHandle: 'AirtelERC',
    isPinned: true,
    unreadCount: 1,
    date: '11/13/26',
    lastMessage: 'TXN_ID: R261113.1933.620086, Rec...',
    defaultDeliveryStatus: 'delivered',
    messages: [
      {
        id: 'airtel-div-1',
        sender: 'system',
        text: '',
        dateDivider: 'Thu, Nov 13 at 7:33 PM',
        time: ''
      },
      {
        id: 'airtel-msg-1',
        sender: 'other',
        text: 'TXN_ID: R261113.1933.620086, Received 250.00 cleanly to your AirtelERC wallet. Available balance: 1,420.00.',
        time: '7:33 PM'
      }
    ]
  },
  {
    id: 'airtel',
    name: 'AIRTEL',
    phoneOrHandle: 'AIRTEL',
    isPinned: true,
    unreadCount: 0,
    date: '11/10/26',
    lastMessage: 'Your monthly data bundle has been renewed.',
    defaultDeliveryStatus: 'delivered',
    messages: [
      {
        id: 'airtel-main-1',
        sender: 'other',
        text: 'Your monthly data bundle has been renewed cleanly.',
        time: '2:15 PM'
      }
    ]
  },
  {
    id: 'usa-512',
    name: '+1 (512) 953-7259',
    phoneOrHandle: '+1 (512) 953-7259',
    isPinned: false,
    isUnknownSender: true,
    spamReported: false,
    unreadCount: 0,
    date: '11/5/26',
    lastMessage: 'Wassup',
    defaultDeliveryStatus: 'delivered',
    autoReply: {
      enabled: false,
      mode: 'friend',
      delayMs: 1400
    },
    messages: [
      {
        id: 'im-div-1',
        sender: 'system',
        text: '',
        dateDivider: 'Thu, Nov 5 at 4:28 PM',
        time: ''
      },
      {
        id: 'im-msg-1',
        sender: 'other',
        text: 'Hi',
        time: '4:28 PM'
      },
      {
        id: 'im-msg-2',
        sender: 'me',
        text: 'Wassup',
        time: '4:29 PM',
        status: 'delivered'
      }
    ]
  }
];
