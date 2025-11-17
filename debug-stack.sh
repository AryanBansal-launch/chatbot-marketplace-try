#!/bin/bash

# Load environment variables
source .env

echo "🔍 Debugging Contentstack Connection..."
echo ""

# Test 1: Get content types
echo "📋 Fetching content types..."
curl -s "${CONTENTSTACK_BASE_URL:-https://cdn.contentstack.io/v3}/content_types" \
  -H "api_key: $CONTENTSTACK_STACK_API_KEY" \
  -H "access_token: $CONTENTSTACK_DELIVERY_TOKEN" | jq -r '.content_types[] | .uid'

echo ""
echo "📝 Fetching first content type entries..."

# Get first content type UID
FIRST_CT=$(curl -s "${CONTENTSTACK_BASE_URL:-https://cdn.contentstack.io/v3}/content_types" \
  -H "api_key: $CONTENTSTACK_STACK_API_KEY" \
  -H "access_token: $CONTENTSTACK_DELIVERY_TOKEN" | jq -r '.content_types[0].uid')

echo "Testing content type: $FIRST_CT"
echo ""

# Get entries from first content type
curl -s "${CONTENTSTACK_BASE_URL:-https://cdn.contentstack.io/v3}/content_types/$FIRST_CT/entries?environment=${CONTENTSTACK_ENVIRONMENT:-production}" \
  -H "api_key: $CONTENTSTACK_STACK_API_KEY" \
  -H "access_token: $CONTENTSTACK_DELIVERY_TOKEN" | jq '.entries | length'

echo " entries found"

