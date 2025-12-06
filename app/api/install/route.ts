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
      gemini_api_key,
      // Upstash Vector config
      upstash_vector_url,
      upstash_vector_token,
      // Chatbot customization config
      chatbot_name,
      chatbot_system_prompt,
      response_style,
      response_length,
      show_sources
    } = config

    // Support both naming conventions and fall back to environment variables
    const stackApiKey = api_key || contentstack_stack_api_key || process.env.NEXT_PUBLIC_CONTENTSTACK_STACK_API_KEY
    const deliveryTokenValue = delivery_token || contentstack_delivery_token || process.env.NEXT_PUBLIC_CONTENTSTACK_DELIVERY_TOKEN
    const envValue = contentstack_environment || environment || process.env.NEXT_PUBLIC_CONTENTSTACK_ENVIRONMENT || 'production'
    const regionValue = contentstack_region || region || process.env.NEXT_PUBLIC_CONTENTSTACK_REGION || 'US'

    if (!stackApiKey || !deliveryTokenValue) {
      return NextResponse.json({ 
        status: 'error', 
        message: 'Missing required credentials: api_key and delivery_token' 
      }, { status: 400 })
    }

    // Store Gemini API key if provided (for later use)
    if (gemini_api_key) {
      console.log('✅ Gemini API key received during installation')
      process.env.GEMINI_API_KEY = gemini_api_key
    }

    // Store Upstash Vector credentials if provided
    if (upstash_vector_url) {
      console.log('✅ Upstash Vector URL received during installation')
      process.env.UPSTASH_VECTOR_REST_URL = upstash_vector_url
    }
    if (upstash_vector_token) {
      console.log('✅ Upstash Vector Token received during installation')
      process.env.UPSTASH_VECTOR_REST_TOKEN = upstash_vector_token
    }

    // Store chatbot customization settings
    if (chatbot_name) {
      process.env.CHATBOT_NAME = chatbot_name
      console.log(`✅ Chatbot name set to: ${chatbot_name}`)
    }
    if (chatbot_system_prompt) {
      process.env.CHATBOT_SYSTEM_PROMPT = chatbot_system_prompt
      console.log('✅ Custom system prompt configured')
    }
    if (response_style) {
      process.env.CHATBOT_RESPONSE_STYLE = response_style
      console.log(`✅ Response style set to: ${response_style}`)
    }
    if (response_length) {
      process.env.CHATBOT_RESPONSE_LENGTH = response_length
      console.log(`✅ Response length set to: ${response_length}`)
    }
    if (show_sources !== undefined) {
      process.env.CHATBOT_SHOW_SOURCES = show_sources
      console.log(`✅ Show sources set to: ${show_sources}`)
    }

    // Initialize Contentstack sync with credentials
    contentstackSync.initialize({
      apiKey: stackApiKey,
      deliveryToken: deliveryTokenValue,
      environment: envValue,
      region: regionValue
    })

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
      sync: syncResult,
      config: {
        chatbotName: chatbot_name || 'AI Assistant',
        responseStyle: response_style || 'balanced',
        responseLength: response_length || 'balanced',
        showSources: show_sources !== 'false'
      }
    })

  } catch (error: any) {
    console.error('Installation error:', error)
    return NextResponse.json({ 
      status: 'error', 
      message: error.message 
    }, { status: 500 })
  }
}

