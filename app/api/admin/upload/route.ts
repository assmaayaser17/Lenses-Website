import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { MAX_UPLOAD, saveImage } from '@/lib/uploads';

export async function POST(req: Request) {
  if (!(await getSession())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const form = await req.formData().catch(() => null);
  const file = form?.get('file');
  if (!(file instanceof File)) return NextResponse.json({ error: 'No file' }, { status: 400 });
  if (file.size > MAX_UPLOAD) return NextResponse.json({ error: 'Image is larger than 6 MB' }, { status: 413 });
  const url = await saveImage(Buffer.from(await file.arrayBuffer()));
  if (!url) return NextResponse.json({ error: 'Please upload a JPG, PNG or WebP image' }, { status: 415 });
  return NextResponse.json({ url });
}
