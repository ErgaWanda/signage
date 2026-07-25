const API_BASE_URL = 'http://localhost:3000';

interface PlaylistResponse {
  success: boolean;
  data: {
    playlistId: string;
    items: Array<{
      id: string;
      content_id: string;
      urutan: number;
      content: {
        id: string;
        judul: string;
        tipe: string;
        payload_url: string;
      };
    }>;
  };
}

/**
 * Fetch initial playlist for a device from the REST API.
 * Note: This is called without auth since device clients don't have JWT tokens.
 * In production, you'd use a device API key or similar mechanism.
 */
export async function fetchPlaylist(deviceId: string): Promise<PlaylistResponse['data'] | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/playlists/${deviceId}`);
    if (!res.ok) return null;
    const data: PlaylistResponse = await res.json();
    if (data.success) {
      return data.data;
    }
    return null;
  } catch (err) {
    console.error('[API] Failed to fetch playlist:', err);
    return null;
  }
}
