import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';

const InquirySchema = z.object({
  name: z.string().trim().min(1).max(200),
  email: z.string().trim().email().max(200),
  type: z.string().trim().max(80).nullish(),
  budget: z.string().trim().max(40).nullish(),
  timeline: z.string().trim().max(40).nullish(),
  message: z.string().trim().max(5000).optional().default(''),
  website: z.string().max(0).optional().default(''),
});

type Inquiry = z.infer<typeof InquirySchema>;

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 5;
const buckets = new Map<string, { count: number; resetAt: number }>();

function clientIp(req: VercelRequest): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) return fwd.split(',')[0]!.trim();
  if (Array.isArray(fwd) && fwd.length > 0) return fwd[0]!.split(',')[0]!.trim();
  return req.socket?.remoteAddress ?? 'unknown';
}

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const bucket = buckets.get(ip);
  if (!bucket || bucket.resetAt < now) {
    buckets.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return false;
  }
  bucket.count += 1;
  return bucket.count > RATE_LIMIT_MAX;
}

function pruneBuckets(): void {
  const now = Date.now();
  for (const [ip, bucket] of buckets) {
    if (bucket.resetAt < now) buckets.delete(ip);
  }
}

async function sendViaResend(inquiry: Inquiry): Promise<{ ok: boolean; status: number }> {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.INQUIRY_TO_EMAIL ?? 'hello@viral-ventures-llc.com';
  const from =
    process.env.INQUIRY_FROM_EMAIL ?? 'Viral Ventures <inquiries@viral-ventures-llc.com>';

  if (!apiKey) {
    console.log('[inquiry] log-only mode (RESEND_API_KEY unset)', {
      ts: new Date().toISOString(),
      type: inquiry.type ?? null,
      budget: inquiry.budget ?? null,
      timeline: inquiry.timeline ?? null,
      has_message: inquiry.message.length > 0,
    });
    return { ok: true, status: 200 };
  }

  const body = [
    `Name: ${inquiry.name}`,
    `Email: ${inquiry.email}`,
    `Project type: ${inquiry.type ?? '—'}`,
    `Budget: ${inquiry.budget ?? '—'}`,
    `Timeline: ${inquiry.timeline ?? '—'}`,
    '',
    'Message:',
    inquiry.message || '(none)',
  ].join('\n');

  const resp = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      from,
      to,
      reply_to: inquiry.email,
      subject: `New inquiry from ${inquiry.name}`,
      text: body,
    }),
  });

  if (!resp.ok) {
    console.error('[inquiry] resend failed', { status: resp.status, statusText: resp.statusText });
  }
  return { ok: resp.ok, status: resp.status };
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method === 'OPTIONS') {
    res.setHeader('Allow', 'POST, OPTIONS');
    res.status(204).end();
    return;
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    res.status(405).json({ error: 'method_not_allowed' });
    return;
  }

  const ip = clientIp(req);
  if (rateLimited(ip)) {
    res.status(429).json({ error: 'rate_limited' });
    return;
  }
  if (buckets.size > 1000) pruneBuckets();

  const raw = req.body;
  const candidate = typeof raw === 'string' ? safeParse(raw) : raw;
  if (!candidate || typeof candidate !== 'object') {
    res.status(400).json({ error: 'invalid_body' });
    return;
  }

  const parsed = InquirySchema.safeParse(candidate);
  if (!parsed.success) {
    res.status(400).json({ error: 'validation_failed' });
    return;
  }

  if (parsed.data.website && parsed.data.website.length > 0) {
    res.status(200).end();
    return;
  }

  try {
    const result = await sendViaResend(parsed.data);
    if (!result.ok) {
      res.status(502).json({ error: 'send_failed' });
      return;
    }
    res.status(200).json({ ok: true });
  } catch (err) {
    console.error('[inquiry] handler error', {
      message: err instanceof Error ? err.message : 'unknown',
    });
    res.status(500).json({ error: 'internal_error' });
  }
}

function safeParse(s: string): unknown {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}
