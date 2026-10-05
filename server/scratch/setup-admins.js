import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL
    }
  }
});

async function upsertWithRetry(email, name, role, hashedPassword, maxRetries = 5) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`[Attempt ${attempt}] Upserting ${email}...`);
      const user = await prisma.user.upsert({
        where: { email: email.toLowerCase().trim() },
        update: {
          role,
          password: hashedPassword
        },
        create: {
          name,
          email: email.toLowerCase().trim(),
          password: hashedPassword,
          role
        }
      });
      console.log(`SUCCESS: ${user.email} (Role: ${user.role})`);
      return user;
    } catch (err) {
      console.warn(`[Attempt ${attempt} failed] ${err.message}`);
      if (attempt < maxRetries) {
        console.log('Waiting 2 seconds before retry...');
        await new Promise(r => setTimeout(r, 2000));
      } else {
        throw err;
      }
    }
  }
}

async function main() {
  const password = 'Abimbola001';
  const hashedPassword = await bcrypt.hash(password, 12);

  console.log('=== Upserting Admin Accounts ===');
  await upsertWithRetry('shukkyshoes@gmail.com', 'Shukky Shoes Admin', 'ADMIN', hashedPassword);
  await upsertWithRetry('adetomiwaabimbola@gmail.com', 'Monsurat Abimbola', 'ADMIN', hashedPassword);

  console.log('\n=== Verifying All Users in DB ===');
  const allUsers = await prisma.user.findMany({
    select: { id: true, email: true, name: true, role: true }
  });
  console.log(JSON.stringify(allUsers, null, 2));
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
