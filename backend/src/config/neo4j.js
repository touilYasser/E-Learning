const neo4j = require('neo4j-driver');

const driver = neo4j.driver(
  process.env.NEO4J_URI || 'bolt://localhost:7687',
  neo4j.auth.basic(
    process.env.NEO4J_USER || 'neo4j',
    process.env.NEO4J_PASSWORD || 'cipher_pol_2025'
  )
);

// Verify connectivity
driver.verifyConnectivity()
  .then(() => {
    console.log('✅ Neo4j driver created and verified');
  })
  .catch((error) => {
    console.error('❌ Error verifying Neo4j connection:', error.message);
  });

// Handle driver errors
driver.onError = (error) => {
  console.error('❌ Neo4j driver error:', error);
};

// Graceful shutdown
process.on('SIGINT', async () => {
  await driver.close();
  console.log('👋 Neo4j driver closed');
  process.exit(0);
});

// Helper function to get a session
const getSession = () => {
  return driver.session();
};

// Helper function to run a query
const runQuery = async (query, params = {}) => {
  const session = getSession();
  try {
    const result = await session.run(query, params);
    return result;
  } finally {
    await session.close();
  }
};

module.exports = { driver, getSession, runQuery };

