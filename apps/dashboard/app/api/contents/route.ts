import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { requireAuth } from '@/lib/auth-middleware';

/**
 * GET /api/contents
 * List all content
 */
export async function GET() {
  const auth = await requireAuth();
  if ('error' in auth) return auth.error;

  const { data, error } = await supabase
    .from('contents')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true, data });
}

/**
 * POST /api/contents
 * Create new content. Supports multipart/form-data for file upload (image/video)
 * or JSON for url/text types.
 */
export async function POST(request: NextRequest) {
  const auth = await requireAuth();
  if ('error' in auth) return auth.error;

  try {
    const contentType = request.headers.get('content-type') || '';

    let judul: string;
    let tipe: string;
    let payload_url: string;

    if (contentType.includes('multipart/form-data')) {
      // File upload (image/video)
      const formData = await request.formData();
      judul = formData.get('judul') as string;
      tipe = formData.get('tipe') as string;
      const file = formData.get('file') as File | null;
      const urlValue = formData.get('payload_url') as string | null;

      if (!judul || !tipe) {
        return NextResponse.json(
          { success: false, error: 'judul and tipe are required' },
          { status: 400 }
        );
      }

      if ((tipe === 'image' || tipe === 'video') && file) {
        // Upload file to Supabase Storage
        const fileExt = file.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
        const filePath = `uploads/${fileName}`;

        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        const { error: uploadError } = await supabase.storage
          .from('content-files')
          .upload(filePath, buffer, {
            contentType: file.type,
            upsert: false,
          });

        if (uploadError) {
          console.error('[Storage Upload Error]:', uploadError);
          return NextResponse.json(
            { success: false, error: `Upload failed: ${uploadError.message}` },
            { status: 500 }
          );
        }

        // Get public URL
        const { data: urlData } = supabase.storage
          .from('content-files')
          .getPublicUrl(filePath);

        payload_url = urlData.publicUrl;
      } else if (tipe === 'url' || tipe === 'text') {
        payload_url = urlValue || '';
      } else {
        return NextResponse.json(
          { success: false, error: 'File is required for image/video type' },
          { status: 400 }
        );
      }
    } else {
      // JSON body (url/text)
      const body = await request.json();
      judul = body.judul;
      tipe = body.tipe;
      payload_url = body.payload_url;

      if (!judul || !tipe || !payload_url) {
        return NextResponse.json(
          { success: false, error: 'judul, tipe, and payload_url are required' },
          { status: 400 }
        );
      }
    }

    const { data, error } = await supabase
      .from('contents')
      .insert({ judul, tipe, payload_url })
      .select()
      .single();

    if (error) {
      console.error('[DB Insert Content Error]:', error);
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, data }, { status: 201 });
  } catch (err) {
    console.error('[Contents API Error]:', err);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
