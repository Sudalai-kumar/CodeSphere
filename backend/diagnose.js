const { Client } = require('pg');
require('dotenv').config();

async function diagnose() {
  console.log('=== Database Connection Diagnosis ===\n');
  
  // Check if DATABASE_URL exists
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    console.log('❌ DATABASE_URL is not set in .env file');
    console.log('   Please ensure .env file exists with DATABASE_URL');
    return;
  }
  
  console.log('✓ DATABASE_URL found in .env');
  console.log(`  ${dbUrl.replace(/:[^:@]+@/, ':****@')}\n`); // Hide password
  
  // Try to connect
  const client = new Client({ connectionString: dbUrl });
  
  try {
    console.log('Attempting to connect to database...');
    await client.connect();
    console.log('✅ SUCCESS! Database connection established.\n');
    
    // Check if tables exist
    const result = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      ORDER BY table_name;
    `);
    
    if (result.rows.length === 0) {
      console.log('⚠️  WARNING: No tables found in database');
      console.log('   You may need to run: npx prisma migrate dev\n');
    } else {
      console.log('✓ Tables found in database:');
      result.rows.forEach(row => console.log(`  - ${row.table_name}`));
      console.log('');
    }
    
    // Check if there are any users
    try {
      const userCount = await client.query('SELECT COUNT(*) FROM users');
      console.log(`✓ Users in database: ${userCount.rows[0].count}\n`);
      
      if (userCount.rows[0].count === '0') {
        console.log('💡 TIP: No users found. You need to register first.\n');
      }
    } catch (err) {
      console.log('⚠️  Could not query users table:', err.message, '\n');
    }
    
    await client.end();
    
  } catch (error) {
    console.log('❌ FAILED to connect to database');
    console.log(`   Error: ${error.message}\n`);
    
    if (error.message.includes('ECONNREFUSED')) {
      console.log('💡 SOLUTION:');
      console.log('   1. Make sure PostgreSQL is running');
      console.log('   2. Check the port (usually 5432 or 5433)');
      console.log('   3. Verify credentials in .env file\n');
    } else if (error.message.includes('password authentication failed')) {
      console.log('💡 SOLUTION:');
      console.log('   - Check your database password in .env file\n');
    } else if (error.message.includes('database') && error.message.includes('does not exist')) {
      console.log('💡 SOLUTION:');
      console.log('   - Create database: CREATE DATABASE codesphere;\n');
    }
    
    await client.end();
  }
  
  // Check JWT_SECRET
  console.log('--- Checking Environment Variables ---');
  if (!process.env.JWT_SECRET) {
    console.log('⚠️  JWT_SECRET is not set (using default "supersecret")');
    console.log('   Add JWT_SECRET to your .env file for production\n');
  } else {
    console.log('✓ JWT_SECRET is configured\n');
  }
}

diagnose()
  .then(() => process.exit(0))
  .catch(err => {
    console.error('Unexpected error:', err);
    process.exit(1);
  });
