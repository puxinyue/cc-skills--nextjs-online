import { NextRequest, NextResponse } from 'next/server';
import { auth } from 'app/auth';

function isAllowedVideoUrl(url: URL): boolean {
  if (url.protocol !== 'https:') return false;
  const host = url.hostname.toLowerCase();
  if (host.endsWith('.aiquickdraw.com') || host === 'aiquickdraw.com') return true;
  if (host.endsWith('.kie.ai') || host === 'kie.ai') return true;
  return false;
}

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const rawUrl = searchParams.get('url') || '';
    const filename = (searchParams.get('filename') || 'video.mp4').replace(/[^\w.\-()+ ]/g, '_');

    let target: URL;
    try {
      target = new URL(rawUrl);
    } catch {
      return NextResponse.json({ error: 'Invalid url' }, { status: 400 });
    }

    if (!isAllowedVideoUrl(target)) {
      return NextResponse.json({ error: 'URL not allowed' }, { status: 400 });
    }

    const upstream = await fetch(target, { method: 'GET' });
    if (!upstream.ok) {
      const text = await upstream.text().catch(() => '');
      return NextResponse.json(
        { error: `Upstream download failed: HTTP ${upstream.status} ${text}` },
        { status: 502 }
      );
    }

    const contentType = upstream.headers.get('content-type') || 'application/octet-stream';

    return new NextResponse(upstream.body, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('Download error:', error);
    const message = error instanceof Error ? error.message : 'Download failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
