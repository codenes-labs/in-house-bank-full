import { useCallback, useEffect, useState } from 'react';
import {
  decideInstallNotice,
  detectInstallPlatform,
  parseDismissedAt,
  type InstallNoticeKind,
} from '../domain/pwa/install-notice';

const DISMISSED_STORAGE_KEY = 'in-house-bank.installNoticeDismissedAt';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function isStandalone(): boolean {
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return iosStandalone || window.matchMedia('(display-mode: standalone)').matches;
}

function readDismissedAt(): number | null {
  try {
    return parseDismissedAt(localStorage.getItem(DISMISSED_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function useInstallNotice(): {
  kind: InstallNoticeKind;
  installing: boolean;
  install: () => void;
  dismiss: () => void;
} {
  const [installing, setInstalling] = useState(false);
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [standalone, setStandalone] = useState(() => isStandalone());
  const [dismissedAtMs, setDismissedAtMs] = useState<number | null>(() => readDismissedAt());
  const [mountedAtMs] = useState(() => Date.now());
  const [platform] = useState(() => detectInstallPlatform(navigator.userAgent, navigator.maxTouchPoints));

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setPromptEvent(null);
      setStandalone(true);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const dismiss = useCallback(() => {
    const now = Date.now();
    setDismissedAtMs(now);
    try {
      localStorage.setItem(DISMISSED_STORAGE_KEY, String(now));
    } catch {
      // Sem armazenamento: a dispensa vale só até recarregar.
    }
  }, []);

  const install = useCallback(() => {
    if (!promptEvent || installing) {
      return;
    }
    const event = promptEvent;
    setInstalling(true);
    void event
      .prompt()
      .then(() => event.userChoice)
      .then((choice) => {
        if (choice.outcome === 'dismissed') {
          dismiss();
        }
      })
      .catch(() => undefined)
      .finally(() => {
        setPromptEvent(null);
        setInstalling(false);
      });
  }, [dismiss, installing, promptEvent]);

  const kind = decideInstallNotice({
    standalone,
    platform,
    installPromptAvailable: promptEvent !== null,
    dismissedAtMs,
    nowMs: Math.max(mountedAtMs, dismissedAtMs ?? 0),
  });
  return { kind, installing, install, dismiss };
}
