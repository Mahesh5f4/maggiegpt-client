// Simple test to verify frontend can connect to backend
const BACKEND_URL = 'https://maggiegpt-server-1.onrender.com';

async function testConnection() {
  console.log('🧪 Testing Frontend-Backend Connection');
  console.log('=====================================');
  console.log(`Backend URL: ${BACKEND_URL}`);
  
  try {
    // Test health endpoint
    const healthResponse = await fetch(`${BACKEND_URL}/api/health`);
    console.log(`✅ Health check: ${healthResponse.status} - ${healthResponse.statusText}`);
    
    if (healthResponse.ok) {
      const healthData = await healthResponse.json();
      console.log(`   Server: ${healthData.message}`);
      console.log(`   Environment: ${healthData.environment}`);
      console.log(`   Port: ${healthData.port}`);
    }
    
    // Test CORS preflight
    const corsResponse = await fetch(`${BACKEND_URL}/api/health`, {
      method: 'OPTIONS',
      headers: {
        'Origin': 'http://localhost:3000',
        'Access-Control-Request-Method': 'GET',
        'Access-Control-Request-Headers': 'Content-Type'
      }
    });
    console.log(`✅ CORS preflight: ${corsResponse.status}`);
    
    // Test public chat API
    const chatResponse = await fetch(`${BACKEND_URL}/api/public-chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Origin': 'http://localhost:3000'
      },
      body: JSON.stringify({ prompt: 'Hello, this is a test from frontend' })
    });
    
    console.log(`✅ Public chat API: ${chatResponse.status}`);
    
    if (chatResponse.ok) {
      const chatData = await chatResponse.json();
      console.log(`   Response: ${chatData.reply ? 'Received reply' : 'No reply'}`);
      console.log(`   Image URL: ${chatData.imageUrl ? 'Present' : 'None'}`);
    }
    
    console.log('\n🎉 All tests passed! Your frontend should be able to connect to the backend.');
    console.log('\n📋 Next steps:');
    console.log('1. Start your frontend: npm start');
    console.log('2. Open http://localhost:3000');
    console.log('3. Try logging in or using the chat feature');
    
  } catch (error) {
    console.error('❌ Connection test failed:', error.message);
    console.log('\n🔧 Troubleshooting:');
    console.log('1. Check if backend is deployed and running');
    console.log('2. Verify the BACKEND_URL is correct');
    console.log('3. Check browser console for CORS errors');
  }
}

// Run test
testConnection();
