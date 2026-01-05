import { Workbox } from 'workbox-window';

export function registerSW() {
  if ('serviceWorker' in navigator) {
    const wb = new Workbox('/sw.js');

    wb.addEventListener('installed', (event) => {
      if (event.isUpdate) {
        console.log('Service Worker updated');
      } else {
        console.log('Service Worker installed');
      }
    });

    wb.addEventListener('activated', (event) => {
      console.log('Service Worker activated');
    });

    wb.register();
  }
}

