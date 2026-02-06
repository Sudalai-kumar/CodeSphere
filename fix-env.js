const fs = require('fs');
const path = require('path');

const envPath = path.join(__dirname, 'backend', '.env');
try {
  let content = fs.readFileSync(envPath, 'utf8');
  // Remove leading space in quotes if present
  content = content.replace('DATABASE_URL=" postgresql', 'DATABASE_URL="postgresql');
  content = content.replace("DATABASE_URL=' postgresql", "DATABASE_URL='postgresql");
  fs.writeFileSync(envPath, content);
  console.log('Fixed .env file');
} catch (e) {
  console.error('Error fixing .env:', e);
}
