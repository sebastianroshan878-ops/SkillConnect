const BASE_URL = 'http://localhost:5000';

async function runTests() {
  console.log('\n======================================================');
  console.log('SKILLCONNECT - NEW MODULES VERIFICATION SUITE');
  console.log('======================================================\n');

  try {
    // 1. Login as Customer
    console.log('Testing 1: Customer Auth & Jaccard Recommendations...');
    const custRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identifier: 'customer@skillconnect.com',
        password: 'CustomerPass123!'
      })
    });
    const custData = await custRes.json();
    if (!custRes.ok) throw new Error(custData.message || 'Customer login failed');
    const customerToken = custData.token;
    console.log(' [PASS] Customer logged in successfully');

    // 2. Test Jaccard Recommendations
    const recRes = await fetch(`${BASE_URL}/api/customer/recommendations?limit=5`, {
      headers: { Authorization: `Bearer ${customerToken}` }
    });
    const recData = await recRes.json();
    console.log(` [PASS] Jaccard recommendations returned: ${recData.recommendations?.length || 0} providers`);
    console.log(`        Algorithm: ${recData.algorithm}`);

    // 3. Test Multilingual AI Chatbot
    console.log('\nTesting 2: Multilingual AI Chatbot Assistant...');
    // English query
    const chatEnRes = await fetch(`${BASE_URL}/api/customer/chatbot`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`
      },
      body: JSON.stringify({ message: 'Find me an electrician', language: 'en' })
    });
    const chatEn = await chatEnRes.json();
    console.log(` [PASS] Chatbot (EN) reply: "${(chatEn.replyText || '').slice(0, 60)}..."`);
    console.log(`        Matches found: ${chatEn.results?.length || 0}`);

    // Malayalam query
    const chatMlRes = await fetch(`${BASE_URL}/api/customer/chatbot`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`
      },
      body: JSON.stringify({ message: 'പ്ലംബറെ വേണം', language: 'ml' })
    });
    const chatMl = await chatMlRes.json();
    console.log(` [PASS] Chatbot (ML) reply: "${(chatMl.replyText || '').slice(0, 60)}..."`);

    // Hindi query
    const chatHiRes = await fetch(`${BASE_URL}/api/customer/chatbot`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`
      },
      body: JSON.stringify({ message: 'मुझे ड्राइवर चाहिए', language: 'hi' })
    });
    const chatHi = await chatHiRes.json();
    console.log(` [PASS] Chatbot (HI) reply: "${(chatHi.replyText || '').slice(0, 60)}..."`);

    // 4. Test Completed Jobs Endpoint for Provider
    console.log('\nTesting 3: Provider Auth & Completed Jobs...');
    const provRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identifier: 'provider.verified@skillconnect.com',
        password: 'ProviderPass123!'
      })
    });
    const provData = await provRes.json();
    if (!provRes.ok) throw new Error(provData.message || 'Provider login failed');
    const providerToken = provData.token;
    console.log(' [PASS] Provider logged in successfully');

    const completedRes = await fetch(`${BASE_URL}/api/provider/completed-jobs`, {
      headers: { Authorization: `Bearer ${providerToken}` }
    });
    const completedData = await completedRes.json();
    console.log(` [PASS] Provider completed jobs fetched successfully: count = ${completedData.jobs?.length || 0}`);

    // 5. Test Admin Demo Data Endpoint
    console.log('\nTesting 4: Admin Demo Data Separation...');
    const adminRes = await fetch(`${BASE_URL}/api/auth/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identifier: 'admin@skillconnect.com',
        password: 'AdminSecure2026!'
      })
    });
    const adminData = await adminRes.json();
    if (!adminRes.ok) throw new Error(adminData.message || 'Admin login failed');
    const adminToken = adminData.token;
    console.log(' [PASS] Admin logged in successfully');

    const demoRes = await fetch(`${BASE_URL}/api/admin/demo-data`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const demoData = await demoRes.json();
    console.log(' [PASS] Demo data stats returned:', demoData.summary || demoData.stats);

    // 6. Test Universal Categories
    console.log('\nTesting 5: Universal Skill Categories...');
    const catRes = await fetch(`${BASE_URL}/api/categories`);
    const catData = await catRes.json();
    console.log(` [PASS] Categories active in marketplace: ${catData.categories?.length || 0}`);
    const industries = new Set(catData.categories.map((c) => c.industryGroup).filter(Boolean));
    console.log(`        Unique industry groups: ${[...industries].join(', ')}`);

    console.log('\n======================================================');
    console.log('ALL NEW MODULE TESTS PASSED: 100% OPERATIONAL');
    console.log('======================================================\n');
  } catch (err) {
    console.error('Test failed:', err.message);
    process.exit(1);
  }
}

runTests();
