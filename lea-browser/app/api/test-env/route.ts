import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    braveKeyPresent: !!process.env.BRAVE_API_KEY,
    serpKeyPresent: !!process.env.SERP_API_KEY,
    braveKeyPreview: process.env.BRAVE_API_KEY?.substring(0, 10) + '...',
    serpKeyPreview: process.env.SERP_API_KEY?.substring(0, 10) + '...',
  });
}

