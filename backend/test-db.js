const { Client } = require('pg');

async function testConnection(port) {
  const connectionString = `postgresql://postgres:1234@localhost:${port}/postgres`;
  console.log(`Testing connection to port ${port}...`);
  
  const client = new Client({ connectionString });
  
  try {
    await client.connect();
    console.log(`✅ SUCCESS! Connected to port ${port}.`);
    console.log(`   Use this port in your .env file.`);
    await client.end();
    return true;
  } catch (e) {
    console.log(`❌ Failed on port ${port}: ${e.message}`);
    await client.end();
    return false;
  }
}

(async () => {
  console.log("--- Starting Connection Tests ---");
  const success5432 = await testConnection(5432);
  if (success5432) process.exit(0);
  
  const success5433 = await testConnection(5433);
  if (success5433) process.exit(0);
  
  console.log("\n⚠️ Could not connect on 5432 or 5433.");
  console.log("Please check your Port in pgAdmin (right click Server > Properties > Connection).");
})();
