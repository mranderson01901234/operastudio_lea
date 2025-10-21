#!/bin/bash

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${YELLOW}🔄 Restarting dev server on port 3000...${NC}"

# Kill all Next.js processes first
echo -e "${YELLOW}🔨 Killing all Next.js processes...${NC}"
pkill -9 -f "next dev" 2>/dev/null
pkill -9 -f "next-server" 2>/dev/null
sleep 2

# Now check and kill anything still on port 3000
MAX_ATTEMPTS=5
ATTEMPT=0

while [ $ATTEMPT -lt $MAX_ATTEMPTS ]; do
    PORT_PID=$(lsof -ti:3000 2>/dev/null)
    
    if [ -z "$PORT_PID" ]; then
        echo -e "${GREEN}✅ Port 3000 is free${NC}"
        break
    fi
    
    echo -e "${RED}⚠️  Port 3000 is still in use by process(es): $PORT_PID${NC}"
    echo -e "${YELLOW}🔨 Killing process(es)... (attempt $((ATTEMPT + 1))/$MAX_ATTEMPTS)${NC}"
    
    # Kill the process
    kill -9 $PORT_PID 2>/dev/null
    
    # Wait longer for the port to be released
    sleep 2
    
    ATTEMPT=$((ATTEMPT + 1))
done

# Final verification
if lsof -ti:3000 > /dev/null 2>&1; then
    echo -e "${RED}❌ Failed to free port 3000 after $MAX_ATTEMPTS attempts${NC}"
    echo -e "${YELLOW}Processes still using port 3000:${NC}"
    lsof -i:3000
    exit 1
fi

# Navigate to the lea-browser directory
cd "$(dirname "$0")/lea-browser" || {
    echo -e "${RED}❌ Failed to navigate to lea-browser directory${NC}"
    exit 1
}

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo -e "${YELLOW}📦 node_modules not found, running npm install...${NC}"
    npm install
fi

# Start the dev server
echo -e "${GREEN}🚀 Starting Next.js dev server...${NC}"
npm run dev

