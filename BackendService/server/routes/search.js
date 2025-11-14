const express = require('express');
const axios = require('axios');
const router = express.Router();

/**
 * Google Custom Search API endpoint
 * Handles search requests with accessibility focus
 */
router.post('/', async (req, res) => {
  try {
    const { query, maxResults = 10 } = req.body;

    if (!query || query.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Query parameter is required'
      });
    }

    const API_KEY = process.env.GOOGLE_API_KEY;
    const SEARCH_ENGINE_ID = process.env.GOOGLE_SEARCH_ENGINE_ID;

    if (!API_KEY || !SEARCH_ENGINE_ID) {
      return res.status(500).json({
        success: false,
        error: 'Google Search API configuration missing'
      });
    }

    const searchUrl = `https://www.googleapis.com/customsearch/v1?key=${API_KEY}&cx=${SEARCH_ENGINE_ID}&q=${encodeURIComponent(query)}&num=${Math.min(maxResults, 10)}`;

    console.log('Making Google Search API request:', {
      query: query,
      maxResults: maxResults,
      url: searchUrl.replace(API_KEY, '[HIDDEN]')
    });

    const searchResponse = await axios.get(searchUrl, {
      timeout: 10000
    });

    if (!searchResponse.data.items) {
      return res.json({
        success: true,
        data: {
          query: query,
          results: [],
          totalResults: 0,
          searchTime: 0
        }
      });
    }

    const results = searchResponse.data.items.map(item => ({
      title: item.title,
      link: item.link,
      snippet: item.snippet,
      displayLink: item.displayLink,
      formattedUrl: item.formattedUrl
    }));

    res.json({
      success: true,
      data: {
        query: query,
        results: results,
        totalResults: parseInt(searchResponse.data.searchInformation?.totalResults || '0'),
        searchTime: parseFloat(searchResponse.data.searchInformation?.searchTime || '0')
      }
    });

  } catch (error) {
    console.error('Search API Error:', error.message);
    
    if (error.response) {
      console.error('API Response Error:', error.response.data);
      return res.status(error.response.status).json({
        success: false,
        error: 'Google Search API error',
        details: error.response.data
      });
    }

    res.status(500).json({
      success: false,
      error: 'Search request failed',
      message: error.message
    });
  }
});

module.exports = router;