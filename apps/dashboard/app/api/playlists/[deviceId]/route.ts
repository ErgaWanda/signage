import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { requireAuth } from '@/lib/auth-middleware';

/**
 * GET /api/playlists/:deviceId
 * Get playlist items for a device, ordered by urutan
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ deviceId: string }> }
) {
  const auth = await requireAuth();
  if ('error' in auth) return auth.error;

  const { deviceId } = await params;

  // Get or create playlist for this device
  let { data: playlist } = await supabase
    .from('playlists')
    .select('id')
    .eq('device_id', deviceId)
    .single();

  if (!playlist) {
    // Auto-create playlist if doesn't exist
    const { data: newPlaylist, error: createError } = await supabase
      .from('playlists')
      .insert({ device_id: deviceId })
      .select('id')
      .single();

    if (createError || !newPlaylist) {
      return NextResponse.json(
        { success: false, error: 'Failed to create playlist' },
        { status: 500 }
      );
    }
    playlist = newPlaylist;
  }

  // Get items with joined content
  const { data: items, error } = await supabase
    .from('playlist_items')
    .select('*, content:contents(*)')
    .eq('playlist_id', playlist.id)
    .order('urutan', { ascending: true });

  if (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({
    success: true,
    data: { playlistId: playlist.id, items: items || [] },
  });
}

/**
 * POST /api/playlists/:deviceId
 * Attach content to device's playlist
 * Body: { content_id, urutan }
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ deviceId: string }> }
) {
  const auth = await requireAuth();
  if ('error' in auth) return auth.error;

  const { deviceId } = await params;

  try {
    const { content_id, urutan, durasi_detik } = await request.json();

    if (!content_id) {
      return NextResponse.json(
        { success: false, error: 'content_id is required' },
        { status: 400 }
      );
    }

    // Get or create playlist
    let { data: playlist } = await supabase
      .from('playlists')
      .select('id')
      .eq('device_id', deviceId)
      .single();

    if (!playlist) {
      const { data: newPlaylist, error: createError } = await supabase
        .from('playlists')
        .insert({ device_id: deviceId })
        .select('id')
        .single();

      if (createError || !newPlaylist) {
        return NextResponse.json(
          { success: false, error: 'Failed to create playlist' },
          { status: 500 }
        );
      }
      playlist = newPlaylist;
    }

    // Get max urutan if not provided
    let finalUrutan = urutan;
    if (finalUrutan === undefined || finalUrutan === null) {
      const { data: maxItem } = await supabase
        .from('playlist_items')
        .select('urutan')
        .eq('playlist_id', playlist.id)
        .order('urutan', { ascending: false })
        .limit(1)
        .single();

      finalUrutan = (maxItem?.urutan ?? -1) + 1;
    }

    const { data, error } = await supabase
      .from('playlist_items')
      .insert({
        playlist_id: playlist.id,
        content_id,
        urutan: finalUrutan,
        durasi_detik: typeof durasi_detik === 'number' ? durasi_detik : 10,
      })
      .select('*, content:contents(*)')
      .single();

    if (error) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, data }, { status: 201 });
  } catch {
    return NextResponse.json(
      { success: false, error: 'Invalid request body' },
      { status: 400 }
    );
  }
}

/**
 * PUT /api/playlists/:deviceId
 * Reorder playlist items
 * Body: { items: [{ id, urutan }] }
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ deviceId: string }> }
) {
  const auth = await requireAuth();
  if ('error' in auth) return auth.error;

  const { deviceId } = await params;

  try {
    const { items } = await request.json();

    if (!items || !Array.isArray(items)) {
      return NextResponse.json(
        { success: false, error: 'items array is required' },
        { status: 400 }
      );
    }

    // Get or create playlist for this device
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
        { success: false, error: 'Playlist not found' },
        { status: 404 }
      );
    }

    // Update each item's urutan and durasi_detik
    const updates = items.map(
      (item: { id: string; urutan: number; durasi_detik?: number | string }) => {
        const payload: { urutan: number; durasi_detik?: number } = { urutan: item.urutan };
        const dur = Number(item.durasi_detik);
        if (!isNaN(dur) && dur > 0) {
          payload.durasi_detik = dur;
        }
        return supabase
          .from('playlist_items')
          .update(payload)
          .eq('id', item.id);
      }
    );

    const results = await Promise.all(updates);
    const firstError = results.find((r) => r.error);
    if (firstError && firstError.error) {
      console.error('[Playlist PUT Error]:', firstError.error);
      return NextResponse.json(
        { success: false, error: firstError.error.message },
        { status: 500 }
      );
    }

    // Re-fetch updated playlist items for this playlist
    const { data: updatedItems } = await supabase
      .from('playlist_items')
      .select('*, content:contents(*)')
      .eq('playlist_id', playlist.id)
      .order('urutan', { ascending: true });

    return NextResponse.json({ success: true, data: { items: updatedItems || [] } });
  } catch {
    return NextResponse.json(
      { success: false, error: 'Invalid request body' },
      { status: 400 }
    );
  }
}

/**
 * DELETE /api/playlists/:deviceId
 * Remove a playlist item
 * Query param: ?itemId=uuid
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ deviceId: string }> }
) {
  const auth = await requireAuth();
  if ('error' in auth) return auth.error;

  await params; // consume params

  const itemId = request.nextUrl.searchParams.get('itemId');

  if (!itemId) {
    return NextResponse.json(
      { success: false, error: 'itemId query parameter is required' },
      { status: 400 }
    );
  }

  const { error } = await supabase
    .from('playlist_items')
    .delete()
    .eq('id', itemId);

  if (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true, data: { id: itemId } });
}
