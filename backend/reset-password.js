const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function resetPassword() {
  const email = 'sudalaikumar995@gmail.com';
  const newPassword = 'Test123!';
  
  try {
    // Hash the new password
    const passwordHash = await bcrypt.hash(newPassword, 10);
    
    // Update user password
    const user = await prisma.user.update({
      where: { email },
      data: { passwordHash }
    });
    
    console.log('\n✅ Password reset successful!');
    console.log('============================');
    console.log(`Email: ${email}`);
    console.log(`New Password: ${newPassword}`);
    console.log('============================');
    console.log('\nYou can now login with these credentials.\n');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

resetPassword();
