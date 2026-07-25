import type { HeartbeatMessage } from 'shared-types';

import { resetHeartbeatTimer } from '../heartbeat';
import { supabase } from '../supabase';

/**
 * Handle heartbeat message dari device.
 * - Reset timeout timer
 * - Update last_seen di database
 */
export async function onHeartbeat(message: HeartbeatMessage): Promise<void> {
  const { deviceId } = message;

  // Reset heartbeat timer (mencegah timeout)
  resetHeartbeatTimer(deviceId);

  // Update last_seen di database
  await supabase
    .from('devices')
    .update({ last_seen: new Date().toISOString() })
    .eq('id', deviceId);
}
