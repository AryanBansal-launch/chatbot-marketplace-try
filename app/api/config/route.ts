import { NextResponse } from 'next/server'
import vectorStore from '@/lib/vectorStore'

export async function GET() {
  const stats = vectorStore.getStats()
  
  return NextResponse.json({
    gemini: {
      configured: !!process.env.GEMINI_API_KEY
    },
    vectorStore: stats
  })
}

