import vectorStore from './vectorStore'

interface StackConfig {
  apiKey: string
  deliveryToken: string
  environment?: string
  region?: string
}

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

class ContentstackSync {
  private apiKey: string | null = null
  private deliveryToken: string | null = null
  private environment: string = 'preview'
  private baseUrl: string = 'https://cdn.contentstack.io/v3'

  initialize(config: StackConfig) {
    this.apiKey = config.apiKey
    this.deliveryToken = config.deliveryToken
    this.environment = config.environment || 'production'
    
    // Set correct CDN URL based on region
    if (config.region === 'EU') {
      this.baseUrl = 'https://eu-cdn.contentstack.io/v3'
    } else if (config.region === 'AZURE_NA') {
      this.baseUrl = 'https://azure-na-cdn.contentstack.com/v3'
    } else if (config.region === 'AZURE_EU') {
      this.baseUrl = 'https://azure-eu-cdn.contentstack.com/v3'
    } else if (config.region === 'GCP_NA') {
      this.baseUrl = 'https://gcp-na-cdn.contentstack.com/v3'
    } else {
      // Default to US
      this.baseUrl = 'https://cdn.contentstack.io/v3'
    }
  }

  async getContentTypes() {
    const url = `${this.baseUrl}/content_types`
    const response = await fetch(url, {
      headers: {
        'api_key': this.apiKey!,
        'access_token': this.deliveryToken!
      }
    })
    
    const data = await response.json()
    return data.content_types || []
  }

  async getEntries(contentTypeUid: string, locale: string = 'en-us') {
    const url = `${this.baseUrl}/content_types/${contentTypeUid}/entries?environment=${this.environment}&locale=${locale}&include_count=true`
    const response = await fetch(url, {
      headers: {
        'api_key': this.apiKey!,
        'access_token': this.deliveryToken!
      }
    })
    
    const data = await response.json()
    return data.entries || []
  }

  extractContent(entry: Entry): string {
    let content: string[] = []
    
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

  async performInitialSync(geminiApiKey: string) {
    console.log('🔄 Starting initial content sync from Contentstack...')
    console.log(`   Environment: ${this.environment}`)
    console.log(`   Base URL: ${this.baseUrl}`)
    console.log(`   API Key: ${this.apiKey?.substring(0, 10)}...`)
    
    if (!this.apiKey || !this.deliveryToken) {
      throw new Error('Contentstack credentials not configured')
    }

    try {
      const contentTypes = await this.getContentTypes()
      console.log(`📚 Found ${contentTypes.length} content types`)

      let totalIndexed = 0
      let totalFailed = 0

      for (const contentType of contentTypes) {
        const uid = contentType.uid
        
        if (uid.startsWith('sys_')) {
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

  async syncEntry(entryUid: string, contentTypeUid: string, geminiApiKey: string) {
    console.log(`🔄 Syncing entry ${entryUid} from content type ${contentTypeUid}`)
    
    const url = `${this.baseUrl}/content_types/${contentTypeUid}/entries/${entryUid}`
    const response = await fetch(url, {
      headers: {
        'api_key': this.apiKey!,
        'access_token': this.deliveryToken!
      }
    })

    const data = await response.json()
    const entry = data.entry

    if (entry) {
      const document = this.entryToDocument(entry, contentTypeUid)
      return await vectorStore.addDocument(document, geminiApiKey)
    }

    return false
  }
}

const contentstackSync = new ContentstackSync()

export default contentstackSync

