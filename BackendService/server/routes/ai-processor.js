const express = require('express');
const axios = require('axios');
const router = express.Router();

/**
 * AI Processor endpoint
 * Handles DeepSeek AI API requests for content processing
 */
router.post('/', async (req, res) => {
  try {
    console.log('AI Processor request body:', JSON.stringify(req.body, null, 2));
    
    const { action, content, context = '', options = {} } = req.body;

    if (!action) {
      return res.status(400).json({
        success: false,
        error: 'Action parameter is required'
      });
    }

    if (!content || content.trim() === '') {
      return res.status(400).json({
        success: false,
        error: 'Content parameter is required and cannot be empty'
      });
    }

    const API_KEY = process.env.DEEPSEEK_API_KEY;
    if (!API_KEY) {
      return res.status(500).json({
        success: false,
        error: 'DeepSeek API key not configured'
      });
    }

    let prompt = '';
    let maxTokens = 500;

    switch (action) {
      case 'summarize':
        prompt = `Please provide a concise, accessible summary of the following content for users with visual impairments. Focus on key information and structure it clearly:\n\nContent: ${content}`;
        maxTokens = 300;
        break;

      case 'simplify':
        prompt = `Please rewrite the following content in simple, clear language that is easy to understand for users with cognitive disabilities. Use shorter sentences and common words:\n\nContent: ${content}`;
        maxTokens = 400;
        break;

      case 'extract_keywords':
        prompt = `Extract the most important keywords and key phrases from the following content. List them separated by commas:\n\nContent: ${content}`;
        maxTokens = 100;
        break;

      case 'describe_structure':
        prompt = `Analyze and describe the structure and layout of this webpage content for a user who cannot see it. Include information about headings, sections, lists, and navigation elements:\n\nContent: ${content}`;
        maxTokens = 400;
        break;

      case 'answer_question':
        if (!context) {
          return res.status(400).json({
            success: false,
            error: 'Context is required for question answering'
          });
        }
        prompt = `Based on the following content, please answer this question: "${context}"\n\nContent: ${content}`;
        maxTokens = 300;
        break;

      case 'accessibility_check':
        prompt = `Analyze the following webpage content for accessibility issues and provide recommendations for improvement:\n\nContent: ${content}`;
        maxTokens = 400;
        break;

      default:
        return res.status(400).json({
          success: false,
          error: 'Invalid action. Supported actions: summarize, simplify, extract_keywords, describe_structure, answer_question, accessibility_check'
        });
    }

    console.log('AI Processor: Processing request:', { 
      action, 
      contentLength: content.length,
      contentPreview: content.substring(0, 100) + '...'
    });

    // Make request to DeepSeek API
    const aiResponse = await axios.post('https://api.deepseek.com/v1/chat/completions', {
      model: 'deepseek-chat',
      messages: [
        {
          role: 'system',
          content: 'You are an AI assistant specialized in web accessibility and helping users with disabilities navigate and understand web content. Provide clear, concise, and helpful responses.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      max_tokens: maxTokens,
      temperature: 0.7,
      top_p: 1,
      frequency_penalty: 0,
      presence_penalty: 0
    }, {
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json'
      },
      timeout: 30000
    });

    const aiResult = aiResponse.data.choices[0]?.message?.content;

    if (!aiResult) {
      return res.status(500).json({
        success: false,
        error: 'No response from AI service'
      });
    }

    const result = {
      action: action,
      result: aiResult.trim(),
      originalContentLength: content.length,
      processedAt: new Date().toISOString(),
      tokenUsage: aiResponse.data.usage || {}
    };

    console.log('AI Processor: Successfully processed request:', {
      action,
      resultLength: result.result.length,
      tokenUsage: result.tokenUsage
    });

    res.json({
      success: true,
      data: result
    });

  } catch (error) {
    console.error('AI Processor Error:', error.message);
    
    if (error.response) {
      console.error('AI API Response Error:', error.response.data);
      return res.status(error.response.status).json({
        success: false,
        error: 'AI processing failed',
        details: error.response.data
      });
    }

    res.status(500).json({
      success: false,
      error: 'AI processing request failed',
      message: error.message
    });
  }
});

// Health check for AI service
router.get('/health', (req, res) => {
  res.json({
    success: true,
    service: 'AI Processor',
    status: 'running',
    apiKeyConfigured: !!process.env.DEEPSEEK_API_KEY
  });
});

module.exports = router;