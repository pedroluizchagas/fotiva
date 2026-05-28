import { NextResponse } from 'next/server';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

/**
 * Health check. Usado por uptime monitors e pelo cron de manter
 * a função quente em horários de pico.
 */
export async function GET() {
  return NextResponse.json({
    status: 'ok',
    version: '0.1.0',
    time: new Date().toISOString(),
  });
}
