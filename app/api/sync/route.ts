import { NextRequest, NextResponse } from 'next/server'
import contentstackSync from '@/lib/contentstackSync'

export async function POST(request: NextRequest) {
  console.log('🔄 Manual sync requested')
  
  try {
    const GEMINI_API_KEY = process.env.GEMINI_API_KEY
    if (!GEMINI_API_KEY) {
      return NextResponse.json({ 
        status: 'error', 
        message: 'GEMINI_API_KEY not configured' 
      }, { status: 500 })
    }

    // Initialize with environment variables if available
    const stackApiKey = process.env.NEXT_PUBLIC_CONTENTSTACK_STACK_API_KEY
    const deliveryToken = process.env.NEXT_PUBLIC_CONTENTSTACK_DELIVERY_TOKEN
    const environment = process.env.NEXT_PUBLIC_CONTENTSTACK_ENVIRONMENT || 'production'
    const region = process.env.NEXT_PUBLIC_CONTENTSTACK_REGION || 'US'

    if (stackApiKey && deliveryToken) {
      contentstackSync.initializeManual({
        apiKey: stackApiKey,
        deliveryToken: deliveryToken,
        environment: environment,
        region: region
      })
    }

    // Perform sync
    const result = await contentstackSync.performInitialSync(GEMINI_API_KEY)
    
    return NextResponse.json({ 
      status: 'ok', 
      message: 'Sync completed',
      ...result
    })

  } catch (error: any) {
    console.error('Sync error:', error)
    return NextResponse.json({ 
      status: 'error', 
      message: error.message 
    }, { status: 500 })
  }
}

