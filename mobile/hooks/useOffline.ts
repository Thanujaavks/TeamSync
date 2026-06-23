import { useState, useEffect, useCallback } from 'react';
import * as Network from 'expo-network';

export function useOffline() {
  const [isOffline, setIsOffline] = useState(false);

  const checkConnectivity = useCallback(async () => {
    try {
      const state = await Network.getNetworkStateAsync();
      setIsOffline(!state.isConnected || state.isInternetReachable === false);
    } catch {
      setIsOffline(false);
    }
  }, []);

  useEffect(() => {
    checkConnectivity();
    const interval = setInterval(checkConnectivity, 5000);
    return () => clearInterval(interval);
  }, [checkConnectivity]);

  return { isOffline, recheckConnectivity: checkConnectivity };
}
