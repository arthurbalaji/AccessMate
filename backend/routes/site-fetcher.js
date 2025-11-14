const express = require('express');
const axios = require('axios');
const cheerio = require('cheerio');
const router = express.Router();

/**
 * Site Fetcher endpoint
 * Fetches and processes website content with accessibility enhancements
 */
router.post('/', async (req, res) => {
  try {
    console.log('Site-fetcher received request:', JSON.stringify(req.body, null, 2));
    
    const { url, includeImages = true, maxLength = 5000 } = req.body;

    if (!url) {
      console.error('Site-fetcher: No URL provided');
      return res.status(400).json({
        success: false,
        error: 'URL parameter is required'
      });
    }

    // Validate URL format
    let targetUrl;
    try {
      targetUrl = new URL(url.startsWith('http') ? url : `https://${url}`);
    } catch (urlError) {
      console.error('Site-fetcher: Invalid URL format:', url, urlError.message);
      return res.status(400).json({
        success: false,
        error: 'Invalid URL format'
      });
    }

    console.log('Site-fetcher: Fetching website:', targetUrl.href);

    // Fetch the website content
    const response = await axios.get(targetUrl.href, {
      timeout: 15000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
        'Accept-Encoding': 'gzip, deflate, br',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1'
      },
      maxRedirects: 5
    });

    const html = response.data;
    const $ = cheerio.load(html);

    // Remove scripts, styles, and other non-content elements
    $('script, style, nav, footer, aside, .advertisement, .ads, .social-media').remove();

    // Extract page information
    const pageInfo = {
      title: $('title').text().trim() || $('h1').first().text().trim() || 'Untitled Page',
      description: $('meta[name="description"]').attr('content') || 
                  $('meta[property="og:description"]').attr('content') || 
                  '',
      url: targetUrl.href,
      favicon: $('link[rel="icon"]').attr('href') || $('link[rel="shortcut icon"]').attr('href') || ''
    };

    // Extract main content
    let mainContent = '';
    const contentSelectors = [
      'main', 'article', '.main-content', '.content', '.post-content', 
      '.entry-content', '[role="main"]', '.container'
    ];

    for (const selector of contentSelectors) {
      const content = $(selector).first();
      if (content.length > 0 && content.text().trim().length > 100) {
        mainContent = content.text().trim();
        break;
      }
    }

    // Fallback to body content if no main content found
    if (!mainContent) {
      mainContent = $('body').text().trim();
    }

    // Clean and limit content length
    mainContent = mainContent
      .replace(/\s+/g, ' ')
      .replace(/\n+/g, '\n')
      .trim()
      .substring(0, maxLength);

    // Extract links
    const links = [];
    $('a[href]').each((i, elem) => {
      const href = $(elem).attr('href');
      const text = $(elem).text().trim();
      if (href && text && !href.startsWith('#') && !href.startsWith('javascript:')) {
        try {
          const absoluteUrl = new URL(href, targetUrl.href);
          links.push({
            text: text,
            url: absoluteUrl.href,
            isExternal: absoluteUrl.hostname !== targetUrl.hostname
          });
        } catch (e) {
          // Ignore invalid URLs
        }
      }
    });

    // Extract images (if requested)
    const images = [];
    if (includeImages) {
      $('img[src]').each((i, elem) => {
        const src = $(elem).attr('src');
        const alt = $(elem).attr('alt') || '';
        if (src && !src.startsWith('data:')) {
          try {
            const absoluteUrl = new URL(src, targetUrl.href);
            images.push({
              url: absoluteUrl.href,
              alt: alt,
              title: $(elem).attr('title') || ''
            });
          } catch (e) {
            // Ignore invalid URLs
          }
        }
      });
    }

    // Extract form elements
    const forms = [];
    $('form').each((i, elem) => {
      const form = $(elem);
      const inputs = [];
      
      form.find('input, textarea, select').each((j, inputElem) => {
        const input = $(inputElem);
        inputs.push({
          type: input.attr('type') || input.prop('tagName').toLowerCase(),
          name: input.attr('name') || '',
          id: input.attr('id') || '',
          placeholder: input.attr('placeholder') || '',
          label: input.closest('label').text().trim() || 
                 $(`label[for="${input.attr('id')}"]`).text().trim() || '',
          required: input.prop('required') || false
        });
      });

      if (inputs.length > 0) {
        forms.push({
          action: form.attr('action') || '',
          method: form.attr('method') || 'GET',
          inputs: inputs
        });
      }
    });

    const processedContent = {
      pageInfo: pageInfo,
      content: mainContent,
      links: links.slice(0, 50), // Limit to first 50 links
      images: images.slice(0, 20), // Limit to first 20 images
      forms: forms,
      wordCount: mainContent.split(/\s+/).length,
      contentLength: mainContent.length,
      fetchedAt: new Date().toISOString()
    };

    console.log('Site-fetcher: Successfully processed content:', {
      title: processedContent.pageInfo.title,
      contentLength: processedContent.contentLength,
      linksCount: processedContent.links.length,
      hasContent: !!processedContent.content && processedContent.content.trim().length > 0
    });

    res.json({
      success: true,
      data: processedContent
    });

  } catch (error) {
    console.error('Site Fetcher Error:', error.message);
    
    if (error.code === 'ENOTFOUND') {
      return res.status(404).json({
        success: false,
        error: 'Website not found',
        message: 'The requested website could not be reached'
      });
    }

    if (error.code === 'ECONNRESET' || error.code === 'ETIMEDOUT') {
      return res.status(408).json({
        success: false,
        error: 'Request timeout',
        message: 'The website took too long to respond'
      });
    }

    res.status(500).json({
      success: false,
      error: 'Failed to fetch website content',
      message: error.message
    });
  }
});

module.exports = router;