# Web Search Troubleshooting Guide

## Problem: Web Search Not Working

If the AI is not searching the web when you ask questions that require current information, follow this troubleshooting guide.

---

## Quick Diagnosis

Run this command to check your setup:
```bash
npx tsx scripts/check-web-search-setup.ts
```

This will automatically diagnose most common issues.

---

## Common Issues & Solutions

### 1. **API Keys Not Configured**

**Symptoms:**
- Console shows: "No web search API keys configured"
- AI responds without searching, even when asked explicitly

**Solution:**

**Option A: Environment Variables (Recommended)**
1. Copy `env.sample` to `.env` (if you haven't already):
   ```bash
   cp env.sample .env
   ```

2. Add your API keys to `.env`:
   ```env
   BRAVE_API_KEY="BSA******************"
   SERP_API_KEY="********************************"
   ```

3. Restart your development server:
   ```bash
   npm run dev
   ```

**Option B: Admin Panel**
1. Navigate to `/admin/system-api-keys` in your browser
2. Add your API keys through the web interface
3. Make sure to mark them as "Active"

---

### 2. **Getting API Keys**

**Brave Search API** (Recommended - Faster & Cheaper)
- Website: https://brave.com/search/api/
- Free tier: 2,000 queries/month
- API key format: Starts with `BSA`

**SERP API** (Google Search Alternative)
- Website: https://serpapi.com/
- Free tier: 100 queries/month
- API key format: 64-character hex string

---

### 3. **Query Not Triggering Web Search**

**Symptoms:**
- You ask something that needs web search, but it doesn't search

**Improved Query Classifier:**
The system now MORE aggressively uses web search for:
- ✅ Any query asking about current events, news, or recent information
- ✅ Questions starting with what/who/when/where/how/why (most of them)
- ✅ Explicit search requests ("search for...", "look up...", "find...")
- ✅ Shopping/product queries
- ✅ Most queries longer than 15 characters
- ❌ Only skips simple greetings (hi, hello, thanks)

**Examples that WILL trigger web search:**
- "What's the latest news about AI?"
- "Who won the election in 2024?"
- "Search for the best restaurants near me"
- "What are the current gas prices?"
- "Explain quantum computing" (factual queries)
- "Tell me about the weather today"

**Examples that WON'T trigger web search:**
- "hi" or "hello" (too short)
- "thanks" (conversational)
- "ok" (simple acknowledgment)

---

### 4. **Checking Console Logs**

**What to Look For:**

When web search works, you should see logs like this:
```
🌐 [Web Search] ==========================================
🌐 [Web Search] Starting search for: "latest AI news"
🔑 [Web Search] Brave API Key: ✅ Found
🔍 [Web Search] Attempting Brave Search...
🔍 [Brave Search] Searching for: "latest AI news"
✅ [Brave Search] Found 5 results
✅ [Web Search] SUCCESS via Brave! Found 5 results
🌐 [Web Search] ==========================================
```

If you see errors:
- `❌ No active key found` → API key not in database or not marked "Active"
- `❌ Brave API error: 401` → Invalid API key
- `❌ Brave API error: 429` → Rate limit exceeded
- `❌ No web search API keys configured` → Add keys to `.env` or database

---

### 5. **API Key Validation**

**Brave API Key Format:**
- Must start with `BSA`
- Example: `BSAxxxxxxxxxxxx`

**SERP API Key Format:**
- Typically 64-character hex string
- Example: `a1b2c3d4e5f6...`

**Validate your keys:**
```bash
npx tsx scripts/check-web-search-setup.ts
```

---

### 6. **Database Issues**

If API keys aren't loading from the database:

1. **Check database connection:**
   ```bash
   npx tsx scripts/test-database.ts
   ```

2. **Verify SystemApiKey table exists:**
   ```bash
   npx prisma studio
   ```
   Open Prisma Studio and check if `SystemApiKey` model exists

3. **Run migrations if needed:**
   ```bash
   npx prisma migrate dev
   ```

4. **Check encryption key:**
   Make sure `ENCRYPTION_KEY` is set in `.env`:
   ```bash
   npm run generate-encryption-key
   ```

---

### 7. **Testing Web Search Directly**

Test web search independently of the chat:

```bash
npx tsx scripts/test-web-search.ts
```

This will run several test queries and show you exactly what's working/failing.

---

## Configuration Checklist

Use this checklist to verify your setup:

- [ ] `.env` file exists (copy from `env.sample`)
- [ ] `BRAVE_API_KEY` or `SERP_API_KEY` is set in `.env`
- [ ] `ENCRYPTION_KEY` is set (if using database storage)
- [ ] Database is running and migrations are applied
- [ ] Development server has been restarted after adding keys
- [ ] API keys are marked as "Active" (if using admin panel)
- [ ] Test script runs successfully: `npx tsx scripts/check-web-search-setup.ts`

---

## Still Not Working?

If you've followed all steps and web search still doesn't work:

1. **Check your terminal/console for errors:**
   - Look for red error messages
   - Check for API key validation errors
   - Look for network/connection issues

2. **Try the test script with verbose logging:**
   ```bash
   DEBUG=* npx tsx scripts/test-web-search.ts
   ```

3. **Verify API keys are valid:**
   - Log into Brave Search / SERP API dashboard
   - Check if your account is active
   - Verify you haven't exceeded rate limits

4. **Check if the query should trigger search:**
   - Use explicit search phrases: "search for...", "look up..."
   - Ask about current events: "latest news about..."
   - Ask factual questions: "what is...", "who invented..."

5. **Manual test via cURL:**
   
   **Brave:**
   ```bash
   curl -H "Accept: application/json" \
        -H "X-Subscription-Token: YOUR_BRAVE_KEY" \
        "https://api.search.brave.com/res/v1/web/search?q=test"
   ```
   
   **SERP:**
   ```bash
   curl "https://serpapi.com/search?q=test&api_key=YOUR_SERP_KEY"
   ```

---

## Performance Tips

- **Brave Search** is generally faster and has higher rate limits
- Use **SERP API** as a fallback if Brave fails
- Web search adds ~500-2000ms latency to responses
- Results are cached in the conversation context

---

## Environment Variable Examples

**Minimal .env for web search:**
```env
# Database
DATABASE_URL="postgresql://user:pass@localhost:5432/lea_browser"

# LLM APIs (required)
OPENAI_API_KEY="sk-..."
ANTHROPIC_API_KEY="sk-ant-..."

# Web Search (at least one required for search functionality)
BRAVE_API_KEY="BSA..."
SERP_API_KEY="..."

# Encryption (required if using database API key storage)
ENCRYPTION_KEY="..."
```

---

## Summary of Changes Made

### 1. **More Aggressive Query Classification**
   - Now defaults to YES for web search on most queries
   - Only skips very short/simple conversational queries
   - Improved patterns for detecting search-worthy questions

### 2. **Better Logging**
   - Clear visual separators in console
   - Shows exactly which API keys are found/missing
   - Detailed success/failure messages
   - Helpful error messages with next steps

### 3. **Environment Setup**
   - Updated `env.sample` with web search API keys
   - Added encryption key documentation
   - Clear comments on where to get API keys

### 4. **Diagnostic Tools**
   - `check-web-search-setup.ts` - Validates configuration
   - `test-web-search.ts` - Tests search functionality
   - Improved error messages throughout

---

## Need Help?

If you're still having issues after following this guide:
1. Run the diagnostic script and save the output
2. Check the console logs for specific error messages
3. Verify your API keys are valid and active
4. Make sure you've restarted the dev server after configuration changes

