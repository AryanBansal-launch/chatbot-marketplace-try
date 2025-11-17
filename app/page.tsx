'use client'

import { useState } from 'react'
import './dashboard.css'

export default function Dashboard() {
  const [copied, setCopied] = useState(false)
  const [siteKey, setSiteKey] = useState('demo-site')
  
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

  return (
    <div className="dashboard-root">
      <div className="dashboard-card">
        <div className="dashboard-header">
          <div className="dashboard-icon">🤖</div>
          <h1>AI Chatbot Widget</h1>
          <p>Add intelligent AI-powered chat support to your website in minutes</p>
        </div>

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

