import { NextRequest, NextResponse } from 'next/server'
import contentstackSync from '@/lib/contentstackSync'

export async function POST(request: NextRequest) {
  console.log('📦 App installation initiated')
  
  try {
    const { 
      api_key, 
      delivery_token, 
      environment = 'production',
      region = 'US'
    } = await request.json()

    if (!api_key || !delivery_token) {
      return NextResponse.json({ 
        status: 'error', 
        message: 'Missing required credentials: api_key and delivery_token' 
      }, { status: 400 })
    }

    // Initialize Contentstack sync with credentials
    contentstackSync.initialize({
      apiKey: api_key,
      deliveryToken: delivery_token,
      environment,
      region
    })

    // Note: In production with Next.js, you'd want to store these in a database
    // For now, they're stored in the contentstackSync instance
    console.log('✅ Contentstack credentials configured')

    return NextResponse.json({ 
      status: 'ok', 
      message: 'App installed successfully. Use /api/sync to perform initial content sync.' 
    })

  } catch (error: any) {
    console.error('Installation error:', error)
    return NextResponse.json({ 
      status: 'error', 
      message: error.message 
    }, { status: 500 })
  }
}

