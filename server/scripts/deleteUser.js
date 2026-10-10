import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'
import { PrismaClient } from '@prisma/client'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.resolve(__dirname, '../.env') })

const prisma = new PrismaClient()

async function deleteUser(targetEmail) {
  const email = targetEmail || process.argv[2]
  if (!email) {
    console.log('Usage: node scripts/deleteUser.js <user_email>')
    return
  }

  console.log(`Attempting to delete user: ${email}`)
  try {
    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } })
    if (!user) {
      console.log('User not found in database.')
      return
    }

    if (user.role === 'ADMIN') {
      console.warn('Warning: Target user is an ADMIN account.')
    }

    const deletedUser = await prisma.user.delete({
      where: { email: email.toLowerCase().trim() }
    })
    console.log(`Success! Deleted user: ${deletedUser.email}`)
  } catch (error) {
    console.error('Error deleting user:', error.message)
  } finally {
    await prisma.$disconnect()
  }
}

deleteUser()
