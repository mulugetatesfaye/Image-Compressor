'use client';

import { useEffect, useState } from 'react';
import { NetworkStatus } from '@/types';

interface NetworkInformation extends EventTarget {
  effectiveType?: '4g' | '3g' | '2g' | 'slow-2g';
  downlink?: number;
  rtt?: number;
  saveData?: boolean;
  addEventListener(type: 'change', listener: () => void): void;
  removeEventListener(type: 'change', listener: () => void): void;
}

interface NavigatorWithConnection extends Navigator {
  connection?: NetworkInformation;
  mozConnection?: NetworkInformation;
  webkitConnection?: NetworkInformation;
}

export function useNetworkStatus(): NetworkStatus {
  const [status, setStatus] = useState<NetworkStatus>({
    effectiveType: '4g',
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const nav = navigator as NavigatorWithConnection;
    const connection = nav.connection || nav.mozConnection || nav.webkitConnection;

    if (connection) {
      const updateStatus = () => {
        setStatus({
          effectiveType: connection.effectiveType || '4g',
          downlink: connection.downlink,
          rtt: connection.rtt,
          saveData: connection.saveData,
        });
      };

      updateStatus();
      connection.addEventListener('change', updateStatus);

      return () => {
        connection.removeEventListener('change', updateStatus);
      };
    }
  }, []);

  return status;
}

export function getSuggestedQuality(networkStatus: NetworkStatus): number {
  const { effectiveType, saveData } = networkStatus;

  if (saveData) return 60;

  switch (effectiveType) {
    case 'slow-2g':
    case '2g':
      return 50;
    case '3g':
      return 70;
    case '4g':
    default:
      return 80;
  }
}