import { useEffect, useRef } from 'react';

export const BACK_PRIORITY = {
  APP_TAB: 10,
  CONVERSATION: 20,
  INBOX_SUBMODAL: 30,
  ROOT_MODAL: 40,
  MODAL_INNER: 50,
  CONFIRM_DIALOG: 60
} as const;

interface RegisteredBackHandler {
  id: number;
  priority: number;
  handler: () => boolean | void;
}

let nextHandlerId = 1;
const registeredHandlers: RegisteredBackHandler[] = [];

export function registerDeviceBackHandler(
  priority: number,
  handler: () => boolean | void
): () => void {
  const entry: RegisteredBackHandler = {
    id: nextHandlerId++,
    priority,
    handler
  };
  registeredHandlers.push(entry);
  return () => {
    const idx = registeredHandlers.findIndex((item) => item.id === entry.id);
    if (idx >= 0) {
      registeredHandlers.splice(idx, 1);
    }
  };
}

export function runTopDeviceBackHandler(): boolean {
  if (registeredHandlers.length === 0) return false;
  const sorted = [...registeredHandlers].sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    return b.id - a.id;
  });
  for (const entry of sorted) {
    try {
      const result = entry.handler();
      if (result !== false) {
        return true;
      }
    } catch {
      return true;
    }
  }
  return false;
}

export function useDeviceBackHandler(
  isActive: boolean,
  handler: () => boolean | void,
  priority: number = BACK_PRIORITY.MODAL_INNER
): void {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    if (!isActive) return;
    return registerDeviceBackHandler(priority, () => handlerRef.current());
  }, [isActive, priority]);
}
