import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { requireAuth } from '@/lib/auth-middleware';

/**
 * GET /api/contents/:id
 * Get a single content
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if ('error' in auth) return auth.error;

  const { id } = await params;

  const { data, error } = await supabase
    .from('contents')
    .select('*')
    .eq('id', id)
    .single();

  if (error || !data) {
    return NextResponse.json(
      { success: false, error: 'Content not found' },
      { status: 404 }
    );
  }

  return NextResponse.json({ success: true, data });
}

/**
 * PUT /api/contents/:id
 * Update content
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if ('error' in auth) return auth.error;

  const { id } = await params;

  try {
    const body = await request.json();
    const updateData: Record<string, string> = {};

    if (body.judul) updateData.judul = body.judul;
    if (body.tipe) updateData.tipe = body.tipe;
    if (body.payload_url) updateData.payload_url = body.payload_url;

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { success: false, error: 'No fields to update' },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from('contents')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, data });
  } catch {
    return NextResponse.json(
      { success: false, error: 'Invalid request body' },
      { status: 400 }
    );
  }
}

/**
 * DELETE /api/contents/:id
 * Delete content
 */
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if ('error' in auth) return auth.error;

  const { id } = await params;

  // Get content first to check if we need to delete from storage
  const { data: content } = await supabase
    .from('contents')
    .select('payload_url, tipe')
    .eq('id', id)
    .single();

  // Delete file from storage if it's image/video
  if (content && (content.tipe === 'image' || content.tipe === 'video')) {
    const url = content.payload_url;
    // Extract file path from Supabase URL
    const match = url.match(/content-files\/(.+)$/);
    if (match) {
      await supabase.storage.from('content-files').remove([match[1]]);
    }
  }

  const { error } = await supabase
    .from('contents')
    .delete()
    .eq('id', id);

  if (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true, data: { id } });
}
