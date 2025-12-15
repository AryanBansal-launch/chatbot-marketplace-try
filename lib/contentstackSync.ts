import vectorStore from './vectorStore'

interface Entry {
  uid: string
  title?: string
  name?: string
  url?: string
  slug?: string
  locale?: string
  created_at?: string
  updated_at?: string
  tags?: string[]
  [key: string]: any
}

interface ContentType {
  uid: string
  title?: string
}

interface StackConfig {
  apiKey: string
  deliveryToken: string
  environment?: string
  region?: string
}

class ContentstackSync {
  // SDK mode
  private sdk: any = null
  private stack: any = null
  
  // Fallback mode (env vars / manual config)
  private apiKey: string | null = null
  private deliveryToken: string | null = null
  private environment: string = 'production'
  private baseUrl: string = 'https://cdn.contentstack.io/v3'
  
  private isInitialized: boolean = false
  private useSDK: boolean = false

  // Try SDK first, fallback to env vars
  async initialize(): Promise<boolean> {
    if (this.isInitialized) {
      return true
    }

    // First, try App SDK (when running inside Contentstack)
    if (this.isInsideContentstack()) {
      const sdkSuccess = await this.initializeWithSDK()
      if (sdkSuccess) {
        return true
      }
    }

    // Fallback to environment variables
    console.log('📍 Using environment variables fallback...')
    return this.initializeWithEnvVars()
  }

  // Check if running inside Contentstack iframe
  private isInsideContentstack(): boolean {
    if (typeof window === 'undefined') return false
    try {
      return window.self !== window.top
    } catch (e) {
      return true
    }
  }

  // Initialize using App SDK - no tokens needed!
  private async initializeWithSDK(): Promise<boolean> {
    try {
      console.log('🔄 Initializing Contentstack App SDK...')
      
      // Dynamic import to avoid errors when SDK is not available
      const { default: ContentstackAppSDK } = await import('@contentstack/app-sdk')
      
      this.sdk = await ContentstackAppSDK.init()
      this.stack = this.sdk.stack
      this.apiKey = this.stack._data?.api_key || null

      console.log('✅ App SDK initialized')
      console.log(`   Stack API Key: ${this.apiKey?.substring(0, 10)}...`)

      this.isInitialized = true
      this.useSDK = true
      return true
    } catch (error) {
      console.warn('⚠️ App SDK not available, will use fallback:', error)
      return false
    }
  }

  // Initialize with environment variables (fallback)
  private initializeWithEnvVars(): boolean {
    this.apiKey = process.env.NEXT_PUBLIC_CONTENTSTACK_STACK_API_KEY || 
                  process.env.CONTENTSTACK_STACK_API_KEY || null
    this.deliveryToken = process.env.NEXT_PUBLIC_CONTENTSTACK_DELIVERY_TOKEN || 
                         process.env.CONTENTSTACK_DELIVERY_TOKEN || null
    this.environment = process.env.NEXT_PUBLIC_CONTENTSTACK_ENVIRONMENT || 
                       process.env.CONTENTSTACK_ENVIRONMENT || 'production'
    
    const region = process.env.NEXT_PUBLIC_CONTENTSTACK_REGION || 
                   process.env.CONTENTSTACK_REGION || 'US'

    // Set correct CDN URL based on region
    this.baseUrl = this.getBaseUrl(region)

    if (this.apiKey && this.deliveryToken) {
      console.log('✅ Initialized with environment variables')
      console.log(`   Stack API Key: ${this.apiKey.substring(0, 10)}...`)
      console.log(`   Environment: ${this.environment}`)
      this.isInitialized = true
      this.useSDK = false
      return true
    }

    console.warn('⚠️ Missing environment variables: CONTENTSTACK_STACK_API_KEY or CONTENTSTACK_DELIVERY_TOKEN')
    return false
  }

  // Manual initialization (for dashboard setup form)
  initializeManual(config: StackConfig): void {
    this.apiKey = config.apiKey
    this.deliveryToken = config.deliveryToken
    this.environment = config.environment || 'production'
    this.baseUrl = this.getBaseUrl(config.region || 'US')
    this.isInitialized = true
    this.useSDK = false
    
    console.log('✅ Manually configured Contentstack')
    console.log(`   Environment: ${this.environment}`)
  }

  private getBaseUrl(region: string): string {
    switch (region) {
      case 'EU': return 'https://eu-cdn.contentstack.io/v3'
      case 'AZURE_NA': return 'https://azure-na-cdn.contentstack.com/v3'
      case 'AZURE_EU': return 'https://azure-eu-cdn.contentstack.com/v3'
      case 'GCP_NA': return 'https://gcp-na-cdn.contentstack.com/v3'
      default: return 'https://cdn.contentstack.io/v3'
    }
  }

  // Get all content types
  async getContentTypes(): Promise<ContentType[]> {
    if (!this.isInitialized) {
      await this.initialize()
    }

    // Use SDK if available
    if (this.useSDK && this.stack) {
      try {
        const response = await this.stack.ContentType().Query().find()
        return response.content_types || []
      } catch (error) {
        console.error('SDK error fetching content types:', error)
        return []
      }
    }

    // Fallback to REST API
    try {
      const url = `${this.baseUrl}/content_types`
      const response = await fetch(url, {
        headers: {
          'api_key': this.apiKey!,
          'access_token': this.deliveryToken!
        }
      })
      const data = await response.json()
      return data.content_types || []
    } catch (error) {
      console.error('Error fetching content types:', error)
      return []
    }
  }

  // Get entries for a content type
  async getEntries(contentTypeUid: string, locale: string = 'en-us'): Promise<Entry[]> {
    if (!this.isInitialized) {
      await this.initialize()
    }

    // Use SDK if available
    if (this.useSDK && this.stack) {
      try {
        const response = await this.stack
          .ContentType(contentTypeUid)
          .Entry
          .Query()
          .language(locale)
          .find()
        return response.entries || []
      } catch (error) {
        console.error(`SDK error fetching entries for ${contentTypeUid}:`, error)
        return []
      }
    }

    // Fallback to REST API
    try {
      const url = `${this.baseUrl}/content_types/${contentTypeUid}/entries?environment=${this.environment}&locale=${locale}`
      const response = await fetch(url, {
        headers: {
          'api_key': this.apiKey!,
          'access_token': this.deliveryToken!
        }
      })
      const data = await response.json()
      return data.entries || []
    } catch (error) {
      console.error(`Error fetching entries for ${contentTypeUid}:`, error)
      return []
    }
  }

  // Extract text content from entry
  extractContent(entry: Entry): string {
    const content: string[] = []
    
    const textFields = ['description', 'body', 'content', 'text', 'summary', 'excerpt']
    textFields.forEach(field => {
      if (entry[field]) {
        if (typeof entry[field] === 'string') {
          content.push(entry[field])
        } else if (typeof entry[field] === 'object') {
          content.push(JSON.stringify(entry[field]))
        }
      }
    })

    Object.keys(entry).forEach(key => {
      if (typeof entry[key] === 'string' && 
          entry[key].length > 50 && 
          !['uid', '_id', 'locale', 'created_at', 'updated_at'].includes(key)) {
        content.push(entry[key])
      }
    })
    
    return content.join('\n\n').substring(0, 5000)
  }

  // Convert entry to document format for vector store
  entryToDocument(entry: Entry, contentType: string) {
    return {
      id: entry.uid,
      title: entry.title || entry.name || 'Untitled',
      content: this.extractContent(entry),
      url: entry.url || entry.slug || '',
      metadata: {
        content_type: contentType,
        locale: entry.locale || 'en-us',
        created_at: entry.created_at,
        updated_at: entry.updated_at,
        tags: entry.tags || []
      }
    }
  }

  // Perform initial sync
  async performInitialSync(geminiApiKey: string) {
    console.log('🔄 Starting initial content sync...')
    console.log(`   Mode: ${this.useSDK ? 'App SDK' : 'REST API (fallback)'}`)

    if (!this.isInitialized) {
      const initialized = await this.initialize()
      if (!initialized) {
        throw new Error('Failed to initialize Contentstack. Check your credentials.')
      }
    }

    try {
      const contentTypes = await this.getContentTypes()
      console.log(`📚 Found ${contentTypes.length} content types`)

      let totalIndexed = 0
      let totalFailed = 0

      for (const contentType of contentTypes) {
        const uid = contentType.uid
        
        if (uid.startsWith('sys_') || uid.startsWith('_')) {
          continue
        }

        console.log(`📝 Processing content type: ${uid}`)

        try {
          const entries = await this.getEntries(uid)
          console.log(`  Found ${entries.length} entries`)

          for (const entry of entries) {
            const document = this.entryToDocument(entry, uid)
            
            if (document.content.trim()) {
              const success = await vectorStore.addDocument(document, geminiApiKey)
              if (success) {
                totalIndexed++
              } else {
                totalFailed++
              }
            }
          }
        } catch (error: any) {
          console.error(`  ❌ Error processing content type ${uid}:`, error.message)
          totalFailed++
        }
      }

      console.log(`✅ Initial sync complete!`)
      console.log(`   Indexed: ${totalIndexed} documents`)
      console.log(`   Failed: ${totalFailed} documents`)

      return {
        success: true,
        indexed: totalIndexed,
        failed: totalFailed
      }

    } catch (error) {
      console.error('❌ Initial sync failed:', error)
      throw error
    }
  }

  // Sync a single entry (for webhook updates)
  async syncEntry(entryUid: string, contentTypeUid: string, geminiApiKey: string) {
    console.log(`🔄 Syncing entry ${entryUid} from content type ${contentTypeUid}`)
    
    if (!this.isInitialized) {
      await this.initialize()
    }

    try {
      let entry: Entry | null = null

      if (this.useSDK && this.stack) {
        const response = await this.stack
          .ContentType(contentTypeUid)
          .Entry(entryUid)
          .fetch()
        entry = response.entry
      } else {
        const url = `${this.baseUrl}/content_types/${contentTypeUid}/entries/${entryUid}?environment=${this.environment}`
        const response = await fetch(url, {
          headers: {
            'api_key': this.apiKey!,
            'access_token': this.deliveryToken!
          }
        })
        const data = await response.json()
        entry = data.entry
      }

      if (entry) {
        const document = this.entryToDocument(entry, contentTypeUid)
        return await vectorStore.addDocument(document, geminiApiKey)
      }

      return false
    } catch (error) {
      console.error('Error syncing entry:', error)
      return false
    }
  }

  // Delete an entry from vector store
  async deleteEntry(entryUid: string) {
    console.log(`🗑️ Deleting entry ${entryUid} from vector store`)
    return await vectorStore.deleteDocument(entryUid)
  }

  // Get status info
  getStatus() {
    return {
      initialized: this.isInitialized,
      mode: this.useSDK ? 'App SDK' : 'REST API',
      apiKey: this.apiKey?.substring(0, 10) + '...',
      environment: this.environment
    }
  }
}

const contentstackSync = new ContentstackSync()

export default contentstackSync
export type { StackConfig }
