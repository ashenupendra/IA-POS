import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  // Create Admin User
  const adminPassword = await bcrypt.hash('admin123', 10);
  await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      email: 'admin@restaurant.com',
      passwordHash: adminPassword,
      role: 'admin',
    },
  });

  console.log('Admin user created');

  // Create Menu Items
  const menuItems = [
    { name: 'Margherita Pizza', price: 12.99, category: 'Main Course' },
    { name: 'Caesar Salad', price: 8.99, category: 'Appetizer' },
    { name: 'Coca Cola', price: 2.99, category: 'Beverages' },
    { name: 'Chocolate Cake', price: 6.99, category: 'Dessert' },
  ];

  for (const item of menuItems) {
    await prisma.menuItem.create({
      data: {
        name: item.name,
        price: item.price,
        category: item.category,
        description: `Delicious ${item.name}`,
      },
    });
  }
  console.log('Menu items seeded');

  // Create Tables
  const tables = ['T1', 'T2', 'T3', 'T4', 'T5'];
  for (const t of tables) {
    await prisma.table.create({
      data: {
        tableNumber: t,
        capacity: 4,
        status: 'available',
      },
    });
  }
  console.log('Tables seeded');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
