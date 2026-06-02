import type { PermissionStatusInfo } from '../../types/domain';

export async function checkPermissionStatus(): Promise<PermissionStatusInfo> {
  const ua = navigator.userAgent;
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/.test(ua);
  const standaloneMode =
    window.matchMedia('(display-mode: standalone)').matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
  const pushSupported = 'serviceWorker' in navigator && 'PushManager' in window;
  const notificationPermission: PermissionStatusInfo['notificationPermission'] =
    'Notification' in window ? Notification.permission : 'unsupported';

  let canReceivePush = pushSupported && notificationPermission === 'granted';
  if (isIOS && !standaloneMode) {
    canReceivePush = false;
  }

  return {
    deviceType: isIOS ? 'ios' : isAndroid ? 'android' : 'desktop',
    standaloneMode,
    notificationPermission,
    pushSupported,
    canReceivePush
  };
}

export async function requestNotificationPermission(): Promise<PermissionStatusInfo> {
  if (!('Notification' in window)) {
    return checkPermissionStatus();
  }

  if (Notification.permission === 'default') {
    await Notification.requestPermission();
  }

  return checkPermissionStatus();
}
