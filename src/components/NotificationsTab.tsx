import React from 'react';
import { NotificationItem } from '../types';
import { Avatar } from './Avatar';
import { CheckCheck } from 'lucide-react';

interface NotificationsTabProps {
  notifications: NotificationItem[];
  onMarkAllAsRead: () => void;
  onSelectNotification: (item: NotificationItem) => void;
}

export const NotificationsTab: React.FC<NotificationsTabProps> = ({
  notifications,
  onMarkAllAsRead,
  onSelectNotification
}) => {
  return (
    <div className="flex-1 flex flex-col h-full overflow-y-auto no-scrollbar p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-extrabold text-neutral-900 dark:text-white">
          Notifications
        </h2>
        <button
          onClick={onMarkAllAsRead}
          className="text-xs font-semibold text-[#0084fe] hover:underline flex items-center gap-1"
        >
          <CheckCheck className="w-4 h-4" />
          Mark all read
        </button>
      </div>

      <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
        {notifications.map((item) => (
          <div
            key={item.id}
            onClick={() => onSelectNotification(item)}
            className={`flex items-start gap-3 py-3 px-2 rounded-xl cursor-pointer transition ${
              !item.read
                ? 'bg-blue-50/50 dark:bg-blue-950/20'
                : 'hover:bg-neutral-50 dark:hover:bg-neutral-800/50'
            }`}
          >
            <div className="relative">
              <Avatar src={item.avatar} name={item.userName} size="md" />
              {!item.read && (
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-[#0084fe] rounded-full border-2 border-white dark:border-neutral-900" />
              )}
            </div>

            <div className="flex-1 min-w-0 text-xs">
              <p className="text-neutral-900 dark:text-neutral-100 leading-snug">
                <strong className="font-semibold">{item.userName}</strong>{' '}
                {item.actionText}
              </p>
              <span className="text-[11px] text-neutral-400 mt-1 block">
                {item.time}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
