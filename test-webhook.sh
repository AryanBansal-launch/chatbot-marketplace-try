#!/bin/bash

# Test script for content-aware chatbot
# This script adds sample content to the vector store

echo "🧪 Testing Content-Aware Chatbot"
echo "================================"
echo ""

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Add sample document 1
echo -e "${BLUE}📝 Adding Document 1: React Tutorial${NC}"
curl -X POST http://localhost:3000/api/webhook \
  -H "Content-Type: application/json" \
  -d '{
    "title": "React Basics Tutorial",
    "content": "React is a JavaScript library for building user interfaces. It uses components, which are reusable pieces of UI. React uses a virtual DOM for efficient updates. Key concepts include: JSX (JavaScript XML syntax), Props (properties passed to components), State (component data that can change), and Hooks (functions that let you use state and lifecycle features in functional components). The most common hooks are useState for managing state and useEffect for side effects.",
    "url": "/docs/react-basics",
    "id": "react-tutorial-1"
  }'
echo ""
echo ""

# Add sample document 2
echo -e "${BLUE}📝 Adding Document 2: Company Information${NC}"
curl -X POST http://localhost:3000/api/webhook \
  -H "Content-Type: application/json" \
  -d '{
    "title": "About Our Company",
    "content": "TechCorp Solutions is a leading software development company founded in 2020. We specialize in AI-powered chatbots, web applications, and mobile apps. Our team consists of 50+ experienced developers, designers, and product managers. We serve clients globally across various industries including healthcare, finance, and e-commerce. Our mission is to create innovative technology solutions that solve real-world problems. Contact us at info@techcorp.com or call +1-555-0123.",
    "url": "/about",
    "id": "company-info"
  }'
echo ""
echo ""

# Add sample document 3
echo -e "${BLUE}📝 Adding Document 3: Pricing Information${NC}"
curl -X POST http://localhost:3000/api/webhook \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Pricing Plans",
    "content": "We offer three pricing tiers: Starter Plan at $29/month (includes 1,000 messages, 1 chatbot, email support), Professional Plan at $99/month (includes 10,000 messages, 5 chatbots, priority support, custom branding), and Enterprise Plan at $299/month (includes unlimited messages, unlimited chatbots, dedicated support, advanced analytics, API access). All plans include a 14-day free trial with no credit card required. Annual billing gets you 20% off.",
    "url": "/pricing",
    "id": "pricing-info"
  }'
echo ""
echo ""

# Wait for indexing
echo "⏳ Waiting for embeddings to be generated..."
sleep 3
echo ""

# Check vector store stats
echo -e "${BLUE}📊 Checking Vector Store Stats${NC}"
curl -X GET http://localhost:3000/api/knowledge
echo ""
echo ""

echo -e "${GREEN}✅ Test documents added successfully!${NC}"
echo ""
echo "Now you can ask questions like:"
echo "  - 'What is React?'"
echo "  - 'Tell me about your company'"
echo "  - 'What are your pricing plans?'"
echo "  - 'How do I contact support?'"
echo ""

