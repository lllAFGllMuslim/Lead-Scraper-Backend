const express = require('express');
const puppeteer = require('puppeteer');
const cheerio = require('cheerio');
const axios = require('axios');
const cors = require('cors');
const rateLimit = require('express-rate-limit');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(express.json());
app.use(cors());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  message: 'Too many requests from this IP, please try again later.'
});
app.use('/api/', limiter);

// Enhanced user agents rotation
const userAgents = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:121.0) Gecko/20100101 Firefox/121.0',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Safari/605.1.15'
];

// Enhanced email and phone regex patterns
const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g;
const phoneRegex = /(?:\+?1[-.\s]?)?\(?([2-9][0-9]{2})\)?[-.\s]?([0-9]{3})[-.\s]?([0-9]{4})\b/g;
const websiteRegex = /(?:https?:\/\/)?(?:www\.)?[a-zA-Z0-9-]+\.[a-zA-Z]{2,}(?:\/[^\s]*)?/g;

class EnhancedBusinessScraper {
  constructor() {
    this.browser = null;
    this.requestDelay = 2000;
  }

  getRandomUserAgent() {
    return userAgents[Math.floor(Math.random() * userAgents.length)];
  }

  async randomDelay(min = 500, max = 1500) {
    const delay = Math.random() * (max - min) + min;
    await new Promise(resolve => setTimeout(resolve, delay));
  }

  async initBrowser() {
    if (!this.browser) {
      console.log('🚀 Launching browser...');
      this.browser = await puppeteer.launch({
        headless: 'new',
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--no-first-run',
          '--no-zygote',
          '--disable-gpu',
          '--disable-features=VizDisplayCompositor',
          '--disable-blink-features=AutomationControlled',
          '--disable-web-security',
          '--disable-features=site-per-process'
        ]
      });
      console.log('✅ Browser launched successfully');
    }
    return this.browser;
  }

  async setupPage(page) {
    console.log('⚙️  Setting up page...');
    
    const viewports = [
      { width: 1366, height: 768 },
      { width: 1920, height: 1080 },
      { width: 1440, height: 900 },
      { width: 1536, height: 864 }
    ];
    const viewport = viewports[Math.floor(Math.random() * viewports.length)];
    await page.setViewport(viewport);
    console.log(`📱 Viewport set to: ${viewport.width}x${viewport.height}`);

    const userAgent = this.getRandomUserAgent();
    await page.setUserAgent(userAgent);
    console.log(`🤖 User agent set: ${userAgent.substring(0, 50)}...`);

    await page.evaluateOnNewDocument(() => {
      Object.defineProperty(navigator, 'webdriver', {
        get: () => undefined,
      });
      delete window.navigator.webdriver;
    });

    await page.setExtraHTTPHeaders({
      'Accept-Language': 'en-US,en;q=0.9',
      'Accept-Encoding': 'gzip, deflate, br',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
      'Connection': 'keep-alive',
      'Upgrade-Insecure-Requests': '1'
    });
    
    console.log('✅ Page setup complete');
  }

  async searchGoogleMaps(query, location) {
    console.log('🗺️  Starting Google Maps search...');
    const browser = await this.initBrowser();
    const page = await browser.newPage();
    
    try {
      await this.setupPage(page);
      await this.randomDelay(1000, 2000);
      
      // Better search query construction
      const searchQuery = `${query} in ${location}`;
      console.log(`🔍 Google Maps search query: "${searchQuery}"`);
      
      // Go to Google Maps with proper search URL
      const mapsUrl = `https://www.google.com/maps/search/${encodeURIComponent(searchQuery)}`;
      console.log(`🌐 Google Maps URL: ${mapsUrl}`);
      
      await page.goto(mapsUrl, {
        waitUntil: 'networkidle2',
        timeout: 30000
      });

      console.log('✅ Google Maps page loaded');
      await this.randomDelay(2000, 3000);
      
      // Wait for results to load
      try {
        await page.waitForSelector('[role="main"]', { timeout: 10000 });
        console.log('✅ Search results container found');
      } catch (e) {
        console.log('⚠️  Results container not found, continuing anyway');
      }

      // Scroll to load more results
      console.log('📜 Scrolling to load more results...');
      await page.evaluate(() => {
        const scrollableDiv = document.querySelector('[role="main"]');
        if (scrollableDiv) {
          for (let i = 0; i < 3; i++) {
            scrollableDiv.scrollTop += 300;
          }
        }
      });

      await this.randomDelay(3000, 4000);

      // Enhanced business extraction with multiple strategies
      console.log('🔍 Extracting business information...');
      const businesses = await page.evaluate(() => {
        const results = [];
        
        // Multiple selector strategies for different Google Maps layouts
        const containerSelectors = [
          'div[role="article"]',
          'div[data-result-index]',
          'div[jsaction*="pane.resultItem"]',
          'div[class*="result"]'
        ];
        
        let listings = [];
        for (const selector of containerSelectors) {
          listings = document.querySelectorAll(selector);
          console.log(`Trying selector "${selector}": found ${listings.length} listings`);
          if (listings.length > 0) break;
        }
        
        console.log(`Processing ${listings.length} Google Maps listings...`);
        
        listings.forEach((listing, index) => {
          if (index >= 50) return; // Get more results
          
          try {
            // Enhanced name extraction with multiple strategies
            let name = '';
            const nameSelectors = [
              'h3[class*="fontHeadlineSmall"]',
              'div[class*="fontHeadlineSmall"]',
              'h3 span',
              '[data-value="Business name"]',
              'div[role="button"] span[style*="font-weight"]',
              'a[data-value="Business name"]',
              '.section-result-title',
              '.section-result-location'
            ];
            
            for (const selector of nameSelectors) {
              const nameEl = listing.querySelector(selector);
              if (nameEl && nameEl.textContent.trim()) {
                name = nameEl.textContent.trim();
                break;
              }
            }
            
            if (!name) {
              // Try getting text from any heading element
              const headings = listing.querySelectorAll('h1, h2, h3, h4');
              for (const heading of headings) {
                if (heading.textContent.trim()) {
                  name = heading.textContent.trim();
                  break;
                }
              }
            }
            
            if (!name) {
              console.log(`Skipping listing ${index}: no name found`);
              return;
            }
            
            // Enhanced address extraction
            let address = '';
            const addressSelectors = [
              '[data-value="Address"]',
              'div[style*="color:#70757a"]',
              'span[style*="color:#70757a"]',
              '.section-result-details',
              'div[class*="fontBodyMedium"]'
            ];
            
            for (const selector of addressSelectors) {
              const addressEl = listing.querySelector(selector);
              if (addressEl && addressEl.textContent.trim() && 
                  !addressEl.textContent.includes('★') &&
                  !addressEl.textContent.includes('$')) {
                address = addressEl.textContent.trim();
                break;
              }
            }
            
            // Enhanced phone extraction
            let phone = '';
            const phoneSelectors = [
              '[data-value="Phone"]',
              'span[style*="color:#1a73e8"]',
              'button[data-value="Phone"]',
              'a[href^="tel:"]'
            ];
            
            for (const selector of phoneSelectors) {
              const phoneEl = listing.querySelector(selector);
              if (phoneEl) {
                if (phoneEl.href && phoneEl.href.startsWith('tel:')) {
                  phone = phoneEl.href.replace('tel:', '');
                } else if (phoneEl.textContent.trim()) {
                  phone = phoneEl.textContent.trim();
                }
                if (phone) break;
              }
            }
            
            // Extract website
            let website = '';
            const websiteEl = listing.querySelector('a[href*="http"]:not([href*="google"]):not([href*="maps"])');
            if (websiteEl) {
              website = websiteEl.href;
            }
            
            // Get rating if available
            let rating = '';
            const ratingEl = listing.querySelector('span[aria-label*="star"], span[role="img"][aria-label*="star"]');
            if (ratingEl) {
              rating = ratingEl.getAttribute('aria-label') || ratingEl.textContent.trim();
            }
            
            console.log(`Extracted business ${index + 1}: ${name}`);
            
            results.push({
              name: name,
              address: address || '',
              phone: phone || '',
              website: website || '',
              email: '',
              rating: rating || '',
              source: 'google_maps',
              mapUrl: window.location.href
            });
          } catch (e) {
            console.log(`Error extracting business ${index}:`, e.message);
          }
        });
        
        console.log(`Google Maps extraction complete: ${results.length} businesses found`);
        return results;
      });

      console.log(`📊 Google Maps found ${businesses.length} businesses`);
      return businesses;
    } catch (error) {
      console.error('❌ Google Maps scraping error:', error.message);
      return [];
    } finally {
      await page.close();
    }
  }

  async searchBusinessDirectory(query, location) {
    console.log('📞 Starting enhanced directory search...');
    try {
      await this.randomDelay(500, 1500);
      
      // Multiple search strategies
      const searchQueries = [
        `"${query}" "${location}" contact email phone`,
        `${query} ${location} "contact us" phone email`,
        `${query} near ${location} directory listing contact`
      ];
      
      let allBusinesses = [];
      
      for (const [index, searchQuery] of searchQueries.entries()) {
        console.log(`🔍 Directory search ${index + 1}/3: "${searchQuery}"`);
        
        const searchUrl = `https://www.bing.com/search?q=${encodeURIComponent(searchQuery)}`;
        const userAgent = this.getRandomUserAgent();
        
        try {
          const response = await axios.get(searchUrl, {
            headers: {
              'User-Agent': userAgent,
              'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
              'Accept-Language': 'en-US,en;q=0.9',
              'Accept-Encoding': 'gzip, deflate, br',
              'DNT': '1',
              'Connection': 'keep-alive',
              'Upgrade-Insecure-Requests': '1'
            },
            timeout: 15000
          });
          
          console.log(`✅ Search ${index + 1} response: ${response.status}`);
          
          const $ = cheerio.load(response.data);
          const businesses = [];

          // Extract from Bing search results with enhanced patterns
          $('.b_algo, .b_topborder').each((resultIndex, element) => {
            if (resultIndex >= 30) return;
            
            const $el = $(element);
            const title = $el.find('h2 a, h3 a').text().trim();
            const snippet = $el.find('.b_caption p, .b_caption').text();
            const url = $el.find('h2 a, h3 a').attr('href');
            
            if (!title || !snippet) return;
            
            // Enhanced extraction patterns
            const emailMatches = (snippet + ' ' + title).match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g) || [];
            const phoneMatches = snippet.match(phoneRegex) || [];
            const websiteMatches = snippet.match(websiteRegex) || [];

            // Enhanced email filtering
            const validEmails = emailMatches.filter(email => 
              email &&
              email.length > 5 &&
              !email.toLowerCase().includes('noreply') && 
              !email.toLowerCase().includes('no-reply') &&
              !email.toLowerCase().includes('donotreply') &&
              !email.toLowerCase().includes('example.com') &&
              !email.toLowerCase().includes('test.com') &&
              !email.toLowerCase().includes('sample') &&
              !email.toLowerCase().includes('placeholder') &&
              /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}$/.test(email)
            );
            
            // Clean phone numbers
            const validPhones = phoneMatches.filter(phone => {
              const cleaned = phone.replace(/\D/g, '');
              return cleaned.length >= 10 && cleaned.length <= 11;
            });
            
            if (title && (validEmails.length > 0 || validPhones.length > 0)) {
              const business = {
                name: title,
                address: location,
                phone: validPhones[0] || '',
                email: validEmails[0] || '',
                website: url || websiteMatches[0] || '',
                source: `bing_search_${index + 1}`,
                snippet: snippet.substring(0, 200)
              };
              
              console.log(`✅ Found business: ${business.name} | Email: ${business.email} | Phone: ${business.phone}`);
              businesses.push(business);
            }
          });

          allBusinesses = allBusinesses.concat(businesses);
          await this.randomDelay(1000, 2000); // Delay between searches
          
        } catch (searchError) {
          console.error(`❌ Search ${index + 1} failed:`, searchError.message);
        }
      }

      console.log(`📊 Directory search found ${allBusinesses.length} total businesses`);
      return allBusinesses;
    } catch (error) {
      console.error('❌ Directory search error:', error.message);
      return [];
    }
  }

  async searchYellowPages(query, location) {
    console.log('📄 Starting Yellow Pages search...');
    const browser = await this.initBrowser();
    const page = await browser.newPage();
    
    try {
      await this.setupPage(page);
      
      const searchUrl = `https://www.yellowpages.com/search?search_terms=${encodeURIComponent(query)}&geo_location_terms=${encodeURIComponent(location)}`;
      console.log(`🔍 Yellow Pages URL: ${searchUrl}`);
      
      await page.goto(searchUrl, {
        waitUntil: 'networkidle2',
        timeout: 30000
      });

      await this.randomDelay(2000, 3000);

      const businesses = await page.evaluate(() => {
        const results = [];
        const listings = document.querySelectorAll('.result, .search-results .result-item');
        
        console.log(`Found ${listings.length} Yellow Pages listings`);
        
        listings.forEach((listing, index) => {
          if (index >= 30) return;
          
          try {
            const name = listing.querySelector('.business-name, h3 a, .n')?.textContent?.trim();
            const phone = listing.querySelector('.phones, .phone')?.textContent?.trim();
            const address = listing.querySelector('.address, .adr')?.textContent?.trim();
            const website = listing.querySelector('.track-visit-website')?.href;
            
            if (name && (phone || address)) {
              results.push({
                name,
                address: address || '',
                phone: phone || '',
                website: website || '',
                email: '',
                source: 'yellow_pages'
              });
            }
          } catch (e) {
            console.log(`Error extracting Yellow Pages listing ${index}:`, e.message);
          }
        });
        
        return results;
      });

      console.log(`📊 Yellow Pages found ${businesses.length} businesses`);
      return businesses;
    } catch (error) {
      console.error('❌ Yellow Pages search error:', error.message);
      return [];
    } finally {
      await page.close();
    }
  }

  async enhanceWithWebsiteScraping(business) {
    if (business.email && business.phone) {
      console.log(`⏭️  Skipping ${business.name} - already has email and phone`);
      return business;
    }
    
    console.log(`🌐 Enhancing ${business.name} with website data...`);
    const browser = await this.initBrowser();
    const page = await browser.newPage();
    
    try {
      await this.setupPage(page);
      
      // If we already have a website, scrape it directly
      if (business.website) {
        console.log(`🔗 Scraping existing website: ${business.website}`);
        const contactInfo = await this.scrapeContactFromWebsite(business.website);
        if (contactInfo.email || contactInfo.phone) {
          return {
            ...business,
            email: contactInfo.email || business.email,
            phone: contactInfo.phone || business.phone
          };
        }
      }
      
      // Search for business website
      const searchQueries = [
        `"${business.name}" ${business.address} contact`,
        `"${business.name}" ${business.address.split(',')[0]} phone email`,
        `${business.name.split(' ')[0]} ${business.address.split(',')[0]} contact us`
      ];
      
      for (const searchQuery of searchQueries) {
        try {
          const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(searchQuery)}`;
          console.log(`🔍 Website search: ${searchQuery}`);
          
          await page.goto(searchUrl, {
            waitUntil: 'networkidle2',
            timeout: 20000
          });

          await this.randomDelay(500, 1000);

          const websiteUrls = await page.evaluate(() => {
            const results = [];
            const links = document.querySelectorAll('div[data-header-feature] a[href*="http"], h3 a[href*="http"]');
            
            for (let i = 0; i < Math.min(3, links.length); i++) {
              const url = links[i].href;
              if (!url.includes('google.com') && 
                  !url.includes('facebook.com') && 
                  !url.includes('youtube.com') &&
                  !url.includes('instagram.com') &&
                  !url.includes('linkedin.com') &&
                  !url.includes('twitter.com')) {
                results.push(url);
              }
            }
            return results;
          });

          // Try to scrape contact info from found websites
          for (const url of websiteUrls) {
            try {
              console.log(`🌐 Scraping ${url}...`);
              const contactInfo = await this.scrapeContactFromWebsite(url);
              if (contactInfo.email || contactInfo.phone) {
                console.log(`✅ Found contact info at ${url}:`, contactInfo);
                return {
                  ...business,
                  email: contactInfo.email || business.email,
                  phone: contactInfo.phone || business.phone,
                  website: url
                };
              }
            } catch (error) {
              console.log(`❌ Failed to scrape ${url}:`, error.message);
              continue;
            }
          }
        } catch (searchError) {
          console.log(`❌ Website search failed:`, searchError.message);
        }
      }

      return business;
    } catch (error) {
      console.error(`❌ Website enhancement error for ${business.name}:`, error.message);
      return business;
    } finally {
      await page.close();
    }
  }

  async scrapeContactFromWebsite(url) {
    const browser = await this.initBrowser();
    const page = await browser.newPage();
    
    try {
      await this.setupPage(page);
      await this.randomDelay(300, 800);
      
      await page.goto(url, { 
        waitUntil: 'networkidle2', 
        timeout: 15000 
      });
      
      // Enhanced contact page navigation
      const contactPaths = [
        'a[href*="contact"]',
        'a[href*="Contact"]',
        'a[href*="about"]',
        'a[href*="About"]',
        'a[href*="team"]',
        'a[href*="staff"]',
        'a:contains("Contact")',
        'a:contains("About")',
        'a:contains("Get in touch")',
        'a:contains("Reach us")',
        'a:contains("Email us")',
        '.contact-link',
        '.contact-btn'
      ];
      
      // Try to navigate to contact pages
      for (const selector of contactPaths) {
        try {
          const contactLink = await page.$(selector);
          if (contactLink) {
            console.log(`🔗 Found contact link: ${selector}`);
            await Promise.race([
              contactLink.click(),
              new Promise(resolve => setTimeout(resolve, 5000))
            ]);
            await page.waitForNavigation({ 
              waitUntil: 'networkidle2', 
              timeout: 10000 
            }).catch(() => {});
            break;
          }
        } catch (e) {
          continue;
        }
      }
      
      // Enhanced contact information extraction
      const contactInfo = await page.evaluate(() => {
        // Get all text content and HTML
        const bodyText = document.body.innerText || '';
        const bodyHTML = document.body.innerHTML || '';
        const combinedContent = bodyText + ' ' + bodyHTML;
        
        // Enhanced email regex patterns
        const emailPatterns = [
          /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g,
          /mailto:([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,})/gi,
          /email[:\s]*([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,})/gi,
          /contact[:\s]*([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,})/gi,
          /reach us[:\s]*([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,})/gi
        ];
        
        let allEmails = [];
        
        // Apply each pattern
        emailPatterns.forEach(pattern => {
          let matches = combinedContent.match(pattern);
          if (matches) {
            matches.forEach(match => {
              // Extract email from mailto: or other formats
              const emailMatch = match.match(/([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,})/);
              if (emailMatch) {
                allEmails.push(emailMatch[1]);
              }
            });
          }
        });
        
        // Enhanced phone extraction with more patterns
        const phonePatterns = [
          /(?:\+?1[-.\s]?)?\(?([2-9][0-9]{2})\)?[-.\s]?([0-9]{3})[-.\s]?([0-9]{4})\b/g,
          /phone[:\s]*(\+?1?[-.\s]?\(?[2-9][0-9]{2}\)?[-.\s]?[0-9]{3}[-.\s]?[0-9]{4})/gi,
          /call[:\s]*(\+?1?[-.\s]?\(?[2-9][0-9]{2}\)?[-.\s]?[0-9]{3}[-.\s]?[0-9]{4})/gi,
          /tel[:\s]*(\+?1?[-.\s]?\(?[2-9][0-9]{2}\)?[-.\s]?[0-9]{3}[-.\s]?[0-9]{4})/gi
        ];
        
        let allPhones = [];
        
        phonePatterns.forEach(pattern => {
          let matches = combinedContent.match(pattern);
          if (matches) {
            matches.forEach(match => {
              const phoneMatch = match.match(/(\+?1?[-.\s]?\(?[2-9][0-9]{2}\)?[-.\s]?[0-9]{3}[-.\s]?[0-9]{4})/);
              if (phoneMatch) {
                allPhones.push(phoneMatch[1]);
              }
            });
          }
        });
        
        // Filter and clean emails
        const validEmails = [...new Set(allEmails)]
          .filter(email => 
            email && 
            email.length > 5 &&
            email.includes('.') &&
            !email.toLowerCase().includes('noreply') && 
            !email.toLowerCase().includes('no-reply') &&
            !email.toLowerCase().includes('donotreply') &&
            !email.toLowerCase().includes('example.com') &&
            !email.toLowerCase().includes('test.com') &&
            !email.toLowerCase().includes('placeholder') &&
            !email.toLowerCase().includes('your-email') &&
            !email.toLowerCase().includes('youremail') &&
            !email.toLowerCase().includes('sample') &&
            /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}$/.test(email)
          )
          .slice(0, 5);
        
        // Filter and clean phones
        const validPhones = [...new Set(allPhones)]
          .filter(phone => {
            const cleaned = phone.replace(/\D/g, '');
            return cleaned.length >= 10 && cleaned.length <= 11 && cleaned !== '1234567890';
          })
          .slice(0, 3);
        
        return {
          email: validEmails[0] || null,
          phone: validPhones[0] || null,
          allEmails: validEmails,
          allPhones: validPhones
        };
      });

      return contactInfo;
    } catch (error) {
      console.error(`❌ Failed to scrape contact from ${url}:`, error.message);
      return { email: null, phone: null };
    } finally {
      await page.close();
    }
  }

  async searchWithRetry(searchFunction, maxRetries = 2) {
    for (let i = 0; i < maxRetries; i++) {
      try {
        console.log(`🔄 Attempt ${i + 1}/${maxRetries}`);
        await this.randomDelay(i * 1000, (i + 1) * 1500);
        const result = await searchFunction();
        if (result && result.length > 0) {
          console.log(`✅ Success on attempt ${i + 1}: found ${result.length} results`);
          return result;
        } else {
          console.log(`⚠️  Attempt ${i + 1} returned no results`);
        }
      } catch (error) {
        console.log(`❌ Attempt ${i + 1} failed:`, error.message);
        if (i === maxRetries - 1) {
          throw error;
        }
        await this.randomDelay(2000, 4000);
      }
    }
    return [];
  }

  async closeBrowser() {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }
}

// Global scraper instance
const scraper = new EnhancedBusinessScraper();

// API Routes
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Enhanced Business Scraper API is running' });
});

app.post('/api/scrape', async (req, res) => {
  const startTime = Date.now();
  
  try {
    const { query, location } = req.body;
    
    if (!query || !location) {
      return res.status(400).json({ error: 'Query and location are required' });
    }

    console.log(`\n🚀 === STARTING ENHANCED SCRAPE SESSION ===`);
    console.log(`📋 Query: "${query}"`);
    console.log(`📍 Location: "${location}"`);
    console.log(`⏰ Start time: ${new Date().toISOString()}`);
    
    // Launch all searches in parallel
    console.log(`\n🔍 === LAUNCHING ENHANCED PARALLEL SEARCHES ===`);
    const searchPromises = [
      scraper.searchWithRetry(() => scraper.searchGoogleMaps(query, location)),
      scraper.searchWithRetry(() => scraper.searchBusinessDirectory(query, location)),
      scraper.searchWithRetry(() => scraper.searchYellowPages(query, location))
    ];

    console.log('⏳ Waiting for all search results...');
    const results = await Promise.allSettled(searchPromises);
    let businesses = [];
    
    console.log(`\n📊 === PROCESSING ENHANCED SEARCH RESULTS ===`);
    const sourceNames = ['Google Maps', 'Bing Directory', 'Yellow Pages'];
    
    results.forEach((result, index) => {
      const sourceName = sourceNames[index];
      
      if (result.status === 'fulfilled' && result.value.length > 0) {
        console.log(`✅ ${sourceName}: ${result.value.length} businesses found`);
        businesses = businesses.concat(result.value);
      } else if (result.status === 'fulfilled') {
        console.log(`⚠️  ${sourceName}: No businesses found`);
      } else {
        console.log(`❌ ${sourceName}: Failed - ${result.reason.message}`);
      }
    });

    console.log(`📊 Total businesses before deduplication: ${businesses.length}`);

    // Enhanced deduplication
    console.log(`\n🔧 === ENHANCED DEDUPLICATION ===`);
    const uniqueBusinesses = [];
    const seen = new Set();
    
    businesses.forEach((business, index) => {
      // Create a unique key based on name and location
      const nameKey = business.name.toLowerCase().replace(/[^a-z0-9]/g, '');
      const locationKey = business.address.toLowerCase().split(',')[0].replace(/[^a-z0-9]/g, '');
      const uniqueKey = `${nameKey}-${locationKey}`;
      
      if (!seen.has(uniqueKey)) {
        seen.add(uniqueKey);
        console.log(`✅ Keeping: ${business.name} (${business.source})`);
        uniqueBusinesses.push(business);
      } else {
        console.log(`🗑️  Removing duplicate: ${business.name} (${business.source})`);
      }
    });

    console.log(`📊 Unique businesses after deduplication: ${uniqueBusinesses.length}`);

    // Enhanced website scraping for top results
    console.log(`\n🌐 === ENHANCED WEBSITE SCRAPING ===`);
    const enhanceCount = Math.min(5, uniqueBusinesses.length);
    console.log(`🎯 Enhancing top ${enhanceCount} businesses...`);
    
    const enhancementPromises = uniqueBusinesses.slice(0, enhanceCount).map(async (business, index) => {
      try {
        console.log(`🔍 ${index + 1}/${enhanceCount}: Enhancing ${business.name}...`);
        const enhanced = await scraper.enhanceWithWebsiteScraping(business);
        console.log(`✅ ${index + 1}/${enhanceCount}: Enhanced ${business.name}`);
        return enhanced;
      } catch (error) {
        console.log(`❌ ${index + 1}/${enhanceCount}: Enhancement failed for ${business.name}:`, error.message);
        return business;
      }
    });

    console.log('⏳ Processing enhancements...');
    const enhancedResults = await Promise.allSettled(enhancementPromises);
    const finalResults = enhancedResults
      .filter(result => result.status === 'fulfilled')
      .map(result => result.value)
      .filter(business => business.name);

    // Add non-enhanced businesses
    const nonEnhanced = uniqueBusinesses.slice(enhanceCount);
    finalResults.push(...nonEnhanced);

    // Sort by completeness (businesses with both email and phone first)
    finalResults.sort((a, b) => {
      const aScore = (a.email ? 2 : 0) + (a.phone ? 1 : 0);
      const bScore = (b.email ? 2 : 0) + (b.phone ? 1 : 0);
      return bScore - aScore;
    });

    const endTime = Date.now();
    const duration = endTime - startTime;

    console.log(`\n🎉 === ENHANCED SCRAPE COMPLETE ===`);
    console.log(`⏱️  Total duration: ${duration}ms (${(duration/1000).toFixed(2)}s)`);
    console.log(`📊 Final results: ${finalResults.length} businesses`);
    console.log(`🔧 Enhanced: ${enhanceCount} businesses`);
    console.log(`📋 Sources used: Google Maps, Bing Search, Yellow Pages`);

    // Enhanced results logging
    const withEmail = finalResults.filter(b => b.email).length;
    const withPhone = finalResults.filter(b => b.phone).length;
    const withBoth = finalResults.filter(b => b.email && b.phone).length;
    
    console.log(`\n📊 === CONTACT INFO STATS ===`);
    console.log(`📧 Businesses with email: ${withEmail}`);
    console.log(`📞 Businesses with phone: ${withPhone}`);
    console.log(`🎯 Businesses with both: ${withBoth}`);

    // Log sample results
    if (finalResults.length > 0) {
      console.log(`\n📝 === SAMPLE RESULTS ===`);
      finalResults.slice(0, 5).forEach((business, index) => {
        console.log(`${index + 1}. ${business.name}`);
        console.log(`   📍 ${business.address || 'No address'}`);
        console.log(`   📞 ${business.phone || 'No phone'}`);
        console.log(`   📧 ${business.email || 'No email'}`);
        console.log(`   🌐 ${business.website || 'No website'}`);
        console.log(`   ⭐ ${business.rating || 'No rating'}`);
        console.log(`   📊 Source: ${business.source}`);
        console.log('');
      });
    }

    res.json({
      success: true,
      count: finalResults.length,
      businesses: finalResults,
      query,
      location,
      sources: ['google_maps', 'bing_search', 'yellow_pages', 'website_enhancement'],
      stats: {
        withEmail,
        withPhone, 
        withBoth,
        enhanced: enhanceCount
      },
      duration: `${(duration/1000).toFixed(2)}s`,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    const endTime = Date.now();
    const duration = endTime - startTime;
    
    console.error(`\n💥 === ENHANCED SCRAPE FAILED ===`);
    console.error(`❌ Error: ${error.message}`);
    console.error(`⏱️  Duration before failure: ${duration}ms`);
    console.error(`📊 Stack trace:`, error.stack);
    
    res.status(500).json({ 
      error: 'Enhanced scraping failed', 
      message: error.message,
      duration: `${(duration/1000).toFixed(2)}s`,
      timestamp: new Date().toISOString()
    });
  }
});

// New endpoint for testing individual sources
app.post('/api/test-source', async (req, res) => {
  try {
    const { source, query, location } = req.body;
    
    if (!source || !query || !location) {
      return res.status(400).json({ error: 'Source, query, and location are required' });
    }

    console.log(`\n🧪 === TESTING SOURCE: ${source.toUpperCase()} ===`);
    
    let results = [];
    
    switch (source) {
      case 'google_maps':
        results = await scraper.searchGoogleMaps(query, location);
        break;
      case 'bing_directory':
        results = await scraper.searchBusinessDirectory(query, location);
        break;
      case 'yellow_pages':
        results = await scraper.searchYellowPages(query, location);
        break;
      default:
        return res.status(400).json({ error: 'Invalid source. Use: google_maps, bing_directory, or yellow_pages' });
    }

    res.json({
      success: true,
      source,
      count: results.length,
      businesses: results,
      query,
      location,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error(`❌ Source test failed:`, error.message);
    res.status(500).json({ 
      error: 'Source test failed', 
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// Enhanced debug endpoint
app.get('/api/debug/:query/:location', async (req, res) => {
  try {
    const { query, location } = req.params;
    console.log(`\n🔧 === DEBUG MODE ===`);
    console.log(`📋 Query: "${query}"`);
    console.log(`📍 Location: "${location}"`);
    
    // Test Google Maps extraction
    const gmapResults = await scraper.searchGoogleMaps(query, location);
    
    res.json({
      debug: true,
      query,
      location,
      googleMapsResults: gmapResults,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ 
      error: 'Debug failed', 
      message: error.message 
    });
  }
});

// Endpoint to get contact info for a specific business
app.post('/api/enhance-business', async (req, res) => {
  try {
    const { business } = req.body;
    
    if (!business || !business.name) {
      return res.status(400).json({ error: 'Business object with name is required' });
    }

    console.log(`\n🔍 === ENHANCING SINGLE BUSINESS ===`);
    console.log(`🏢 Business: ${business.name}`);
    
    const enhanced = await scraper.enhanceWithWebsiteScraping(business);
    
    res.json({
      success: true,
      original: business,
      enhanced: enhanced,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error(`❌ Business enhancement failed:`, error.message);
    res.status(500).json({ 
      error: 'Business enhancement failed', 
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// Endpoint to scrape contact info from a specific website
app.post('/api/scrape-website', async (req, res) => {
  try {
    const { url } = req.body;
    
    if (!url) {
      return res.status(400).json({ error: 'URL is required' });
    }

    console.log(`\n🌐 === SCRAPING WEBSITE ===`);
    console.log(`🔗 URL: ${url}`);
    
    const contactInfo = await scraper.scrapeContactFromWebsite(url);
    
    res.json({
      success: true,
      url: url,
      contactInfo: contactInfo,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error(`❌ Website scraping failed:`, error.message);
    res.status(500).json({ 
      error: 'Website scraping failed', 
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// Get scraper status
app.get('/api/status', async (req, res) => {
  try {
    res.json({
      status: 'running',
      browserActive: scraper.browser !== null,
      userAgents: userAgents.length,
      availableSources: ['google_maps', 'bing_directory', 'yellow_pages'],
      endpoints: [
        'POST /api/scrape',
        'POST /api/test-source', 
        'POST /api/enhance-business',
        'POST /api/scrape-website',
        'GET /api/debug/:query/:location',
        'GET /api/status',
        'GET /api/health'
      ],
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('🛑 Shutting down gracefully...');
  await scraper.closeBrowser();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('🛑 Shutting down gracefully...');
  await scraper.closeBrowser();
  process.exit(0);
});

app.listen(PORT, () => {
  console.log(`🚀 Enhanced Business Scraper API running on port ${PORT}`);
  console.log(`💚 Health check: http://localhost:${PORT}/api/health`);
  console.log(`🧪 Test source: POST http://localhost:${PORT}/api/test-source`);
  console.log(`🔧 Debug mode: GET http://localhost:${PORT}/api/debug/{query}/{location}`);
  console.log(`📊 Status: GET http://localhost:${PORT}/api/status`);
  console.log(`\n📋 === AVAILABLE ENDPOINTS ===`);
  console.log(`• POST /api/scrape - Main scraping endpoint`);
  console.log(`• POST /api/test-source - Test individual sources`);
  console.log(`• POST /api/enhance-business - Enhance single business`);
  console.log(`• POST /api/scrape-website - Scrape contact from website`);
  console.log(`• GET /api/debug/:query/:location - Debug mode`);
  console.log(`• GET /api/status - Get scraper status`);
  console.log(`• GET /api/health - Health check`);
});

module.exports = app;