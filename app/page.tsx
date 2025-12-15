'use client'

import { useState, useEffect } from 'react'
import './dashboard.css'
import appSdkService from '@/lib/appSdk'

export default function Dashboard() {
  const [copied, setCopied] = useState(false)
  const [siteKey, setSiteKey] = useState('demo-site')
  const [syncing, setSyncing] = useState(false)
  const [syncResult, setSyncResult] = useState<any>(null)
  const [knowledgeStats, setKnowledgeStats] = useState<any>(null)
  const [showSetup, setShowSetup] = useState(false)
  const [isConfigured, setIsConfigured] = useState<boolean | null>(null)
  const [sdkInitialized, setSdkInitialized] = useState(false)
  const [stackInfo, setStackInfo] = useState<any>(null)
  const [setupData, setSetupData] = useState({
    gemini_api_key: '',
    contentstack_stack_api_key: '',
    contentstack_delivery_token: '',
    contentstack_environment: 'production',
    contentstack_region: 'US'
  })
  
  // Use environment variable or current origin
  const host = typeof window !== 'undefined' 
    ? window.location.origin 
    : process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
  
  const snippet = `<script src="${host}/chatbot-widget.js?site_key=${siteKey}" async></script>`
  
  const generateSiteKey = () => {
    const timestamp = Date.now()
    const random = Math.random().toString(36).substring(2, 8)
    const newKey = `site-${timestamp}-${random}`
    setSiteKey(newKey)
  }

  const copyToClipboard = () => {
    navigator.clipboard.writeText(snippet)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const fetchKnowledgeStats = async () => {
    try {
      const response = await fetch('/api/knowledge')
      const data = await response.json()
      setKnowledgeStats(data)
    } catch (error) {
      console.error('Failed to fetch knowledge stats:', error)
    }
  }

  const checkConfiguration = async () => {
    try {
      const response = await fetch('/api/config')
      const data = await response.json()
      setIsConfigured(data.gemini?.configured || false)
    } catch (error) {
      console.error('Failed to check configuration:', error)
      setIsConfigured(false)
    }
  }

  const triggerSync = async () => {
    setSyncing(true)
    setSyncResult(null)
    try {
      const response = await fetch('/api/sync', { method: 'POST' })
      const data = await response.json()
      setSyncResult(data)
      // Refresh knowledge stats after sync
      await fetchKnowledgeStats()
    } catch (error: any) {
      setSyncResult({ status: 'error', message: error.message })
    } finally {
      setSyncing(false)
    }
  }

  const handleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSyncing(true)
    setSyncResult(null)
    
    try {
      // Step 1: Configure credentials
      const installResponse = await fetch('/api/install', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config: setupData })
      })
      
      const installData = await installResponse.json()
      
      if (installData.status === 'ok') {
        setSyncResult({ 
          status: 'ok', 
          message: 'Configuration saved and sync completed!',
          ...installData.sync
        })
        setShowSetup(false)
        await fetchKnowledgeStats()
      } else {
        setSyncResult({ status: 'error', message: installData.message })
      }
    } catch (error: any) {
      setSyncResult({ status: 'error', message: error.message })
    } finally {
      setSyncing(false)
    }
  }

  // Initialize App SDK and fetch data on mount
  useEffect(() => {
    const initializeApp = async () => {
      // Check if running inside Contentstack iframe
      if (appSdkService.isInsideContentstack()) {
        console.log('🔄 Initializing Contentstack App SDK...')
        const initialized = await appSdkService.initialize()
        
        if (initialized) {
          setSdkInitialized(true)
          const info = appSdkService.getStackInfo()
          setStackInfo(info)
          
          // Pre-fill setup data from SDK
          if (info) {
            setSetupData(prev => ({
              ...prev,
              contentstack_stack_api_key: info.apiKey || '',
              contentstack_environment: info.environment || 'production',
              contentstack_region: info.region || 'US'
            }))
          }
          
          // Get config from installation
          const config = await appSdkService.getConfig()
          if (config.gemini_api_key) {
            setSetupData(prev => ({
              ...prev,
              gemini_api_key: config.gemini_api_key || ''
            }))
          }
          
          console.log('✅ App SDK initialized with stack:', info?.apiKey?.substring(0, 10) + '...')
        }
      } else {
        console.log('📍 Running outside Contentstack - using environment variables')
      }
      
      // Always check configuration and fetch stats
      checkConfiguration()
      fetchKnowledgeStats()
    }
    
    initializeApp()
  }, [])

  return (
    <div className="dashboard-root">
      <div className="dashboard-card">
        <div className="dashboard-header">
          <div className="dashboard-icon">🤖</div>
          <h1>AI Chatbot Widget</h1>
          <p>Add intelligent AI-powered chat support to your website in minutes</p>
        </div>

        {showSetup ? (
          <div className="dashboard-section">
            <h2>⚙️ Setup Your Chatbot</h2>
            <p>Configure your chatbot to access your Contentstack content</p>
            
            <form onSubmit={handleSetupSubmit} style={{ marginTop: '24px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontWeight: '600', marginBottom: '8px', fontSize: '14px' }}>
                    Google Gemini API Key *
                  </label>
                  <input
                    type="text"
                    required
                    value={setupData.gemini_api_key}
                    onChange={(e) => setSetupData({ ...setupData, gemini_api_key: e.target.value })}
                    placeholder="Enter your Gemini API key"
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      border: '2px solid #e5e7eb',
                      borderRadius: '8px',
                      fontSize: '14px',
                      fontFamily: 'monospace'
                    }}
                  />
                  <small style={{ color: '#6b7280', fontSize: '12px' }}>
                    Get your free API key from <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" style={{ color: '#667eea' }}>Google AI Studio</a>
                  </small>
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: '600', marginBottom: '8px', fontSize: '14px' }}>
                    Stack API Key *
                  </label>
                  <input
                    type="text"
                    required
                    value={setupData.contentstack_stack_api_key}
                    onChange={(e) => setSetupData({ ...setupData, contentstack_stack_api_key: e.target.value })}
                    placeholder="Your Stack API Key"
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      border: '2px solid #e5e7eb',
                      borderRadius: '8px',
                      fontSize: '14px',
                      fontFamily: 'monospace'
                    }}
                  />
                  <small style={{ color: '#6b7280', fontSize: '12px' }}>
                    Found in Stack → Settings → Stack Details
                  </small>
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: '600', marginBottom: '8px', fontSize: '14px' }}>
                    Delivery Token *
                  </label>
                  <input
                    type="text"
                    required
                    value={setupData.contentstack_delivery_token}
                    onChange={(e) => setSetupData({ ...setupData, contentstack_delivery_token: e.target.value })}
                    placeholder="Your Delivery Token"
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      border: '2px solid #e5e7eb',
                      borderRadius: '8px',
                      fontSize: '14px',
                      fontFamily: 'monospace'
                    }}
                  />
                  <small style={{ color: '#6b7280', fontSize: '12px' }}>
                    Found in Stack → Settings → Tokens
                  </small>
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: '600', marginBottom: '8px', fontSize: '14px' }}>
                    Environment *
                  </label>
                  <input
                    type="text"
                    required
                    value={setupData.contentstack_environment}
                    onChange={(e) => setSetupData({ ...setupData, contentstack_environment: e.target.value })}
                    placeholder="production"
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      border: '2px solid #e5e7eb',
                      borderRadius: '8px',
                      fontSize: '14px'
                    }}
                  />
                  <small style={{ color: '#6b7280', fontSize: '12px' }}>
                    e.g., production, staging
                  </small>
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: '600', marginBottom: '8px', fontSize: '14px' }}>
                    Region *
                  </label>
                  <select
                    required
                    value={setupData.contentstack_region}
                    onChange={(e) => setSetupData({ ...setupData, contentstack_region: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      border: '2px solid #e5e7eb',
                      borderRadius: '8px',
                      fontSize: '14px'
                    }}
                  >
                    <option value="US">North America (US)</option>
                    <option value="EU">Europe (EU)</option>
                    <option value="AZURE_NA">Azure North America</option>
                    <option value="AZURE_EU">Azure Europe</option>
                    <option value="GCP_NA">GCP North America</option>
                  </select>
                </div>

                <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
                  <button
                    type="submit"
                    disabled={syncing}
                    style={{
                      flex: 1,
                      padding: '12px 24px',
                      background: syncing 
                        ? '#9ca3af' 
                        : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '8px',
                      cursor: syncing ? 'not-allowed' : 'pointer',
                      fontSize: '16px',
                      fontWeight: '600'
                    }}
                  >
                    {syncing ? '⚙️ Configuring...' : '✅ Save & Sync Content'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSetup(false)}
                    disabled={syncing}
                    style={{
                      padding: '12px 24px',
                      background: '#f3f4f6',
                      color: '#374151',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                      cursor: syncing ? 'not-allowed' : 'pointer',
                      fontSize: '16px',
                      fontWeight: '600'
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </form>

            {syncResult && (
              <div style={{
                marginTop: '16px',
                padding: '12px',
                borderRadius: '8px',
                background: syncResult.status === 'ok' ? '#d1fae5' : '#fee2e2',
                color: syncResult.status === 'ok' ? '#065f46' : '#991b1b',
                fontSize: '14px'
              }}>
                {syncResult.status === 'ok' ? (
                  <>
                    ✅ {syncResult.message || 'Success!'}
                    {syncResult.indexed > 0 && ` Indexed ${syncResult.indexed} documents.`}
                  </>
                ) : (
                  <>❌ Error: {syncResult.message}</>
                )}
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="dashboard-section">
              <h2>🧠 Knowledge Base</h2>
              <p>Your chatbot&apos;s knowledge comes from your Contentstack content</p>
              
              {sdkInitialized && stackInfo && (
                <div style={{ 
                  padding: '12px', 
                  background: '#dbeafe', 
                  borderRadius: '8px',
                  fontSize: '14px',
                  marginBottom: '16px',
                  color: '#1e40af'
                }}>
                  🔗 Connected via App SDK
                  <div style={{ fontSize: '12px', marginTop: '4px', opacity: 0.8 }}>
                    Stack: {stackInfo.apiKey?.substring(0, 10)}... | 
                    Environment: {stackInfo.environment} | 
                    Region: {stackInfo.region}
                  </div>
                </div>
              )}
              
              {isConfigured && !sdkInitialized && (
                <div style={{ 
                  padding: '12px', 
                  background: '#d1fae5', 
                  borderRadius: '8px',
                  fontSize: '14px',
                  marginBottom: '16px',
                  color: '#065f46'
                }}>
                  ✅ Configured via environment variables
                </div>
              )}
              
              {knowledgeStats && (
            <div className="info-box" style={{ marginBottom: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <div>
                  <strong>📚 Documents Indexed:</strong> {knowledgeStats.documentCount || 0}
                </div>
                <button
                  onClick={fetchKnowledgeStats}
                  style={{
                    padding: '6px 12px',
                    background: '#f3f4f6',
                    border: '1px solid #e5e7eb',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '13px'
                  }}
                >
                  🔄 Refresh
                </button>
              </div>
              {knowledgeStats.documentCount === 0 && (
                <div style={{ 
                  padding: '12px', 
                  background: '#fef3c7', 
                  borderRadius: '8px',
                  fontSize: '14px',
                  marginTop: '12px'
                }}>
                  ⚠️ No content indexed yet. 
                  {isConfigured 
                    ? ' Click "Sync Content" below to load your stack data.'
                    : ' Click "Configure Chatbot" or "Sync Content" below.'
                  }
                </div>
              )}
            </div>
          )}
          
          <div style={{ display: 'flex', gap: '12px' }}>
            {!isConfigured && (
              <button
                onClick={() => setShowSetup(true)}
                style={{
                  padding: '12px 24px',
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '16px',
                  fontWeight: '600',
                  flex: 1
                }}
              >
                ⚙️ Configure Chatbot
              </button>
            )}
            
            <button
              onClick={triggerSync}
              disabled={syncing}
              style={{
                padding: '12px 24px',
                background: syncing 
                  ? '#9ca3af' 
                  : 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                cursor: syncing ? 'not-allowed' : 'pointer',
                fontSize: '16px',
                fontWeight: '600',
                flex: 1,
                transition: 'all 0.3s ease'
              }}
            >
              {syncing ? '🔄 Syncing...' : '🔄 Sync Content'}
            </button>
          </div>
          
          {syncResult && (
            <div style={{
              marginTop: '12px',
              padding: '12px',
              borderRadius: '8px',
              background: syncResult.status === 'ok' ? '#d1fae5' : '#fee2e2',
              color: syncResult.status === 'ok' ? '#065f46' : '#991b1b',
              fontSize: '14px'
            }}>
              {syncResult.status === 'ok' ? (
                <>
                  ✅ Success! Indexed {syncResult.indexed || 0} documents
                  {syncResult.failed > 0 && ` (${syncResult.failed} failed)`}
                </>
              ) : (
                <>❌ Error: {syncResult.message}</>
              )}
            </div>
          )}
          </div>
        </>
        )}

        <div className="dashboard-section">
          <h2>📋 Installation</h2>
          <p>Copy the code snippet below and paste it into your website&apos;s <code>&lt;head&gt;</code> section:</p>
          
          <div className="info-box" style={{ marginBottom: '16px' }}>
            <h3 style={{ margin: '0 0 8px 0', fontSize: '14px', fontWeight: '600' }}>🔑 Site Key</h3>
            <p style={{ margin: '0 0 12px 0', fontSize: '13px' }}>Use a unique identifier for each website (e.g., domain name, project name, or customer ID)</p>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <input
                type="text"
                value={siteKey}
                onChange={(e) => setSiteKey(e.target.value)}
                placeholder="Enter site key (e.g., mywebsite.com)"
                style={{
                  flex: 1,
                  padding: '10px 12px',
                  border: '2px solid #e5e7eb',
                  borderRadius: '8px',
                  fontSize: '14px',
                  fontFamily: 'monospace'
                }}
              />
              <button
                onClick={generateSiteKey}
                style={{
                  padding: '10px 16px',
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: '600',
                  whiteSpace: 'nowrap'
                }}
              >
                🎲 Generate
              </button>
            </div>
          </div>
          
          <div className="snippet-container">
            <pre className="snippet">{snippet}</pre>
            <button 
              className={`copy-button ${copied ? 'copied' : ''}`}
              onClick={copyToClipboard}
            >
              {copied ? '✓ Copied!' : '📋 Copy'}
            </button>
          </div>
        </div>

        <div className="dashboard-section">
          <h2>✨ Features</h2>
          <div className="feature-grid">
            <div className="feature-card">
              <h3>🚀 Easy Integration</h3>
              <p>Just one line of code to add AI chat to your site</p>
            </div>
            <div className="feature-card">
              <h3>🎨 Beautiful UI</h3>
              <p>Modern, responsive design that looks great on any device</p>
            </div>
            <div className="feature-card">
              <h3>🤖 AI-Powered</h3>
              <p>Powered by Google&apos;s Gemini AI for intelligent responses</p>
            </div>
            <div className="feature-card">
              <h3>⚡ Fast & Reliable</h3>
              <p>Lightning-fast responses with robust error handling</p>
            </div>
          </div>
        </div>

        <div className="dashboard-section" style={{ textAlign: 'center', marginTop: '48px' }}>
          <a href="/chat-ui" className="cta-button">
            💬 Try Live Demo
          </a>
        </div>
      </div>
    </div>
  )
}

