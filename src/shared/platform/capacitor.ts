import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Keyboard, KeyboardResize } from '@capacitor/keyboard';
import { StatusBar, Style } from '@capacitor/status-bar';
import { defineCustomElements as definePwaElements } from '@ionic/pwa-elements/loader';
import { defineCustomElements as defineJeepSqlite } from 'jeep-sqlite/loader';

export async function bootstrapCapacitor() {
  console.log('Capacitor: Starting bootstrap...');
  
  definePwaElements(window);
  
  if (Capacitor.getPlatform() === 'web') {
    console.log('Capacitor: Web platform detected, initializing jeep-sqlite...');
    await defineJeepSqlite(window);
    
    // Tiny delay for custom element registry
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // Add jeep-sqlite if it doesn't exist
    if (!document.querySelector('jeep-sqlite')) {
      console.log('Capacitor: Adding <jeep-sqlite> to body...');
      const element = document.createElement('jeep-sqlite');
      document.body.appendChild(element);
    }
    
    // Wait for the component to be ready
    console.log('Capacitor: Waiting for jeep-sqlite to be defined...');
    await customElements.whenDefined('jeep-sqlite');
    console.log('Capacitor: jeep-sqlite is ready.');
  }

  if (Capacitor.isNativePlatform()) {
    console.log('Capacitor: Native platform detected...');
    try {
      await StatusBar.setStyle({ style: Style.Light });
      await StatusBar.setBackgroundColor({ color: '#0f204d' });
      await Keyboard.setResizeMode({ mode: KeyboardResize.Body });
      await App.addListener('backButton', ({ canGoBack }) => {
        if (!canGoBack) {
          void App.exitApp();
        }
      });
    } catch (e) {
      console.warn('Capacitor: Native plugin init failed (non-critical)', e);
    }
  }
  
  console.log('Capacitor: Bootstrap complete.');
}

export function getPlatformLabel() {
  return Capacitor.getPlatform();
}
