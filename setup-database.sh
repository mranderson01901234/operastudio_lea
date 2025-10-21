#!/bin/bash

# LEA Browser - Database Setup Script
# This script sets up PostgreSQL database for LEA Browser

set -e

echo "🚀 LEA Browser - Database Setup"
echo "================================"
echo ""

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Database configuration
DB_NAME="lea_browser"
DB_USER="${DB_USER:-postgres}"
DB_PASSWORD="${DB_PASSWORD:-postgres}"
DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-5432}"

echo -e "${BLUE}Database Configuration:${NC}"
echo "  Name: $DB_NAME"
echo "  User: $DB_USER"
echo "  Host: $DB_HOST"
echo "  Port: $DB_PORT"
echo ""

# Check if PostgreSQL is running
echo -e "${BLUE}Step 1: Checking PostgreSQL...${NC}"
if ! systemctl is-active --quiet postgresql 2>/dev/null && ! pg_isready -h $DB_HOST -p $DB_PORT &>/dev/null; then
    echo -e "${YELLOW}PostgreSQL is not running. Attempting to start...${NC}"
    sudo systemctl start postgresql || echo -e "${YELLOW}Could not start PostgreSQL automatically. Please start it manually.${NC}"
else
    echo -e "${GREEN}✓ PostgreSQL is running${NC}"
fi
echo ""

# Create database if it doesn't exist
echo -e "${BLUE}Step 2: Creating database...${NC}"
if psql -U $DB_USER -h $DB_HOST -lqt | cut -d \| -f 1 | grep -qw $DB_NAME; then
    echo -e "${YELLOW}Database '$DB_NAME' already exists${NC}"
else
    createdb -U $DB_USER -h $DB_HOST $DB_NAME && echo -e "${GREEN}✓ Created database '$DB_NAME'${NC}" || echo -e "${RED}✗ Failed to create database${NC}"
fi
echo ""

# Create .env file if it doesn't exist
echo -e "${BLUE}Step 3: Setting up environment variables...${NC}"
cd lea-browser
if [ ! -f .env ]; then
    cat > .env << EOF
# Database Configuration
DATABASE_URL="postgresql://$DB_USER:$DB_PASSWORD@$DB_HOST:$DB_PORT/$DB_NAME?schema=public"

# OpenAI API Configuration (ALWAYS used for embeddings regardless of user's LLM provider)
OPENAI_API_KEY=""

# Anthropic API Configuration (for user's LLM provider choice)
ANTHROPIC_API_KEY=""

# Clerk Authentication (will be configured in Week 2)
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=""
CLERK_SECRET_KEY=""

# App Configuration
NEXT_PUBLIC_APP_URL="http://localhost:3000"
NODE_ENV="development"
EOF
    echo -e "${GREEN}✓ Created .env file${NC}"
else
    echo -e "${YELLOW}.env file already exists${NC}"
fi
echo ""

# Generate Prisma Client
echo -e "${BLUE}Step 4: Generating Prisma Client...${NC}"
npm run db:generate || npx prisma generate
echo -e "${GREEN}✓ Prisma Client generated${NC}"
echo ""

# Run migrations
echo -e "${BLUE}Step 5: Running database migrations...${NC}"
npm run db:push || npx prisma db push
echo -e "${GREEN}✓ Database migrations complete${NC}"
echo ""

# Test database connection
echo -e "${BLUE}Step 6: Testing database connection...${NC}"
npm run test:db || npx tsx scripts/test-database.ts
echo ""

echo -e "${GREEN}================================${NC}"
echo -e "${GREEN}✓ Database setup complete!${NC}"
echo -e "${GREEN}================================${NC}"
echo ""
echo -e "${BLUE}Next steps:${NC}"
echo "  1. Add your API keys to .env file:"
echo "     - OPENAI_API_KEY (required for embeddings)"
echo "     - ANTHROPIC_API_KEY (optional, for Claude support)"
echo ""
echo "  2. Start the development server:"
echo "     cd lea-browser && npm run dev"
echo ""
echo -e "${BLUE}Database URL:${NC}"
echo "  postgresql://$DB_USER:****@$DB_HOST:$DB_PORT/$DB_NAME"
echo ""

