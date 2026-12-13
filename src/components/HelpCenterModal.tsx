import React, { useMemo, useState } from 'react';
import {
  X,
  HelpCircle,
  BookOpen,
  ArrowLeft,
  ChevronRight,
  Search,
  Smartphone,
  Sparkles,
  Image as ImageIcon,
  Users,
  MessageSquare,
  Film,
  Navigation,
  Download,
  Bot,
  Wand2,
  CheckCircle2,
  Coins
} from 'lucide-react';
import { AppType } from '../types';
import { BACK_PRIORITY, useDeviceBackHandler } from '../utils/deviceBack';

interface HelpCenterModalProps {
  onClose: () => void;
  currentApp?: AppType;
  isDarkMode?: boolean;
  onOpenSmartCreator?: () => void;
  onOpenAppSwitcher?: () => void;
}

type HelpCategory =
  | 'All'
  | 'Getting Started'
  | 'Messaging & Media'
  | 'Smart Creator'
  | 'Groups & Automation'
  | 'Appearance & Nav';

interface HelpStep {
  title: string;
  detail: string;
}

interface HelpTopic {
  id: string;
  title: string;
  subtitle: string;
  category: Exclude<HelpCategory, 'All'>;
  readTime: string;
  icon: React.ReactNode;
  accentHex: string;
  steps: HelpStep[];
  proTip: string;
  diagramType:
    | 'apps'
    | 'pwa'
    | 'smart_creator'
    | 'dual_send_img'
    | 'message_tools'
    | 'groups'
    | 'auto_reply'
    | 'tiktok_profile'
    | 'navbar'
    | 'generators';
}

const HELP_TOPICS: HelpTopic[] = [
  {
    id: 'switch-apps-display',
    title: 'Switching Between All 8 iPhone & Android Apps',
    subtitle: 'Open Messenger, WhatsApp, Telegram, iMessage, TikTok & Android variants + Fit Phone Screen mode.',
    category: 'Getting Started',
    readTime: '1 min read',
    icon: <Smartphone className="w-4 h-4" />,
    accentHex: '#0084fe',
    diagramType: 'apps',
    steps: [
      {
        title: 'Open the Switch Apps Hub',
        detail: 'Tap the floating app switcher button or press Recents on the navigation bar to open Switch Apps (8).'
      },
      {
        title: 'Filter by Platform or Pick Directly',
        detail: 'Switch between All Apps (8), iPhone (5), or Android (3) including Messenger, WhatsApp Business, WhatsApp Android, Telegram iPhone, Telegram Android, iMessage, TikTok iPhone, and TikTok Android.'
      },
      {
        title: 'Choose Fit Phone Screen vs Phone Frame',
        detail: 'Under Display & Screen Fit, select Fit Phone Screen when viewing on a real phone or installed PWA, or Phone Frame on desktop browsers.'
      }
    ],
    proTip: 'Set Display Theme to Auto, Light, or Dark anytime in Switch Apps — your active navigation bar automatically adopts the open app color.'
  },
  {
    id: 'pwa-home-screen',
    title: 'Adding the App to Your iPhone or Android Home Screen',
    subtitle: 'Install as a full-screen standalone app with custom launcher icon and full composer visibility.',
    category: 'Getting Started',
    readTime: '1 min read',
    icon: <Download className="w-4 h-4" />,
    accentHex: '#1dab61',
    diagramType: 'pwa',
    steps: [
      {
        title: 'Open Install Option in Switch Apps',
        detail: 'Scroll inside Switch Apps to the bottom account section and tap Add to Home Screen / Install App.'
      },
      {
        title: 'On iPhone Safari',
        detail: 'Tap Safari’s Share button (square with upward arrow) at the bottom bar, scroll down, and tap "Add to Home Screen".'
      },
      {
        title: 'On Android Chrome',
        detail: 'Tap the Install banner or open Chrome’s 3-dot menu and select "Install app" / "Add to Home screen". Send buttons stay anchored above the keyboard automatically.'
      }
    ],
    proTip: 'Use Fit Phone Screen mode after opening from your Home Screen so status bars and chat composers sit flush edge-to-edge.'
  },
  {
    id: 'smart-creator-prompts',
    title: 'Smart Conversation Creator & Copying the 8 AI Prompts',
    subtitle: 'Generate up to 2-month steady scripts in Gemini/Claude/ChatGPT, upload photos in order, and import.',
    category: 'Smart Creator',
    readTime: '2 min read',
    icon: <Sparkles className="w-4 h-4" />,
    accentHex: '#6366f1',
    diagramType: 'smart_creator',
    steps: [
      {
        title: 'Cycle & Copy an AI Prompt',
        detail: 'Open Smart Conversation Creator from Switch Apps, Settings, or a Contact’s Profile card. Tap Next Prompt (1/8) to browse 8 scenarios (including 2-month timelines with consecutive same-sender bursts), then tap Copy Prompt.'
      },
      {
        title: 'Paste Prompt into Gemini, Claude, or ChatGPT',
        detail: 'Paste the copied prompt into any AI chat editor. Copy the plain-text script the AI generates and paste it into Step 1 Conversation Input, then tap Process Conversation.'
      },
      {
        title: 'Pick Perspective, Replace Photos & Create',
        detail: 'Select which participant appears on the right (outgoing). Upload multiple photos in Step 3 to automatically replace "📷 Sent a photo" placeholders in chronological order, then tap Create Conversation or Add to Existing Chat.'
      }
    ],
    proTip: 'On iPhone WhatsApp, toggle "Auto-abbreviate dividers (e.g. Mar 10, 2026)" to automatically shorten "### DAY 7 - TUESDAY, OCTOBER 27, 2026" lines into clean WhatsApp chips.'
  },
  {
    id: 'dual-send-text-image',
    title: 'Dual-Side Messaging & Editing Text ↔ Images',
    subtitle: 'Send as yourself or your contact, and convert any text bubble into a photo or image bubble back to text.',
    category: 'Messaging & Media',
    readTime: '2 min read',
    icon: <ImageIcon className="w-4 h-4" />,
    accentHex: '#25d366',
    diagramType: 'dual_send_img',
    steps: [
      {
        title: 'Send as Either Participant',
        detail: 'Type in any chat composer. Tap the circular colored arrow to send from your side (right), or tap the contact name pill button right next to it to send from the contact’s side (left).'
      },
      {
        title: 'Convert Text Message → Image Message',
        detail: 'Tap or hold any existing message bubble and choose Edit. In the Edit Message modal, tap Add Photo from Device (or choose a preset image) and optionally keep or clear the text caption, then press Save.'
      },
      {
        title: 'Convert Image Message → Text Only',
        detail: 'Edit any photo message bubble, tap Remove Photo (Text Only), type or keep your text message, and press Save. The photo removes cleanly without deleting the message slot.'
      }
    ],
    proTip: 'You can also attach voice notes and screenshots directly from the camera/mic icons beside the input box.'
  },
  {
    id: 'message-controls-dividers',
    title: 'Timestamps, Read Status, Reactions, Dividers & Wallpapers',
    subtitle: 'Fine-tune every chat detail, date banner, delivery checkmark, and custom background wallpaper.',
    category: 'Messaging & Media',
    readTime: '2 min read',
    icon: <MessageSquare className="w-4 h-4" />,
    accentHex: '#0ea5e9',
    diagramType: 'message_tools',
    steps: [
      {
        title: 'Tap Any Message for Quick Actions',
        detail: 'Tap or right-click a bubble to Reply, React with an emoji, Edit text/time/image, Flip side, or Delete.'
      },
      {
        title: 'Open Contact Info for Chat Controls',
        detail: 'Tap the contact’s name/avatar in the chat header and switch between Profile Details and Chat Functions tables.'
      },
      {
        title: 'Add Date Dividers & Custom Wallpapers',
        detail: 'Insert custom date dividers ("Today", "Mar 10, 2026"), change default delivery ticks (Sent / Delivered / Read), or upload a custom chat wallpaper from your device.'
      }
    ],
    proTip: 'New conversations automatically begin with an initial date divider across every app, and chats created or edited stay saved on your device.'
  },
  {
    id: 'groups-channels-calls',
    title: 'Group Chats, Channels, Members & Group Calls',
    subtitle: 'Create or join groups via invite codes, add members, manage voice notes, and run paused/active discussions.',
    category: 'Groups & Automation',
    readTime: '2 min read',
    icon: <Users className="w-4 h-4" />,
    accentHex: '#8b5cf6',
    diagramType: 'groups',
    steps: [
      {
        title: 'Create a Group or Join with an Invite Code',
        detail: 'Tap the compose icon in Messenger, WhatsApp, Telegram, iMessage, or TikTok to create a group/channel or join a shared room using a 6-character invite code.'
      },
      {
        title: 'Enable Active Discussions When Ready',
        detail: 'By default, Active Group Discussions start Paused (OFF) so unwanted automated messages never fire unexpectedly. Open Group Info → toggle Active Group Discussion ON whenever you want simulated member chatter.'
      },
      {
        title: 'Manage Unlimited Members & Calls',
        detail: 'Add custom group members with names/avatars, toggle member voice notes, launch simulated Audio/Video calls, or start a Live Stream room.'
      }
    ],
    proTip: 'All group chats and joined rooms save directly to your device storage as well as your workspace, so refreshing never loses a group.'
  },
  {
    id: 'automated-replies',
    title: 'Automated Replies (Friend, Co-operation, Argument & Custom)',
    subtitle: 'Set smart auto-response personalities per contact — kept paused by default until you turn them on.',
    category: 'Groups & Automation',
    readTime: '1 min read',
    icon: <Bot className="w-4 h-4" />,
    accentHex: '#f59e0b',
    diagramType: 'auto_reply',
    steps: [
      {
        title: 'Open Contact Profile → Functions',
        detail: 'Automated Replies start OFF by default for all contacts. Open any individual chat header and switch to the Functions view.'
      },
      {
        title: 'Toggle Automated Replies ON & Pick a Mode',
        detail: 'Enable Automated Replies and select Friend (warm casual replies), Co-operation (helpful agreement), Argument (assertive debate), or write a Custom Reply.'
      },
      {
        title: 'Set Delay Speed',
        detail: 'Pick an instant or 1.5s–3s response delay. Whenever you send a right-side message, the contact naturally types and replies.'
      }
    ],
    proTip: 'You can disable Automated Replies immediately anytime from the same toggle — nothing runs in the background while paused.'
  },
  {
    id: 'tiktok-profile-autopost',
    title: 'TikTok Profile, Video Grid, Pinned Posts & Auto-Generate Posts',
    subtitle: 'Customize handles, pinned posts, follower counts, and generate instant profile post batches on iPhone & Android.',
    category: 'Messaging & Media',
    readTime: '1 min read',
    icon: <Film className="w-4 h-4" />,
    accentHex: '#fe2c55',
    diagramType: 'tiktok_profile',
    steps: [
      {
        title: 'Switch to Profile Tab in TikTok',
        detail: 'In either TikTok iPhone or TikTok Android, tap Profile in the bottom bar to view your bio, stats, and 3-column post grid.'
      },
      {
        title: 'Use Auto-Generate Posts or Upload Custom Media',
        detail: 'Tap the Auto-Generate Posts button to populate realistic pinned posts, view counts, and video/photo thumbnails in one tap, or upload your own.'
      },
      {
        title: 'Edit Profile Header & Scroll Smoothly',
        detail: 'Scrolling down reveals the clean sticky profile navigation bar with handle, badge, footprint viewers, add friend, and drawer menu (including Help).'
      }
    ],
    proTip: 'Tap any post tile in the grid to preview media, toggle Pinned status, or edit view counts.'
  },
  {
    id: 'navbar-customization',
    title: 'Navigation Bar: Enable/Disable, Button Choice & iPhone vs Android Style',
    subtitle: 'Customize Recents, Home & Back buttons and sync bar background color to the active app.',
    category: 'Appearance & Nav',
    readTime: '1 min read',
    icon: <Navigation className="w-4 h-4" />,
    accentHex: '#0284c7',
    diagramType: 'navbar',
    steps: [
      {
        title: 'Turn Navigation Buttons On or Off',
        detail: 'Navigation Buttons start OFF by default. Enable them inside Switch Apps or any app’s Settings menu.'
      },
      {
        title: 'Pick Android 3-Button vs iPhone Home Style',
        detail: 'Once enabled, choose Android Style (Recents, Home, Back) or iPhone Style (Home Indicator pill with optional Back/Recents).'
      },
      {
        title: 'Select Exactly Which Buttons Appear',
        detail: 'Check or uncheck Recents, Home, or Back individually. The navigation bar background automatically adapts to whichever app and Light/Dark theme is currently open.'
      }
    ],
    proTip: 'Pressing Recents opens Switch Apps immediately; pressing Back steps cleanly from a chat thread back to the inbox.'
  },
  {
    id: 'auto-generate-credits',
    title: 'Auto-Generating Users/Chats, Stories & Managing Credits',
    subtitle: 'Populate fresh contacts across all 8 apps in 1 tap, post 24h stories, and keep chats saved to your account.',
    category: 'Getting Started',
    readTime: '2 min read',
    icon: <Wand2 className="w-4 h-4" />,
    accentHex: '#9333ea',
    diagramType: 'generators',
    steps: [
      {
        title: '1-Tap Auto-Generate Users & Chats',
        detail: 'In Switch Apps or Settings, tap This App or All 8 Apps to instantly create realistic contacts and opening chats across your chosen apps, or enable Live Auto-Generate for periodic arrivals.'
      },
      {
        title: 'AI Chat History Generator',
        detail: 'Tap the Sparkles icon inside a chat header to generate custom backstories from a prompt, uploaded reference screenshot, or web image search.'
      },
      {
        title: 'Account Backup, Device Save & Credits',
        detail: 'Chats & groups save both to your device storage and synced account. Open Credits inside Switch Apps or Settings to claim daily free credits or manage plans.'
      }
    ],
    proTip: 'Deleting any individual chat or group safely happens inside that chat’s Profile / Info modal (never accidentally from the inbox list).'
  }
];

const CATEGORIES: HelpCategory[] = [
  'All',
  'Getting Started',
  'Smart Creator',
  'Messaging & Media',
  'Groups & Automation',
  'Appearance & Nav'
];

const HelpTopicDiagram: React.FC<{ topic: HelpTopic; isDark: boolean }> = ({ topic, isDark }) => {
  const cardCls = isDark
    ? 'bg-neutral-900 border-neutral-800 text-neutral-100'
    : 'bg-neutral-50 border-neutral-200 text-neutral-900';

  return (
    <div className={`rounded-2xl border p-3.5 space-y-2.5 ${cardCls}`}>
      <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-neutral-500">
        <span>Visual Direction Guide</span>
        <span>Follow Badges 1 → 3</span>
      </div>

      {topic.diagramType === 'apps' && (
        <div className="rounded-xl bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 p-3 space-y-2.5">
          <div className="flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800 pb-2">
            <span className="text-xs font-extrabold">Switch Apps (8)</span>
            <span className="px-1.5 py-0.5 rounded bg-red-600 text-white text-[10px] font-extrabold">1 · Filter Tabs</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5 text-[10px] font-bold text-center">
            <div className="py-1 rounded-lg bg-neutral-900 text-white">All (8)</div>
            <div className="py-1 rounded-lg bg-neutral-100 dark:bg-neutral-800">iPhone (5)</div>
            <div className="py-1 rounded-lg bg-neutral-100 dark:bg-neutral-800">Android (3)</div>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {['WhatsApp Android', 'Telegram Android', 'TikTok iPhone', 'Messenger iPhone'].map((app, i) => (
              <div key={app} className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-800 flex items-center justify-between text-[10px] font-semibold">
                <span className="truncate">{app}</span>
                {i === 1 && <span className="w-4 h-4 rounded-full bg-red-600 text-white flex items-center justify-center text-[9px] font-bold shrink-0">2</span>}
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between p-2 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-[10px] font-bold">
            <span>Display: Fit Phone Screen / Phone Frame</span>
            <span className="w-4 h-4 rounded-full bg-red-600 text-white flex items-center justify-center text-[9px] font-bold">3</span>
          </div>
        </div>
      )}

      {topic.diagramType === 'pwa' && (
        <div className="rounded-xl bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 p-3 space-y-2">
          <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between text-[11px] font-bold">
            <span>Install App / Add to Home Screen</span>
            <span className="w-4 h-4 rounded-full bg-red-600 text-white flex items-center justify-center text-[9px]">1</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-[10px]">
            <div className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-800 space-y-1">
              <div className="font-extrabold text-[#0084fe] flex items-center justify-between">
                <span>iPhone Safari</span>
                <span className="w-4 h-4 rounded-full bg-red-600 text-white flex items-center justify-center text-[9px]">2</span>
              </div>
              <p className="text-neutral-500">Tap Share icon → scroll → &ldquo;Add to Home Screen&rdquo;</p>
            </div>
            <div className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-800 space-y-1">
              <div className="font-extrabold text-[#1dab61] flex items-center justify-between">
                <span>Android Chrome</span>
                <span className="w-4 h-4 rounded-full bg-red-600 text-white flex items-center justify-center text-[9px]">3</span>
              </div>
              <p className="text-neutral-500">Menu ⋮ → &ldquo;Install app&rdquo; → Send bar stays visible</p>
            </div>
          </div>
        </div>
      )}

      {topic.diagramType === 'smart_creator' && (
        <div className="rounded-xl bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-neutral-100 dark:border-neutral-800">
            <span className="text-[11px] font-extrabold">Smart Conversation Creator</span>
            <div className="flex items-center gap-1.5">
              <span className="px-2 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-[10px] font-bold border border-neutral-300 dark:border-neutral-700 flex items-center gap-1">
                <span>Next Prompt (1/8)</span>
                <span className="w-3.5 h-3.5 rounded-full bg-red-600 text-white flex items-center justify-center text-[8px]">1</span>
              </span>
              <span className="px-2 py-1 rounded-lg bg-[#0084fe] text-white text-[10px] font-bold flex items-center gap-1">
                <span>Copy Prompt</span>
                <span className="w-3.5 h-3.5 rounded-full bg-red-600 text-white flex items-center justify-center text-[8px]">2</span>
              </span>
            </div>
          </div>
          <div className="p-2 rounded-lg bg-neutral-50 dark:bg-neutral-900 border border-dashed border-neutral-300 dark:border-neutral-700 font-mono text-[9.5px] leading-relaxed text-neutral-600 dark:text-neutral-300">
            ### DAY 1 - MONDAY, SEPTEMBER 7, 2026<br />
            8:32 AM — John: Good morning, here is my plan.<br />
            8:34 AM — John: Can we start with $1,500? (consecutive)<br />
            8:40 AM — Gideon: 📷 Sent a photo
          </div>
          <div className="flex items-center justify-between text-[10px] font-bold p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800">
            <span>Process → Pick Perspective → Upload Photos → Create</span>
            <span className="w-4 h-4 rounded-full bg-red-600 text-white flex items-center justify-center text-[9px]">3</span>
          </div>
        </div>
      )}

      {topic.diagramType === 'dual_send_img' && (
        <div className="rounded-xl bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 p-3 space-y-2.5">
          <div className="p-2 rounded-lg bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-bold">
              <span>Edit Message Modal (Tap Any Bubble)</span>
              <span className="w-4 h-4 rounded-full bg-red-600 text-white flex items-center justify-center text-[9px]">2</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-[10px] font-bold">
              <div className="py-1.5 px-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-center">
                + Add / Replace Photo
              </div>
              <div className="py-1.5 px-2 rounded-lg bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-300 text-center">
                Remove Photo (Text Only)
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 p-1.5 rounded-full border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900">
            <span className="text-[10px] text-neutral-400 px-2 flex-1 truncate">Type message...</span>
            <span className="w-6 h-6 rounded-full bg-[#0084fe] text-white text-[10px] font-bold flex items-center justify-center">↑</span>
            <span className="px-2 py-1 rounded-full bg-neutral-200 dark:bg-neutral-800 text-[10px] font-bold">Alex</span>
            <span className="w-4 h-4 rounded-full bg-red-600 text-white flex items-center justify-center text-[9px] font-bold shrink-0">1</span>
          </div>
        </div>
      )}

      {topic.diagramType === 'message_tools' && (
        <div className="rounded-xl bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 p-3 space-y-2">
          <div className="flex items-center justify-between p-2 rounded-lg bg-neutral-100 dark:bg-neutral-900 text-[10px] font-bold">
            <span>Header Name → Profile Details | Functions Table</span>
            <span className="w-4 h-4 rounded-full bg-red-600 text-white flex items-center justify-center text-[9px]">2</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5 text-[10px] font-semibold text-center">
            <div className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-800">Date Divider</div>
            <div className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-800">Read / Sent</div>
            <div className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-800 flex items-center justify-center gap-1">
              <span>Wallpaper</span>
              <span className="w-3.5 h-3.5 rounded-full bg-red-600 text-white flex items-center justify-center text-[8px]">3</span>
            </div>
          </div>
        </div>
      )}

      {topic.diagramType === 'groups' && (
        <div className="rounded-xl bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 p-3 space-y-2">
          <div className="flex items-center justify-between p-2 rounded-lg border border-neutral-200 dark:border-neutral-800 text-[10px] font-bold">
            <span>Group Info → Active Discussion: PAUSED (Default)</span>
            <span className="px-2 py-0.5 rounded-full bg-neutral-300 dark:bg-neutral-700 text-[9px]">OFF → Tap to Start (2)</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-[10px] font-semibold">
            <div className="p-2 rounded-lg bg-purple-50 dark:bg-purple-950/30 text-purple-700 dark:text-purple-300 flex items-center justify-between">
              <span>Invite Code &amp; Members</span>
              <span className="w-4 h-4 rounded-full bg-red-600 text-white flex items-center justify-center text-[9px]">1</span>
            </div>
            <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 flex items-center justify-between">
              <span>Saved on Device</span>
              <span className="w-4 h-4 rounded-full bg-red-600 text-white flex items-center justify-center text-[9px]">3</span>
            </div>
          </div>
        </div>
      )}

      {topic.diagramType === 'auto_reply' && (
        <div className="rounded-xl bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 p-3 space-y-2">
          <div className="flex items-center justify-between p-2 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-[10px] font-bold">
            <span>Automated Replies (Paused by Default)</span>
            <span className="w-4 h-4 rounded-full bg-red-600 text-white flex items-center justify-center text-[9px]">1</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5 text-[10px] font-bold text-center">
            <div className="py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800">Friend</div>
            <div className="py-1.5 rounded-lg border border-[#0084fe] bg-blue-50 dark:bg-blue-950/40 text-[#0084fe]">Co-op (2)</div>
            <div className="py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800">Argument</div>
          </div>
        </div>
      )}

      {topic.diagramType === 'tiktok_profile' && (
        <div className="rounded-xl bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 p-3 space-y-2">
          <div className="flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800 pb-1.5 text-[11px] font-extrabold">
            <span>✎ Edit</span>
            <span>@handle 9+</span>
            <span className="flex items-center gap-1">👣 👤+ ☰ <span className="w-3.5 h-3.5 rounded-full bg-red-600 text-white flex items-center justify-center text-[8px]">3</span></span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {['Pinned · 179', 'Video · 506', 'Auto + Post'].map((tile, idx) => (
              <div key={tile} className="aspect-[3/4] rounded-lg bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-1 flex flex-col justify-between text-[9px] font-bold">
                <span className={idx === 0 ? 'bg-[#fe2c55] text-white px-1 rounded self-start' : 'text-neutral-500'}>
                  {idx === 0 ? 'Pinned' : `#${idx + 1}`}
                </span>
                <span>{tile}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {topic.diagramType === 'navbar' && (
        <div className="rounded-xl bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 p-3 space-y-2">
          <div className="grid grid-cols-2 gap-2 text-[10px] font-bold">
            <div className="p-2 rounded-lg border border-[#0084fe] bg-blue-50 dark:bg-blue-950/40 text-[#0084fe] text-center">
              Android Style (||| · □ · ‹) · 2
            </div>
            <div className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-800 text-center">
              iPhone Style (———) · 2
            </div>
          </div>
          <div className="p-2 rounded-lg bg-neutral-900 text-white/80 flex items-center justify-around text-[11px] font-bold">
            <span>||| Recents</span>
            <span>□ Home</span>
            <span>‹ Back</span>
          </div>
        </div>
      )}

      {topic.diagramType === 'generators' && (
        <div className="rounded-xl bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 p-3 space-y-2">
          <div className="grid grid-cols-2 gap-2 text-[10px] font-bold text-center">
            <div className="py-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
              Auto-Generate This App (1)
            </div>
            <div className="py-2 rounded-lg bg-purple-600 text-white">
              Generate All 8 Apps (2)
            </div>
          </div>
          <div className="flex items-center justify-between text-[10px] font-semibold text-neutral-500 px-1">
            <span className="flex items-center gap-1"><Coins className="w-3 h-3 text-amber-500" /> Credits &amp; Saved Workspace</span>
            <span className="w-4 h-4 rounded-full bg-red-600 text-white flex items-center justify-center text-[9px] font-bold">3</span>
          </div>
        </div>
      )}
    </div>
  );
};

export const HelpCenterModal: React.FC<HelpCenterModalProps> = ({
  onClose,
  isDarkMode = false,
  onOpenSmartCreator,
  onOpenAppSwitcher
}) => {
  const [view, setView] = useState<'home' | 'topics' | 'detail'>('home');
  const [selectedTopicId, setSelectedTopicId] = useState<string>(HELP_TOPICS[0].id);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<HelpCategory>('All');

  useDeviceBackHandler(
    view !== 'home',
    () => setView(view === 'detail' ? 'topics' : 'home'),
    BACK_PRIORITY.MODAL_INNER
  );

  const filteredTopics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return HELP_TOPICS.filter((t) => {
      const catOk = categoryFilter === 'All' || t.category === categoryFilter;
      if (!catOk) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.subtitle.toLowerCase().includes(q) ||
        t.steps.some((s) => s.title.toLowerCase().includes(q) || s.detail.toLowerCase().includes(q))
      );
    });
  }, [searchQuery, categoryFilter]);

  const activeTopic = useMemo(
    () => HELP_TOPICS.find((t) => t.id === selectedTopicId) || HELP_TOPICS[0],
    [selectedTopicId]
  );

  return (
    <div
      className="fixed inset-0 z-[115] flex items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-xs select-none overflow-y-auto overscroll-contain"
      onClick={onClose}
    >
      <div
        className={`relative w-full max-w-md max-h-[90dvh] flex flex-col overflow-hidden rounded-3xl shadow-2xl border ${
          isDarkMode
            ? 'bg-neutral-950 border-neutral-800 text-neutral-100'
            : 'bg-white border-neutral-200 text-neutral-900'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div
          className={`shrink-0 px-4 py-3.5 border-b flex items-center justify-between gap-2 ${
            isDarkMode ? 'border-neutral-800 bg-neutral-950' : 'border-neutral-100 bg-white'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {view !== 'home' && (
              <button
                type="button"
                onClick={() => setView(view === 'detail' ? 'topics' : 'home')}
                className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition ${
                  isDarkMode ? 'bg-neutral-900 hover:bg-neutral-800' : 'bg-neutral-100 hover:bg-neutral-200'
                }`}
                aria-label="Back"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div className="w-8 h-8 rounded-full bg-[#0084fe]/15 text-[#0084fe] flex items-center justify-center shrink-0">
              <HelpCircle className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold truncate">
                {view === 'home'
                  ? 'Help Center'
                  : view === 'topics'
                    ? 'How to Use · All Topics'
                    : activeTopic.category}
              </h2>
              <p className="text-[11px] text-neutral-500 truncate">
                {view === 'home'
                  ? 'Complete feature guide & visual walkthroughs'
                  : view === 'topics'
                    ? `${filteredTopics.length} interactive guides covering every app`
                    : activeTopic.readTime}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition ${
              isDarkMode ? 'bg-neutral-900 hover:bg-neutral-800 text-neutral-300' : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-600'
            }`}
            aria-label="Close Help"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-4 space-y-4">
          {view === 'home' && (
            <>
              <div
                className={`rounded-2xl p-5 border space-y-3 ${
                  isDarkMode
                    ? 'bg-neutral-900 border-neutral-800'
                    : 'bg-gradient-to-br from-blue-50/80 via-white to-indigo-50/60 border-blue-100'
                }`}
              >
                <div className="w-11 h-11 rounded-2xl bg-[#0084fe] text-white flex items-center justify-center shadow-sm">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold leading-snug">
                    Learn Every Feature Step-by-Step
                  </h3>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 leading-relaxed">
                    Explore visual screen directions for all 8 iPhone &amp; Android apps, Smart Conversation Creator, AI Copy Prompts (up to 2-month scripts), Photo-to-Text editing, Groups, Automated Replies, and Navigation customization.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setView('topics')}
                  className="w-full py-3 px-4 rounded-xl bg-[#0084fe] hover:bg-blue-600 text-white text-sm font-extrabold flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>How to Use</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Popular Topics Preview */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-neutral-500">
                    Quick Access Topics
                  </span>
                  <button
                    type="button"
                    onClick={() => setView('topics')}
                    className="text-xs font-bold text-[#0084fe] hover:underline cursor-pointer"
                  >
                    View all {HELP_TOPICS.length}
                  </button>
                </div>

                {HELP_TOPICS.slice(0, 4).map((topic) => (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => {
                      setSelectedTopicId(topic.id);
                      setView('detail');
                    }}
                    className={`w-full p-3 rounded-2xl border text-left flex items-center justify-between gap-3 transition cursor-pointer ${
                      isDarkMode
                        ? 'bg-neutral-900 border-neutral-800 hover:bg-neutral-800/80'
                        : 'bg-neutral-50 border-neutral-200 hover:bg-neutral-100'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0"
                        style={{ backgroundColor: topic.accentHex }}
                      >
                        {topic.icon}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{topic.title}</div>
                        <div className="text-[11px] text-neutral-500 truncate">
                          {topic.category} · {topic.readTime}
                        </div>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-neutral-400 shrink-0" />
                  </button>
                ))}
              </div>

              {(onOpenSmartCreator || onOpenAppSwitcher) && (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  {onOpenAppSwitcher && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenAppSwitcher();
                      }}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-bold cursor-pointer transition ${
                        isDarkMode
                          ? 'bg-neutral-900 border-neutral-800 hover:bg-neutral-800'
                          : 'bg-white border-neutral-200 hover:bg-neutral-50'
                      }`}
                    >
                      Open Switch Apps
                    </button>
                  )}
                  {onOpenSmartCreator && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenSmartCreator();
                      }}
                      className="py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer transition"
                    >
                      Open Smart Creator
                    </button>
                  )}
                </div>
              )}
            </>
          )}

          {view === 'topics' && (
            <>
              <div className="relative">
                <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search features (e.g., AI prompt, photo, Telegram, group)..."
                  className={`w-full pl-9 pr-3 py-2.5 rounded-xl border text-xs outline-none focus:ring-2 focus:ring-[#0084fe] ${
                    isDarkMode
                      ? 'bg-neutral-900 border-neutral-800 text-white'
                      : 'bg-neutral-50 border-neutral-200 text-neutral-900'
                  }`}
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                {CATEGORIES.map((cat) => {
                  const active = categoryFilter === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`shrink-0 whitespace-nowrap px-3 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                        active
                          ? 'bg-[#0084fe] text-white border-[#0084fe]'
                          : isDarkMode
                            ? 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white'
                            : 'bg-neutral-50 border-neutral-200 text-neutral-600 hover:text-neutral-900'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2">
                {filteredTopics.length === 0 ? (
                  <div className="py-8 text-center text-xs text-neutral-500">
                    No topics matched &ldquo;{searchQuery}&rdquo;. Try another keyword.
                  </div>
                ) : (
                  filteredTopics.map((topic, index) => (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => {
                        setSelectedTopicId(topic.id);
                        setView('detail');
                      }}
                      className={`w-full p-3.5 rounded-2xl border text-left flex items-start justify-between gap-3 transition cursor-pointer ${
                        isDarkMode
                          ? 'bg-neutral-900 border-neutral-800 hover:bg-neutral-800'
                          : 'bg-white border-neutral-200 hover:bg-neutral-50'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0 mt-0.5"
                          style={{ backgroundColor: topic.accentHex }}
                        >
                          {topic.icon}
                        </div>
                        <div className="min-w-0">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                            Topic {index + 1} · {topic.category}
                          </div>
                          <div className="text-xs font-extrabold leading-snug mt-0.5">
                            {topic.title}
                          </div>
                          <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5 line-clamp-2">
                            {topic.subtitle}
                          </div>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-neutral-400 shrink-0 mt-2" />
                    </button>
                  ))
                )}
              </div>
            </>
          )}

          {view === 'detail' && (
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div
                  className="w-10 h-10 rounded-2xl flex items-center justify-center text-white shrink-0"
                  style={{ backgroundColor: activeTopic.accentHex }}
                >
                  {activeTopic.icon}
                </div>
                <div>
                  <h3 className="text-base font-extrabold leading-snug">{activeTopic.title}</h3>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                    {activeTopic.subtitle}
                  </p>
                </div>
              </div>

              <HelpTopicDiagram topic={activeTopic} isDark={isDarkMode} />

              <div className="space-y-2.5">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-neutral-500">
                  Step-by-Step Instructions
                </div>
                {activeTopic.steps.map((step, idx) => (
                  <div
                    key={step.title}
                    className={`p-3 rounded-2xl border flex items-start gap-3 ${
                      isDarkMode
                        ? 'bg-neutral-900 border-neutral-800'
                        : 'bg-white border-neutral-200'
                    }`}
                  >
                    <span className="w-6 h-6 rounded-full bg-red-600 text-white text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold">{step.title}</div>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 leading-relaxed">
                        {step.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex items-start gap-2.5 text-xs">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Pro Tip: </span>
                  <span className="text-neutral-600 dark:text-neutral-300">{activeTopic.proTip}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setView('topics')}
                className={`w-full py-2.5 rounded-xl border text-xs font-bold cursor-pointer transition ${
                  isDarkMode
                    ? 'bg-neutral-900 border-neutral-800 hover:bg-neutral-800'
                    : 'bg-neutral-50 border-neutral-200 hover:bg-neutral-100'
                }`}
              >
                Browse All Help Topics
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
