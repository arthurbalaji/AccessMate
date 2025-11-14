import axios from 'axios';
import { SearchResult, SearchResponse } from '../types';

class GoogleSearchService {
  private apiKey: string;
  private searchEngineId: string;
  private baseURL: string;

  constructor() {
    this.apiKey = process.env.REACT_APP_GOOGLE_SEARCH_API_KEY || 'AIzaSyDEQU6cmh9OggRvac0CFYN5LU7V93zyC7k';
    this.searchEngineId = process.env.REACT_APP_GOOGLE_SEARCH_ENGINE_ID || 'f58e2bb572bde4b33';
    this.baseURL = 'https://www.googleapis.com/customsearch/v1';
  }

  /**
   * Perform a voice-driven web search
   */
  async search(query: string, numResults: number = 10): Promise<SearchResult[]> {
    try {
      const response = await axios.get(this.baseURL, {
        params: {
          key: this.apiKey,
          cx: this.searchEngineId,
          q: query,
          num: numResults,
          safe: 'active', // Safe search for accessibility users
          fields: 'items(title,link,snippet,displayLink,formattedUrl),searchInformation(totalResults,searchTime)'
        }
      });

      if (!response.data.items) {
        return [];
      }

      return response.data.items.map((item: any) => ({
        title: this.cleanText(item.title || ''),
        link: item.link || '',
        snippet: this.cleanText(item.snippet || ''),
        displayLink: item.displayLink || '',
        formattedUrl: item.formattedUrl || ''
      }));
    } catch (error) {
      console.error('Google Search API error:', error);
      throw new Error('Failed to perform search');
    }
  }

  /**
   * Search for accessible websites specifically
   */
  async searchAccessible(query: string): Promise<SearchResult[]> {
    const accessibilityKeywords = 'accessible OR "screen reader" OR "disability friendly"';
    const enhancedQuery = `${query} ${accessibilityKeywords}`;
    return this.search(enhancedQuery, 8);
  }

  /**
   * Get search suggestions based on voice input
   */
  async getSearchSuggestions(partialQuery: string): Promise<string[]> {
    try {
      // Use Google's autocomplete API (if available) or return query variations
      const suggestions = [
        partialQuery,
        `${partialQuery} tutorial`,
        `${partialQuery} guide`,
        `${partialQuery} help`,
        `how to ${partialQuery}`,
        `what is ${partialQuery}`
      ];

      return suggestions.filter((suggestion, index, self) => 
        self.indexOf(suggestion) === index
      );
    } catch (error) {
      console.error('Error getting search suggestions:', error);
      return [partialQuery];
    }
  }

  /**
   * Search for specific content types (news, images, videos)
   */
  async searchByType(query: string, type: 'news' | 'images' | 'videos' = 'news'): Promise<SearchResult[]> {
    try {
      let searchType = '';
      switch (type) {
        case 'news':
          searchType = 'nws';
          break;
        case 'images':
          searchType = 'image';
          break;
        case 'videos':
          searchType = 'video';
          break;
      }

      const response = await axios.get(this.baseURL, {
        params: {
          key: this.apiKey,
          cx: this.searchEngineId,
          q: query,
          searchType: searchType,
          num: 8,
          safe: 'active'
        }
      });

      if (!response.data.items) {
        return [];
      }

      return response.data.items.map((item: any) => ({
        title: this.cleanText(item.title),
        link: item.link,
        snippet: this.cleanText(item.snippet || ''),
        displayLink: item.displayLink,
        formattedUrl: item.formattedUrl
      }));
    } catch (error) {
      console.error('Typed search error:', error);
      return [];
    }
  }

  /**
   * Clean and format text for accessibility
   */
  private cleanText(text: string): string {
    if (!text || typeof text !== 'string') {
      return '';
    }
    
    return text
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Format search results for voice reading
   */
  formatForVoice(results: SearchResult[]): string {
    if (results.length === 0) {
      return 'No search results found. Please try a different search term.';
    }

    let voiceText = `Found ${results.length} results. Here are the top results:\n\n`;
    
    results.forEach((result, index) => {
      voiceText += `Result ${index + 1}: ${result.title}. `;
      voiceText += `${result.snippet} `;
      voiceText += `From ${result.displayLink}.\n\n`;
    });

    voiceText += 'Say the number of the result you want to visit, or say "more results" to hear additional options.';
    
    return voiceText;
  }

  /**
   * Get domain reputation for safety (basic implementation)
   */
  async getDomainSafety(url: string): Promise<{
    isSafe: boolean;
    reputation: 'high' | 'medium' | 'low' | 'unknown';
    accessibilityScore?: number;
  }> {
    try {
      const domain = new URL(url).hostname;
      
      // List of known accessible and safe domains
      const trustedDomains = [
        'wikipedia.org',
        'gov.uk',
        'gov.ca',
        'edu',
        'nhs.uk',
        'accessibility.gov',
        'webaim.org',
        'a11yproject.com'
      ];

      const isTrusted = trustedDomains.some(trusted => 
        domain.includes(trusted)
      );

      return {
        isSafe: true, // Basic implementation - could integrate with safety APIs
        reputation: isTrusted ? 'high' : 'medium',
        accessibilityScore: isTrusted ? 90 : undefined
      };
    } catch (error) {
      return {
        isSafe: true,
        reputation: 'unknown'
      };
    }
  }
}

const googleSearchService = new GoogleSearchService();
export default googleSearchService;