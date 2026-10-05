import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.resolve(__dirname, '../.env') })

const prisma = new PrismaClient()

async function main() {
  const adminEmailsStr = process.env.ADMIN_EMAIL || 'shukkyshoes@gmail.com,adetomiwaabimbola@gmail.com'
  const adminEmails = adminEmailsStr.split(',').map(e => e.trim().toLowerCase()).filter(Boolean)
  const password = process.env.ADMIN_INITIAL_PASSWORD || 'Abimbola001'
  
  console.log('--- Creating/Updating Admin Users ---')
  const hashedPassword = await bcrypt.hash(password, 12)
  
  for (const email of adminEmails) {
    try {
      const user = await prisma.user.upsert({
        where: { email },
        update: {
          role: 'ADMIN',
          password: hashedPassword
        },
        create: {
          name: email.includes('shukky') ? 'Shukky Shoes Admin' : 'Admin User',
          email,
          password: hashedPassword,
          role: 'ADMIN'
        }
      })
      
      console.log(`Success! Admin account created/updated:`)
      console.log(`Email: ${user.email}`)
      console.log(`Role: ${user.role}`)
    } catch (error) {
      console.error(`Error with admin user ${email}:`, error)
    }
  }
  
  console.log(`\nPassword set to: ${password}`)
  console.log(`You can now log in at /login with either admin email.`)
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect()
  })
