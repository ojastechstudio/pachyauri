import { revalidatePath, revalidateTag } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { getServerApiBase, getSiteUrl } from '@/lib/api';

const INDEXNOW_KEY = 'pachhyauri-indexnow-2026';

function notifyIndexNow() {
  const siteUrl = getSiteUrl();
  if (!siteUrl.startsWith('https://') || siteUrl.includes('localhost')) {
    return;
  }
  let host: string;
  try {
    host = new URL(siteUrl).host;
  } catch {
    return;
  }

  fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      host,
      key: INDEXNOW_KEY,
      keyLocation: `${siteUrl}/${INDEXNOW_KEY}.txt`,
      urlList: [
        `${siteUrl}/`,
        `${siteUrl}/collections`,
        `${siteUrl}/products`,
      ],
    }),
  }).catch(() => undefined);
}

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
  notifyIndexNow();

  return NextResponse.json({ revalidated: true, timestamp: Date.now() });
}
