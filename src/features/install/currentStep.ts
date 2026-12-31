import { Platform } from 'react-native';

import { installStep, type InstallStep } from './installStep';

const isStandalone = (): boolean =>
  Platform.OS === 'web' && window.matchMedia('(display-mode: standalone)').matches;

export const currentStep = (): InstallStep =>
  Platform.OS === 'web'
    ? installStep({
        userAgent: navigator.userAgent,
        standalone: isStandalone(),
        development: __DEV__,
      })
    : 'none';
