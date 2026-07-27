import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { requireAuth } from '@/lib/auth-middleware';

const WS_SERVER_URL = process.env.WS_SERVER_URL || 'http://localhost:4001';

/**
 * POST /api/devices/:id/push
 * Push content or playlist to a device via WebSocket server.
 * Body: { content_id: string } atau { playlist: true }
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if ('error' in auth) return auth.error;

  const { id: deviceId } = await params;

  try {
    const body = await request.json();

    // Verify device exists
    const { data: device, error: deviceError } = await supabase
      .from('devices')
      .select('id')
      .eq('id', deviceId)
      .single();

    if (deviceError || !device) {
      return NextResponse.json(
        { success: false, error: 'Device not found' },
        { status: 404 }
      );
    }

    let pushPayload: Record<string, unknown> = { deviceId };

    if (body.disconnect) {
      pushPayload.disconnect = true;
    } else if (body.content_id) {
      // Push single content
      const { data: content, error: contentError } = await supabase
        .from('contents')
        .select('*')
        .eq('id', body.content_id)
        .single();

      if (contentError || !content) {
        return NextResponse.json(
          { success: false, error: 'Content not found' },
          { status: 404 }
        );
      }

      pushPayload.content = {
        id: content.id,
        tipe: content.tipe,
        payload_url: content.payload_url,
        judul: content.judul,
      };
    } else if (body.playlist) {
      // Push entire playlist (auto-create playlist row if missing)
      let { data: playlist } = await supabase
        .from('playlists')
        .select('id')
        .eq('device_id', deviceId)
        .single();

      if (!playlist) {
        const { data: newPlaylist } = await supabase
          .from('playlists')
          .insert({ device_id: deviceId })
          .select('id')
          .single();
        playlist = newPlaylist;
      }

      if (!playlist) {
        return NextResponse.json(
          { success: false, error: 'No playlist found for this device' },
          { status: 404 }
        );
      }

      const { data: items } = await supabase
        .from('playlist_items')
        .select('*, content:contents(*)')
        .eq('playlist_id', playlist.id)
        .order('urutan', { ascending: true });

      if (!items || items.length === 0) {
        return NextResponse.json(
          { success: false, error: 'Playlist is empty' },
          { status: 400 }
        );
      }

      pushPayload.playlistItems = items.map((item: Record<string, unknown>) => {
        const content = item.content as Record<string, unknown>;
        return {
          id: content.id,
          tipe: content.tipe,
          payload_url: content.payload_url,
          judul: content.judul,
          urutan: item.urutan,
          durasi_detik: (item.durasi_detik as number) || 10,
        };
      });
    } else {
      return NextResponse.json(
        { success: false, error: 'Either content_id, playlist: true, or disconnect: true is required' },
        { status: 400 }
      );
    }

    // Forward to WS server internal API
    const wsResponse = await fetch(`${WS_SERVER_URL}/internal/push`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(pushPayload),
    });

    const wsResult = await wsResponse.json();

    if (!wsResponse.ok) {
      return NextResponse.json(
        { success: false, error: wsResult.error || 'Failed to push to device' },
        { status: wsResponse.status }
      );
    }

    return NextResponse.json({ success: true, data: wsResult });
  } catch {
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
