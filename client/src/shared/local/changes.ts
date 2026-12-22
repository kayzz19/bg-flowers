import { useSyncExternalStore } from 'react';
import { isLocalMode } from '../config/dataMode';

const subscribers = new Set<() => void>();
let revision = 0;
let channel: BroadcastChannel | undefined;

function getChannel() {
  if (!channel && typeof BroadcastChannel !== 'undefined') {
    channel = new BroadcastChannel('bogorodskie-flowers-catalog');
    channel.onmessage = ({ data }) => {
      if (data === 'changed') notify();
    };
  }
  return channel;
}

function notify() {
  revision += 1;
  for (const subscriber of subscribers) subscriber();
}

function whenVisible() {
  if (!document.hidden) notify();
}

export function subscribeToLocalData(subscriber: () => void) {
  if (!isLocalMode) return () => undefined;
  getChannel();
  if (!subscribers.size) {
    window.addEventListener('focus', notify);
    document.addEventListener('visibilitychange', whenVisible);
  }
  subscribers.add(subscriber);
  return () => {
    subscribers.delete(subscriber);
    if (!subscribers.size) {
      window.removeEventListener('focus', notify);
      document.removeEventListener('visibilitychange', whenVisible);
    }
  };
}

export function publishLocalChange() {
  getChannel()?.postMessage('changed');
  notify();
}

const getRevision = () => revision;

export function useLocalDataRevision() {
  return useSyncExternalStore(subscribeToLocalData, getRevision);
}
