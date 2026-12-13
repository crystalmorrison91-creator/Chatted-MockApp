import { WhatsAppChat } from '../types';

export const INITIAL_WHATSAPP_CHATS: WhatsAppChat[] = [
  {
    id: 'wa-business',
    name: 'WhatsApp Business',
    avatarType: 'whatsapp',
    lastMessage: 'Turn more conversations into customers with Meta One 📈 Meta Business Agent res...',
    lastMessagePrefix: 'video',
    date: '9/25/26',
    messages: [
      {
        id: 'wb-1',
        text: 'Welcome to WhatsApp Business! Turn more conversations into customers with Meta One 📈 Meta Business Agent responds automatically to common questions.',
        sender: 'other',
        time: '10:00 AM'
      }
    ]
  },
  {
    id: 'facebook-system',
    name: 'Facebook',
    avatarType: 'facebook',
    lastMessage: 'Disappearing messages are not supported in this chat. Your messages will not disappear.',
    date: '9/2/26',
    messages: [
      {
        id: 'fb-1',
        text: 'Disappearing messages are not supported in this chat. Your messages will not disappear.',
        sender: 'other',
        time: '3:15 PM'
      }
    ]
  },
  {
    id: 'alvin',
    name: 'Alvin Gladston Fernandez Tan',
    avatarType: 'user',
    avatarColor: '#d1f4cc',
    lastMessage: '??',
    lastMessageStatus: 'sent',
    date: '7/24/26',
    messages: [
      {
        id: 'alvin-1',
        sender: 'me',
        replyTo: {
          sender: 'Alvin Gladston Fernandez Tan',
          text: 'After putting the $340 I will be able to continue right'
        },
        text: 'Yes you can continue the trade after sorting this out',
        time: '5:46 PM',
        status: 'read'
      },
      {
        id: 'alvin-2',
        sender: 'other',
        text: 'Can you send me a message from the other number',
        time: '5:46 PM'
      },
      {
        id: 'alvin-3',
        sender: 'other',
        text: 'Hello',
        time: '5:52 PM'
      },
      {
        id: 'alvin-4',
        sender: 'other',
        text: 'I will give you the login details.',
        time: '5:53 PM'
      },
      {
        id: 'alvin-5',
        sender: 'other',
        text: 'You can work on it and please give me my deposit back',
        time: '5:53 PM',
        isEdited: true
      },
      {
        id: 'alvin-6',
        sender: 'me',
        text: 'I just sent you a message',
        time: '5:56 PM',
        status: 'read'
      },
      {
        id: 'alvin-7',
        sender: 'other',
        text: 'This message was deleted.',
        time: '5:56 PM',
        isDeleted: true
      },
      {
        id: 'alvin-8',
        sender: 'other',
        text: 'Are you sure will I be able to withdraw all the money after I sort it.',
        time: '5:57 PM'
      },
      {
        id: 'div-1',
        sender: 'system',
        text: 'Sun, Jul 12',
        time: '',
        dateDivider: 'Sun, Jul 12'
      },
      {
        id: 'alvin-9',
        sender: 'me',
        text: 'Hello',
        time: '6:35 PM',
        status: 'sent'
      },
      {
        id: 'div-2',
        sender: 'system',
        text: 'Mon, Jul 13',
        time: '',
        dateDivider: 'Mon, Jul 13'
      },
      {
        id: 'alvin-10',
        sender: 'me',
        text: '??',
        time: '7:02 AM',
        status: 'sent'
      }
    ]
  },
  {
    id: 'facebook-nelly',
    name: 'Facebook',
    avatarType: 'facebook',
    lastMessage: 'Thank you for contacting Nelly Quote And Travel! Please let us know how we can help...',
    lastMessageStatus: 'read',
    date: '11/13/25',
    messages: [
      {
        id: 'fb-2',
        sender: 'me',
        text: 'Thank you for contacting Nelly Quote And Travel! Please let us know how we can help you with your booking today.',
        time: '11:15 AM',
        status: 'read'
      }
    ]
  }
];
