import { useEffect, useState } from 'react';
import type { PermissionStatusInfo } from '../types/domain';
import { checkPermissionStatus } from '../services/notifications/permission';

export function usePermissionStatus() {
  const [status, setStatus] = useState<PermissionStatusInfo | null>(null);

  useEffect(() => {
    let mounted = true;

    void checkPermissionStatus().then((next) => {
      if (mounted) setStatus(next);
    });

    return () => {
      mounted = false;
    };
  }, []);

  return status;
}
