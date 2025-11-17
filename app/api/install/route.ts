import { NextRequest, NextResponse } from 'next/server'
import contentstackSync from '@/lib/contentstackSync'

export async function POST(request: NextRequest) {
  console.log('📦 App installation initiated')
  
  try {
    const body = await request.json()
    
    // Handle both direct format and Contentstack config format
    const config = body.config || body
    const { 
      api_key,
      contentstack_stack_api_key,
      delivery_token,
      contentstack_delivery_token,
      environment = 'production',
      contentstack_environment,
      region = 'US',
      contentstack_region,
      gemini_api_key
    } = config

    // Support both naming conventions
    const stackApiKey = api_key || contentstack_stack_api_key
    const deliveryTokenValue = delivery_token || contentstack_delivery_token
    const envValue = contentstack_environment || environment
    const regionValue = contentstack_region || region

    if (!stackApiKey || !deliveryTokenValue) {
      return NextResponse.json({ 
        status: 'error', 
        message: 'Missing required credentials: api_key and delivery_token' 
      }, { status: 400 })
    }

    // Store Gemini API key if provided (for later use)
    if (gemini_api_key) {
      console.log('✅ Gemini API key received during installation')
      // In production, store this in a database or secure storage
      process.env.GEMINI_API_KEY = gemini_api_key
    }

    // Initialize Contentstack sync with credentials
    contentstackSync.initialize({
      apiKey: stackApiKey,
      deliveryToken: deliveryTokenValue,
      environment: envValue,
      region: regionValue
    })

    // Note: In production with Next.js, you'd want to store these in a database
    // For now, they're stored in the contentstackSync instance
    console.log('✅ Contentstack credentials configured')

    // Automatically trigger initial sync if Gemini API key is available
    let syncResult = null
    const GEMINI_API_KEY = gemini_api_key || process.env.GEMINI_API_KEY
    
    if (GEMINI_API_KEY) {
      try {
        console.log('🔄 Starting automatic initial sync...')
        syncResult = await contentstackSync.performInitialSync(GEMINI_API_KEY)
        console.log('✅ Automatic sync completed:', syncResult)
      } catch (syncError: any) {
        console.error('⚠️ Automatic sync failed:', syncError.message)
        // Don't fail installation if sync fails
      }
    }

    return NextResponse.json({ 
      status: 'ok', 
      message: syncResult 
        ? `App installed successfully. Synced ${syncResult.indexed} documents from your stack.`
        : 'App installed successfully. Use /api/sync to perform initial content sync.',
      sync: syncResult
    })

  } catch (error: any) {
    console.error('Installation error:', error)
    return NextResponse.json({ 
      status: 'error', 
      message: error.message 
    }, { status: 500 })
  }
}

