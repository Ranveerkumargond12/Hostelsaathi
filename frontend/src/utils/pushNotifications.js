import api from '../services/api';

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function isPushSupported() {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export async function subscribeBrowserPush() {
  if (!isPushSupported()) {
    throw new Error('Browser push notifications are not supported in this browser.');
  }

  // Only called after explicit user interaction
  const permission = await window.Notification.requestPermission();
  if (permission !== 'granted') {
    throw new Error('Browser notification permission was not granted.');
  }

  const cfgRes = await api.get('/notifications/push-config.php');
  const vapidKey = cfgRes.data?.vapid_public_key;
  if (!cfgRes.data?.push_enabled || !vapidKey) {
    throw new Error('Server VAPID push keys are not configured yet.');
  }

  const registration = await navigator.serviceWorker.register('/sw.js');
  await navigator.serviceWorker.ready;

  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapidKey),
    });
  }

  const json = subscription.toJSON();
  await api.post('/notifications/push-subscribe.php', json);
  return subscription;
}

export async function unsubscribeBrowserPush() {
  if (!isPushSupported()) return;
  const registration = await navigator.serviceWorker.getRegistration('/sw.js');
  const subscription = registration ? await registration.pushManager.getSubscription() : null;
  const endpoint = subscription?.endpoint || '';
  if (subscription) {
    await subscription.unsubscribe();
  }
  await api.post('/notifications/push-unsubscribe.php', { endpoint });
}
