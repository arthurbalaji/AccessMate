/**
 * Quick test to verify element matching works
 * Run after browser is launched with a page loaded
 */

const aiPageAnalyzer = require('./backend/services/aiPageAnalyzer');

// Mock page elements (like what weather.com would have)
const mockPageElements = {
  buttons: [
    { text: 'Search', descriptor: 'Search', ariaLabel: 'Search for city' },
    { text: 'More Options', descriptor: 'More Options' },
    { text: 'Close', descriptor: 'Close' }
  ],
  formFields: [
    { placeholder: 'Search City', descriptor: 'Search City', name: 'search' }
  ],
  links: [
    { text: 'Maps', descriptor: 'Maps' },
    { text: 'Radar', descriptor: 'Radar' },
    { text: 'Monthly', descriptor: 'Monthly' },
    { text: 'Hourly', descriptor: 'Hourly' },
    { text: '10 Day', descriptor: '10 Day' }
  ]
};

async function testMatching() {
  console.log('🧪 Testing Element Matching\n');
  console.log('='.repeat(80));

  const testCommands = [
    'search for Mumbai',
    'click search',
    'click monthly',
    'click the monthly link',
    'click Monthly',
    'click maps',
    'click radar',
    'fill search with London',
    'click more options',
    'click close'
  ];

  for (const command of testCommands) {
    console.log(`\n📝 Test: "${command}"`);
    console.log('-'.repeat(80));
    
    const result = await aiPageAnalyzer.validateAndMapCommand(command, mockPageElements);
    
    if (result.valid) {
      console.log(`✅ PASS`);
      console.log(`   Action: ${result.action}`);
      console.log(`   Element: "${result.identifier}"`);
      console.log(`   Confidence: ${(result.confidence * 100).toFixed(0)}%`);
    } else {
      console.log(`❌ FAIL`);
      console.log(`   Reason: ${result.reason}`);
      if (result.availableElements) {
        console.log(`   Available:`, result.availableElements);
      }
    }
  }

  console.log('\n' + '='.repeat(80));
  console.log('✅ Testing complete\n');
}

// Run tests
testMatching().catch(error => {
  console.error('❌ Test failed:', error);
  process.exit(1);
});
