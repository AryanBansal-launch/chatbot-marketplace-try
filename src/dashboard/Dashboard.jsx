import React, { useState } from 'react'
import './dashboard.css'

export default function Dashboard() {
  const host = window.location.origin
  const snippet = `<script src="${host}/chatbot-widget.js?site_key=demo-site" async></script>`
  const [copied, setCopied] = useState(false)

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
          <p>Copy the code snippet below and paste it into your website's <code>&lt;head&gt;</code> section:</p>
          
          <div className="snippet-container">
            <pre className="snippet">{snippet}</pre>
            <button 
              className={`copy-button ${copied ? 'copied' : ''}`}
              onClick={copyToClipboard}
            >
              {copied ? '✓ Copied!' : '📋 Copy'}
            </button>
          </div>

          <div className="info-box">
            <p>💡 Replace <code>demo-site</code> with your unique site key from the app settings.</p>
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
              <p>Powered by Google's Gemini AI for intelligent responses</p>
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
