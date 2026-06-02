import { registerSW } from 'virtual:pwa-register';

export function registerAppServiceWorker() {
  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      void updateSW(true);
    },
    onOfflineReady() {
      console.info('PWA assets are ready for offline use.');
    },
    onRegisterError(error) {
      console.error('Service worker registration failed', error);
    }
  });

  return updateSW;
}
