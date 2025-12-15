'use client'

interface AppConfig {
  gemini_api_key?: string
  upstash_vector_url?: string
  upstash_vector_token?: string
  chatbot_name?: string
  chatbot_system_prompt?: string
  response_style?: string
  response_length?: string
  show_sources?: string
}

class AppSDKService {
  private sdk: any = null
  private stack: any = null
  private isInitialized: boolean = false
  private useSDK: boolean = false

  async initialize(): Promise<boolean> {
    if (this.isInitialized) {
      return true
    }

    // Only try SDK if inside Contentstack iframe
    if (this.isInsideContentstack()) {
      try {
        console.log('🔄 Initializing Contentstack App SDK...')
        
        // Dynamic import
        const { default: ContentstackAppSDK } = await import('@contentstack/app-sdk')
        
        this.sdk = await ContentstackAppSDK.init()
        this.stack = this.sdk.stack

        console.log('✅ App SDK initialized')
        console.log('   Stack API Key:', this.getApiKey()?.substring(0, 10) + '...')

        this.isInitialized = true
        this.useSDK = true
        return true
      } catch (error) {
        console.warn('⚠️ App SDK initialization failed:', error)
      }
    }

    // Fallback: running outside Contentstack
    console.log('📍 Running outside Contentstack - using environment variables')
    this.isInitialized = true
    this.useSDK = false
    return true
  }

  // Check if running inside Contentstack iframe
  isInsideContentstack(): boolean {
    if (typeof window === 'undefined') return false
    
    try {
      return window.self !== window.top
    } catch (e) {
      return true
    }
  }

  // Get Stack API Key
  getApiKey(): string | null {
    if (this.useSDK && this.stack) {
      return this.stack._data?.api_key || null
    }
    // Fallback to env var
    return process.env.NEXT_PUBLIC_CONTENTSTACK_STACK_API_KEY || null
  }

  // Get the stack instance (SDK only)
  getStack() {
    return this.stack
  }

  // Get the full SDK instance
  getSDK() {
    return this.sdk
  }

  // Get app configuration - from SDK or env vars
  async getConfig(): Promise<AppConfig> {
    // Try SDK first
    if (this.useSDK && this.sdk) {
      try {
        const config = await this.sdk.getConfig()
        return config || {}
      } catch (error) {
        console.warn('Error getting SDK config:', error)
      }
    }
    
    // Fallback to environment variables
    return {
      gemini_api_key: process.env.GEMINI_API_KEY,
      upstash_vector_url: process.env.UPSTASH_VECTOR_REST_URL,
      upstash_vector_token: process.env.UPSTASH_VECTOR_REST_TOKEN,
      chatbot_name: process.env.CHATBOT_NAME,
      chatbot_system_prompt: process.env.CHATBOT_SYSTEM_PROMPT,
      response_style: process.env.CHATBOT_RESPONSE_STYLE,
      response_length: process.env.CHATBOT_RESPONSE_LENGTH,
      show_sources: process.env.CHATBOT_SHOW_SOURCES
    }
  }

  // Get current environment
  getEnvironment(): string {
    if (this.useSDK && this.stack) {
      return this.stack._data?.environment?.name || 'production'
    }
    return process.env.NEXT_PUBLIC_CONTENTSTACK_ENVIRONMENT || 'production'
  }

  // Check if SDK is initialized
  isReady(): boolean {
    return this.isInitialized
  }

  // Check if using SDK or fallback
  isUsingSDK(): boolean {
    return this.useSDK
  }

  // Get stack info (for UI display)
  getStackInfo() {
    return {
      apiKey: this.getApiKey(),
      environment: this.getEnvironment(),
      region: this.getRegion()
    }
  }

  // Get region
  getRegion(): string {
    if (typeof window === 'undefined') return 'US'
    
    const hostname = window.location.hostname
    if (hostname.includes('eu-')) return 'EU'
    if (hostname.includes('azure-na')) return 'AZURE_NA'
    if (hostname.includes('azure-eu')) return 'AZURE_EU'
    if (hostname.includes('gcp-na')) return 'GCP_NA'
    return process.env.NEXT_PUBLIC_CONTENTSTACK_REGION || 'US'
  }

  // Get status for debugging
  getStatus() {
    return {
      initialized: this.isInitialized,
      mode: this.useSDK ? 'App SDK' : 'Environment Variables',
      insideContentstack: this.isInsideContentstack(),
      apiKey: this.getApiKey()?.substring(0, 10) + '...'
    }
  }
}

// Singleton instance
const appSdkService = new AppSDKService()

export default appSdkService
export type { AppConfig }
