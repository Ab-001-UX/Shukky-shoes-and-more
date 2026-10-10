import dotenv from 'dotenv'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'
import { PrismaClient } from '@prisma/client'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.resolve(__dirname, '../.env') })

const prisma = new PrismaClient()

async function main() {
  console.log('=== Cleaning Database: Removing all Non-Admin Users ===')

  // 1. Find all non-admin users
  const nonAdminUsers = await prisma.user.findMany({
    where: {
      role: { not: 'ADMIN' }
    },
    select: { id: true, email: true, name: true }
  })

  console.log(`Found ${nonAdminUsers.length} non-admin user(s) to remove:`)
  for (const u of nonAdminUsers) {
    console.log(` - ${u.email} (${u.name})`)
  }

  // 2. Delete non-admin users from database
  if (nonAdminUsers.length > 0) {
    const userIds = nonAdminUsers.map(u => u.id)
    
    // Unlink or delete orders associated with these users
    await prisma.order.updateMany({
      where: { userId: { in: userIds } },
      data: { userId: null }
    })

    const deleted = await prisma.user.deleteMany({
      where: { id: { in: userIds } }
    })
    console.log(`Successfully deleted ${deleted.count} non-admin user(s) from database.`)
  } else {
    console.log('No non-admin users found in database.')
  }

  // 3. Clean backup_data.json if present
  const backupPath = path.resolve(__dirname, '../backup_data.json')
  if (fs.existsSync(backupPath)) {
    console.log('\n=== Cleaning backup_data.json ===')
    const backupContent = JSON.parse(fs.readFileSync(backupPath, 'utf8'))
    
    if (Array.isArray(backupContent.users)) {
      const originalCount = backupContent.users.length
      backupContent.users = backupContent.users.filter(u => u.role === 'ADMIN')
      console.log(`Filtered backup_data.json users: kept ${backupContent.users.length} admin user(s) (removed ${originalCount - backupContent.users.length} non-admin user(s)).`)
    }

    // Clean test orders associated with non-admin test users if any
    if (Array.isArray(backupContent.orders)) {
      backupContent.orders = backupContent.orders.filter(o => o.userId === null || backupContent.users.some(u => u.id === o.userId))
    }

    fs.writeFileSync(backupPath, JSON.stringify(backupContent, null, 2))
    console.log('Updated backup_data.json.')
  }

  // 4. Print remaining active users in DB
  console.log('\n=== Active Users in Database ===')
  const remainingUsers = await prisma.user.findMany({
    select: { id: true, email: true, name: true, role: true, createdAt: true }
  })
  console.log(JSON.stringify(remainingUsers, null, 2))
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect()
  })
