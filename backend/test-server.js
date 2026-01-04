const http = require('http');

console.log('🧪 Test du serveur...\n');

// Test Health Check
const healthCheck = http.get('http://localhost:5000/health', (res) => {
  let data = '';
  
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    console.log('✅ Health Check:');
    console.log('   Status:', res.statusCode);
    console.log('   Response:', JSON.parse(data));
    console.log('\n');
    
    // Test API Auth endpoint (devrait retourner 404 ou validation error)
    testAuthEndpoint();
  });
});

healthCheck.on('error', (err) => {
  console.error('❌ Erreur de connexion au serveur:', err.message);
  console.log('\n💡 Assurez-vous que le serveur est démarré sur le port 5000');
  process.exit(1);
});

function testAuthEndpoint() {
  const postData = JSON.stringify({
    email: 'test@example.com',
    password: 'test123'
  });

  const options = {
    hostname: 'localhost',
    port: 5000,
    path: '/api/auth/login',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(postData)
    }
  };

  const req = http.request(options, (res) => {
    let data = '';
    
    res.on('data', (chunk) => {
      data += chunk;
    });
    
    res.on('end', () => {
      console.log('✅ Test endpoint /api/auth/login:');
      console.log('   Status:', res.statusCode);
      try {
        const response = JSON.parse(data);
        console.log('   Response:', JSON.stringify(response, null, 2));
      } catch (e) {
        console.log('   Response:', data);
      }
      console.log('\n🎉 Le serveur fonctionne correctement!');
      process.exit(0);
    });
  });

  req.on('error', (err) => {
    console.error('❌ Erreur lors du test:', err.message);
    process.exit(1);
  });

  req.write(postData);
  req.end();
}


