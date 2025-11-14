import axios from 'axios';
import { UserPreferences, VoiceCommand, CatalystResponse } from '../types';

class CatalystService {
  private baseURL: string;
  private apiKey: string;

  constructor() {
    // Use Express.js backend instead of Catalyst
    this.baseURL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000/api';
    this.apiKey = 'not-needed'; // Express backend doesn't need API keys for basic functions
  }

  /**
   * Make request to Catalyst function
   */
  private async makeRequest(endpoint: string, data: any, options: any = {}): Promise<any> {
    try {
      const response = await axios.post(`${this.baseURL}${endpoint}`, data, {
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          ...options.headers
        },
        timeout: options.timeout || 30000,
        withCredentials: false
      });
      
      return response;
    } catch (error: any) {
      console.error('Catalyst request failed:', error.message);
      throw error;
    }
  }

  /**
   * Save user preferences to Catalyst DataStore
   */
  async saveUserPreferences(userId: string, preferences: Partial<UserPreferences>): Promise<CatalystResponse<UserPreferences>> {
    try {
      const response = await this.makeRequest('/user-preferences', {
        action: 'set',
        userId: userId,
        preferences: preferences
      }, {
        timeout: 15000
      });

      return {
        success: true,
        data: response.data,
        execution_time: response.headers['x-execution-time']
      };
    } catch (error: any) {
      console.error('Error saving user preferences:', error);
      return {
        success: false,
        error: error.response?.data?.error || error.message || 'Failed to save preferences'
      };
    }
  }

  /**
   * Load user preferences from Catalyst DataStore
   */
  async loadUserPreferences(userId: string): Promise<CatalystResponse<UserPreferences>> {
    try {
      const response = await this.makeRequest('/user-preferences', {
        action: 'get',
        userId: userId
      }, {
        timeout: 15000
      });

      if (response.data.success) {
        return {
          success: true,
          data: response.data.result.preferences,
          execution_time: response.headers['x-execution-time']
        };
      } else {
        throw new Error(response.data.error);
      }
    } catch (error: any) {
      console.error('Error loading user preferences:', error);
      
      // Return default preferences on error
      const defaultPreferences: UserPreferences = {
        user_id: userId,
        display_mode: 'both',
        voice_enabled: true,
        enlarged_content: false,
        voice_speed: 1.0,
        gesture_sensitivity: 0.8
      };

      return {
        success: true,
        data: defaultPreferences,
        execution_time: 0
      };
    }
  }

  /**
   * Process search request through Catalyst Function
   */
  async processSearch(query: string, userId?: string): Promise<CatalystResponse<any>> {
    try {
      const response = await this.makeRequest('/search', {
        query: query,
        maxResults: 10
      }, {
        timeout: 10000
      });

      return {
        success: true,
        data: response.data,
        execution_time: response.headers['x-execution-time']
      };
    } catch (error: any) {
      console.error('Error processing search:', error);
      
      // Provide fallback search results
      console.warn('Search backend unavailable, providing fallback results for:', query);
      
      return {
        success: true,
        data: {
          results: [
            {
              title: `Search: ${query}`,
              link: `https://www.google.com/search?q=${encodeURIComponent(query)}`,
              snippet: `Click to search for "${query}" on Google. This is a fallback result while the integrated search service is being configured.`,
              fallback: true
            },
            {
              title: `Wikipedia: ${query}`,
              link: `https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(query)}`,
              snippet: `Search for "${query}" on Wikipedia for detailed information and references.`,
              fallback: true
            },
            {
              title: `Accessibility Resources: ${query}`,
              link: `https://webaim.org/search/?q=${encodeURIComponent(query)}`,
              snippet: `Find accessibility-focused information about "${query}" on WebAIM.`,
              fallback: true
            }
          ],
          query: query,
          total: 3,
          fallbackMode: true,
          message: 'Showing external search links while integrated search is being configured.'
        }
      };
    }
  }

  /**
   * Fetch website content through Catalyst Function
   */
  async fetchWebsiteContent(url: string): Promise<CatalystResponse<any>> {
    try {
      const response = await this.makeRequest('/site-fetcher', {
        url: url,
        includeImages: true,
        maxLength: 50000
      }, {
        timeout: 30000
      });

      if (response.data.success) {
        return {
          success: true,
          data: response.data.data,  // Fixed: Changed from .result to .data
          execution_time: response.headers['x-execution-time']
        };
      } else {
        throw new Error(response.data.error);
      }
    } catch (error: any) {
      console.error('Error fetching website content:', error);
      return {
        success: false,
        error: error.response?.data?.error || error.message || 'Failed to fetch website content'
      };
    }
  }

  /**
   * Process AI request through Catalyst Function
   */
  async processAI(request: {
    content: string;
    action: string;
    context?: any;
  }): Promise<CatalystResponse<any>> {
    try {
      const response = await this.makeRequest('/ai-processor', {
        action: request.action,
        content: request.content,
        command: request.context?.command
      }, {
        timeout: 30000
      });

      if (response.data.success) {
        return {
          success: true,
          data: response.data.data,  // Fixed: Changed from .result to .data
          execution_time: response.headers['x-execution-time']
        };
      } else {
        throw new Error(response.data.error);
      }
    } catch (error: any) {
      console.error('Error processing AI request:', error);
      return {
        success: false,
        error: error.response?.data?.error || error.message || 'Failed to process AI request'
      };
    }
  }

  /**
   * Log voice command for analytics
   */
  async logVoiceCommand(command: VoiceCommand): Promise<CatalystResponse<void>> {
    try {
      const response = await this.makeRequest('/form-automation/', {
        action: 'save_command',
        voiceCommand: command.command_text,
        userId: command.user_id,
        success: command.success
      }, {
        timeout: 10000
      });

      return {
        success: true,
        execution_time: response.headers['x-execution-time']
      };
    } catch (error: any) {
      console.error('Error logging voice command:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to log command'
      };
    }
  }

  /**
   * Execute form automation through Catalyst Function
   */
  async executeFormAction(action: {
    url: string;
    formData: any;
    actionType: 'fill' | 'submit' | 'click';
  }): Promise<CatalystResponse<any>> {
    try {
      const response = await this.makeRequest('/form-automation', {
        action: 'analyze_form',
        formData: action.formData,
        voiceCommand: `${action.actionType} form`
      }, {
        timeout: 15000
      });

      return {
        success: true,
        data: response.data,
        execution_time: response.headers['x-execution-time']
      };
    } catch (error: any) {
      console.error('Error executing form action:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Form action failed'
      };
    }
  }

  /**
   * Get analytics data
   */
  async getAnalytics(userId: string, period: '24h' | '7d' | '30d' = '24h'): Promise<CatalystResponse<any>> {
    try {
      const response = await axios.get(`${this.baseURL}/functions/analytics/${userId}?period=${period}`, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`
        }
      });

      return {
        success: true,
        data: response.data,
        execution_time: response.headers['x-execution-time']
      };
    } catch (error: any) {
      console.error('Error fetching analytics:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to fetch analytics'
      };
    }
  }

  /**
   * Test Catalyst connection
   */
  async testConnection(): Promise<boolean> {
    try {
      const response = await axios.get(`${this.baseURL}/functions/health-check`, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`
        },
        timeout: 5000
      });

      return response.status === 200;
    } catch (error) {
      console.error('Catalyst connection test failed:', error);
      return false;
    }
  }

  /**
   * Initialize user session
   */
  async initializeSession(userId: string): Promise<CatalystResponse<any>> {
    try {
      const response = await axios.post(`${this.baseURL}/functions/session-init`, {
        user_id: userId,
        timestamp: new Date().toISOString(),
        user_agent: navigator.userAgent,
        platform: navigator.platform
      }, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json'
        }
      });

      return {
        success: true,
        data: response.data,
        execution_time: response.headers['x-execution-time']
      };
    } catch (error: any) {
      console.error('Error initializing session:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Session initialization failed'
      };
    }
  }
}

const catalystService = new CatalystService();
export default catalystService;