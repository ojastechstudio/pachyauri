import { revalidatePath, revalidateTag } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { getServerApiBase } from '@/lib/api';

export async function POST(request: NextRequest) {
  const authHeader = request.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const verifyRes = await fetch(`${getServerApiBase()}/auth/me`, {
      headers: { Authorization: authHeader, Accept: 'application/json' },
      cache: 'no-store',
    });
    if (!verifyRes.ok) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
  } catch {
    return NextResponse.json(
      { error: 'Unable to verify authorization' },
      { status: 502 },
    );
  }

  revalidateTag('storefront');
  revalidatePath('/', 'layout');

  return NextResponse.json({ revalidated: true, timestamp: Date.now() });
}
