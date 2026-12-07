import { App } from '@capacitor/app';

export function bindHardwareBackButton(onRootExit: () => void) {
  App.addListener('backButton', ({ canGoBack }) => {
    if (canGoBack) {
      window.history.back();
    } else {
      onRootExit();
    }
  });
}
