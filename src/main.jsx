import React from 'react'
import { createRoot } from 'react-dom/client'
import Dashboard from './dashboard/Dashboard'
import ChatUI from './chat-ui/ChatUI'

const path = window.location.pathname
const root = createRoot(document.getElementById('root'))

if (path.includes('/chat-ui')) {
  root.render(<ChatUI />)
} else {
  root.render(<Dashboard />)
}
