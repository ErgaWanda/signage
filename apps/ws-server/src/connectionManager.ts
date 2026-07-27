import WebSocket from 'ws';

/**
 * ConnectionManager — mengelola mapping antara device ID dan socket,
 * serta tracking dashboard observer sockets.
 */
class ConnectionManager {
  // Map device_id -> WebSocket
  private deviceSockets: Map<string, WebSocket> = new Map();

  // Map WebSocket -> device_id (reverse lookup)
  private socketToDevice: Map<WebSocket, string> = new Map();

  // Set of dashboard observer sockets
  private dashboardSockets: Set<WebSocket> = new Set();

  // Temporarily blocked devices (disconnected by admin)
  private blockedDevices: Map<string, number> = new Map();

  /**
   * Temporarily block a device ID from re-registering
   */
  blockDevice(deviceId: string, durationMs = 15000): void {
    this.blockedDevices.set(deviceId, Date.now() + durationMs);
    console.log(`[ConnectionManager] Device ${deviceId} blocked from re-registering for ${durationMs}ms`);
  }

  /**
   * Check if a device ID is currently blocked
   */
  isDeviceBlocked(deviceId: string): boolean {
    const expiresAt = this.blockedDevices.get(deviceId);
    if (!expiresAt) return false;
    if (Date.now() > expiresAt) {
      this.blockedDevices.delete(deviceId);
      return false;
    }
    return true;
  }

  /**
   * Register a device connection
   */
  registerDevice(deviceId: string, socket: WebSocket): void {
    // Jika device sedang di-block karena disconnect admin, jangan di-register
    if (this.isDeviceBlocked(deviceId)) {
      console.warn(`[ConnectionManager] Rejected registration for blocked device: ${deviceId}`);
      return;
    }

    // Jika device sudah terdaftar dengan socket lain, hapus yang lama
    const existingSocket = this.deviceSockets.get(deviceId);
    if (existingSocket && existingSocket !== socket) {
      this.socketToDevice.delete(existingSocket);
      try {
        existingSocket.close();
      } catch {
        // Socket mungkin sudah closed
      }
    }

    this.deviceSockets.set(deviceId, socket);
    this.socketToDevice.set(socket, deviceId);
    console.log(`[ConnectionManager] Device registered: ${deviceId} (total: ${this.deviceSockets.size})`);
  }

  /**
   * Remove a device connection
   */
  removeDevice(deviceId: string): void {
    const socket = this.deviceSockets.get(deviceId);
    if (socket) {
      this.socketToDevice.delete(socket);
    }
    this.deviceSockets.delete(deviceId);
    console.log(`[ConnectionManager] Device removed: ${deviceId} (total: ${this.deviceSockets.size})`);
  }

  /**
   * Get socket for a specific device
   */
  getDeviceSocket(deviceId: string): WebSocket | undefined {
    return this.deviceSockets.get(deviceId);
  }

  /**
   * Get device ID from a socket (reverse lookup)
   */
  getDeviceId(socket: WebSocket): string | undefined {
    return this.socketToDevice.get(socket);
  }

  /**
   * Add a dashboard observer socket
   */
  addDashboard(socket: WebSocket): void {
    this.dashboardSockets.add(socket);
    console.log(`[ConnectionManager] Dashboard connected (total: ${this.dashboardSockets.size})`);
  }

  /**
   * Remove a dashboard observer socket
   */
  removeDashboard(socket: WebSocket): void {
    this.dashboardSockets.delete(socket);
    console.log(`[ConnectionManager] Dashboard disconnected (total: ${this.dashboardSockets.size})`);
  }

  /**
   * Get all dashboard sockets for broadcasting
   */
  getDashboardSockets(): Set<WebSocket> {
    return this.dashboardSockets;
  }

  /**
   * Remove a socket (auto-detect if device or dashboard)
   */
  removeSocket(socket: WebSocket): string | undefined {
    // Check if it's a device socket
    const deviceId = this.socketToDevice.get(socket);
    if (deviceId) {
      this.removeDevice(deviceId);
      return deviceId;
    }

    // Check if it's a dashboard socket
    this.removeDashboard(socket);
    return undefined;
  }

  /**
   * Check if a socket is a dashboard observer
   */
  isDashboard(socket: WebSocket): boolean {
    return this.dashboardSockets.has(socket);
  }

  /**
   * Get all connected device IDs
   */
  getConnectedDeviceIds(): string[] {
    return Array.from(this.deviceSockets.keys());
  }
}

// Singleton instance
export const connectionManager = new ConnectionManager();
