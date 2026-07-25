import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { requireAuth } from '@/lib/auth-middleware';

/**
 * GET /api/devices
 * List all devices
 */
export async function GET() {
  const auth = await requireAuth();
  if ('error' in auth) return auth.error;

  const { data, error } = await supabase
    .from('devices')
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
 * POST /api/devices
 * Create a new device
 */
export async function POST(request: NextRequest) {
  const auth = await requireAuth();
  if ('error' in auth) return auth.error;

  try {
    const { nama, lokasi } = await request.json();

    if (!nama || !lokasi) {
      return NextResponse.json(
        { success: false, error: 'nama and lokasi are required' },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from('devices')
      .insert({ nama, lokasi })
      .select()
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
