/**
 * Web Search Service
 * Integrates Brave Search and SERP API for web search functionality
 */

import { getSystemApiKey } from './system-api-keys';

export interface WebSearchResult {
  title: string;
  url: string;
  snippet: string;
  favicon?: string;
  thumbnail?: string;
  source: 'brave' | 'serp';
}

export interface WebSearchResponse {
  results: WebSearchResult[];
  query: string;
  source: 'brave' | 'serp' | 'mixed';
  totalResults?: number;
}

/**
 * Generate a favicon URL from a domain
 */
function generateFaviconUrl(url: string): string {
  try {
    const domain = new URL(url).hostname;
    return `https://www.google.com/s2/favicons?domain=${domain}&sz=32`;
  } catch {
    return '';
  }
}

/**
 * Extract domain from URL for display
 */
function extractDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

/**
 * Search using Brave Search API
 */
async function searchBrave(
  query: string,
  apiKey: string,
  numResults: number = 5
): Promise<WebSearchResponse> {
  console.log(`🔍 [Brave Search] Searching for: "${query}"`);

  try {
    const url = new URL('https://api.search.brave.com/res/v1/web/search');
    url.searchParams.set('q', query);
    url.searchParams.set('count', numResults.toString());
    url.searchParams.set('text_decorations', 'true');
    url.searchParams.set('search_lang', 'en');
    url.searchParams.set('country', 'US');
    url.searchParams.set('safesearch', 'moderate');
    url.searchParams.set('freshness', 'pw'); // Past week

    const response = await fetch(url.toString(), {
      headers: {
        'Accept': 'application/json',
        'Accept-Encoding': 'gzip',
        'X-Subscription-Token': apiKey,
      },
    });

    if (!response.ok) {
      throw new Error(`Brave API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    
    const results: WebSearchResult[] = (data.web?.results || [])
      .filter((result: any) => result.url && result.title && result.description)
      .map((result: any) => ({
        title: result.title,
        url: result.url,
        snippet: result.description,
        favicon: result.profile?.img || generateFaviconUrl(result.url),
        thumbnail: result.thumbnail?.src,
        source: 'brave' as const,
      }))
      .slice(0, numResults);

    console.log(`✅ [Brave Search] Found ${results.length} results`);

    return {
      results,
      query,
      source: 'brave',
      totalResults: data.web?.results?.length || 0,
    };
  } catch (error) {
    console.error('❌ [Brave Search] Error:', error);
    throw error;
  }
}

/**
 * Search using SERP API (Google)
 */
async function searchSERP(
  query: string,
  apiKey: string,
  numResults: number = 5
): Promise<WebSearchResponse> {
  console.log(`🔍 [SERP API] Searching for: "${query}"`);

  try {
    const url = new URL('https://serpapi.com/search');
    url.searchParams.set('q', query);
    url.searchParams.set('api_key', apiKey);
    url.searchParams.set('engine', 'google');
    url.searchParams.set('num', numResults.toString());
    url.searchParams.set('gl', 'us');
    url.searchParams.set('hl', 'en');

    const response = await fetch(url.toString());

    if (!response.ok) {
      throw new Error(`SERP API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    
    const results: WebSearchResult[] = (data.organic_results || [])
      .filter((result: any) => result.link && result.title && result.snippet)
      .map((result: any) => ({
        title: result.title,
        url: result.link,
        snippet: result.snippet,
        favicon: generateFaviconUrl(result.link),
        thumbnail: result.thumbnail,
        source: 'serp' as const,
      }))
      .slice(0, numResults);

    console.log(`✅ [SERP API] Found ${results.length} results`);

    return {
      results,
      query,
      source: 'serp',
      totalResults: data.organic_results?.length || 0,
    };
  } catch (error) {
    console.error('❌ [SERP API] Error:', error);
    throw error;
  }
}

/**
 * Main web search function with automatic fallback
 * Tries Brave first, falls back to SERP if Brave fails
 */
export async function searchWeb(
  query: string,
  numResults: number = 5
): Promise<WebSearchResponse> {
  console.log(`\n🌐 [Web Search] ==========================================`);
  console.log(`🌐 [Web Search] Starting search for: "${query}"`);
  console.log(`🌐 [Web Search] Requested results: ${numResults}`);

  try {
    // Get API keys
    console.log(`🔑 [Web Search] Checking for API keys...`);
    const braveKey = await getSystemApiKey('brave');
    const serpKey = await getSystemApiKey('serp');

    console.log(`🔑 [Web Search] Brave API Key: ${braveKey ? '✅ Found' : '❌ Not found'}`);
    console.log(`🔑 [Web Search] SERP API Key: ${serpKey ? '✅ Found' : '❌ Not found'}`);

    if (!braveKey && !serpKey) {
      const errorMsg = 'No web search API keys configured. Please set BRAVE_API_KEY or SERP_API_KEY in your environment or add them via the admin panel (/admin/system-api-keys)';
      console.error(`❌ [Web Search] ${errorMsg}`);
      throw new Error(errorMsg);
    }

    // Try Brave first (preferred)
    if (braveKey) {
      console.log(`🔍 [Web Search] Attempting Brave Search...`);
      try {
        const results = await searchBrave(query, braveKey, numResults);
        if (results.results.length > 0) {
          console.log(`✅ [Web Search] SUCCESS via Brave! Found ${results.results.length} results`);
          console.log(`🌐 [Web Search] ==========================================\n`);
          return results;
        }
        console.log('⚠️  [Web Search] Brave returned no results, trying SERP...');
      } catch (error) {
        console.error('❌ [Web Search] Brave failed:', error instanceof Error ? error.message : error);
        console.log('🔄 [Web Search] Attempting SERP fallback...');
      }
    } else {
      console.log(`⏭️  [Web Search] Skipping Brave (no API key), trying SERP...`);
    }

    // Fall back to SERP
    if (serpKey) {
      console.log(`🔍 [Web Search] Attempting SERP API...`);
      const results = await searchSERP(query, serpKey, numResults);
      console.log(`✅ [Web Search] SUCCESS via SERP! Found ${results.results.length} results`);
      console.log(`🌐 [Web Search] ==========================================\n`);
      return results;
    }

    const errorMsg = 'All web search APIs failed or returned no results';
    console.error(`❌ [Web Search] ${errorMsg}`);
    console.log(`🌐 [Web Search] ==========================================\n`);
    throw new Error(errorMsg);
  } catch (error) {
    console.error('❌ [Web Search] Fatal error:', error);
    console.log(`🌐 [Web Search] ==========================================\n`);
    throw error;
  }
}

/**
 * Format web search results for LLM context
 */
export function formatWebResults(results: WebSearchResult[], query: string): string {
  if (results.length === 0) {
    return '';
  }

  let formatted = `\n\n# Web Search Results for: "${query}"\n\n`;
  formatted += `Found ${results.length} relevant results:\n\n`;

  results.forEach((result, index) => {
    formatted += `[${index + 1}] ${result.title}\n`;
    formatted += `Source: ${extractDomain(result.url)}\n`;
    formatted += `Content: ${result.snippet}\n`;
    formatted += `URL: ${result.url}\n\n`;
  });

  formatted += `\n## IMPORTANT: Enhanced Response Format\n`;
  formatted += `- When citing sources, use numbered references like [1], [2], etc.\n`;
  formatted += `- For each article summary, include a "Read More" link at the end\n`;
  formatted += `- Format: "Article summary text... [Read More](URL)"\n`;
  formatted += `- Highlight key terms from the search query using **bold** formatting\n`;
  formatted += `- Example: "According to recent reports [1], **AI-generated** content..."\n`;
  formatted += `- The sources will be displayed separately below your response\n`;
  formatted += `- Keep your response natural and conversational\n`;
  formatted += `- Use **bold** to emphasize important keywords from the user's query\n`;

  return formatted;
}

/**
 * Extract source citations from search results
 */
export function extractSources(results: WebSearchResult[]): Array<{
  title: string;
  url: string;
  domain: string;
  favicon?: string;
}> {
  return results.map((result) => ({
    title: result.title,
    url: result.url,
    domain: extractDomain(result.url),
    favicon: result.favicon,
  }));
}

