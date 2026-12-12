import bcrypt from 'bcryptjs';
import { prisma } from './lib/prisma';
import { env } from './config/env';

const categories = [
  { name: 'Electronics', description: 'Audio, wearables and everyday tech' },
  { name: 'Home & Kitchen', description: 'Cookware, appliances and home essentials' },
  { name: 'Fashion', description: 'Clothing, bags and accessories' },
  { name: 'Sports & Outdoors', description: 'Gear for training and the trail' },
  { name: 'Beauty & Care', description: 'Skincare and personal care' },
  { name: 'Books & Stationery', description: 'Notebooks, planners and reading' },
];

// [name, description, price, stock, category]
const products: [string, string, number, number, string][] = [
  ['Wireless Noise-Cancelling Headphones', 'Over-ear Bluetooth headphones with 30-hour battery life.', 189.0, 42, 'Electronics'],
  ['Mechanical Keyboard 75%', 'Hot-swappable switches, aluminium case, USB-C.', 129.5, 18, 'Electronics'],
  ['Portable Bluetooth Speaker', 'Water-resistant speaker with 12-hour playtime.', 59.99, 7, 'Electronics'],
  ['Smart Fitness Watch', 'Heart-rate, GPS and sleep tracking with a 7-day battery.', 149.0, 25, 'Electronics'],
  ['USB-C Fast Charger 65W', 'Compact GaN charger for laptops and phones.', 39.0, 0, 'Electronics'],
  ['Cast Iron Skillet 12"', 'Pre-seasoned skillet for stovetop and oven.', 44.0, 31, 'Home & Kitchen'],
  ['Pour-Over Coffee Set', 'Glass dripper, carafe and 100 paper filters.', 36.5, 15, 'Home & Kitchen'],
  ['Stainless Steel Water Bottle', 'Vacuum insulated, keeps drinks cold for 24 hours.', 27.0, 64, 'Home & Kitchen'],
  ['Ceramic Dinnerware Set (16 pc)', 'Matte-glazed plates and bowls for four.', 89.0, 9, 'Home & Kitchen'],
  ['Linen Throw Blanket', 'Stonewashed linen, 130 x 170 cm.', 62.0, 22, 'Home & Kitchen'],
  ['Classic Denim Jacket', 'Mid-weight denim with a relaxed fit.', 78.0, 20, 'Fashion'],
  ['Leather Crossbody Bag', 'Full-grain leather with an adjustable strap.', 112.0, 11, 'Fashion'],
  ['Merino Wool Sweater', 'Fine-knit crew neck in oatmeal.', 95.0, 6, 'Fashion'],
  ['Canvas Sneakers', 'Everyday low-top sneakers with a cushioned insole.', 54.0, 48, 'Fashion'],
  ['Non-Slip Yoga Mat', '6 mm natural rubber mat with carry strap.', 48.0, 35, 'Sports & Outdoors'],
  ['Trail Running Backpack 12L', 'Lightweight pack with two soft flasks.', 85.0, 14, 'Sports & Outdoors'],
  ['Adjustable Dumbbell Pair', 'Quick-change weights from 2 to 20 kg.', 199.0, 5, 'Sports & Outdoors'],
  ['Vitamin C Brightening Serum', '30 ml daily serum with hyaluronic acid.', 28.0, 52, 'Beauty & Care'],
  ['Mineral Sunscreen SPF 50', 'Lightweight, fragrance-free daily sunscreen.', 22.5, 3, 'Beauty & Care'],
  ['Beard & Hair Care Kit', 'Oil, balm and brush in a gift box.', 34.0, 17, 'Beauty & Care'],
  ['Dotted Hardcover Notebook', 'A5, 192 pages, 120 gsm paper.', 16.0, 80, 'Books & Stationery'],
  ['Weekly Desk Planner', 'Undated tear-off planner with habit tracker.', 14.5, 0, 'Books & Stationery'],
  ['Fountain Pen Starter Set', 'Steel nib pen, converter and two ink cartridges.', 31.0, 26, 'Books & Stationery'],
  ['Design Patterns Handbook', 'Illustrated guide to common software design patterns.', 42.0, 12, 'Books & Stationery'],
];

// Curated product photos (Unsplash). Each entry is the photo id from images.unsplash.com.
// Swap any id for another photo you prefer; products you upload your own image for are never overwritten.
const photoIds: Record<string, string> = {
  'Wireless Noise-Cancelling Headphones': '1505740420928-5e560c06d30e',
  'Mechanical Keyboard 75%': '1587829741301-dc798b83add3',
  'Portable Bluetooth Speaker': '1608043152269-423dbba4e7e1',
  'Smart Fitness Watch': '1523275335684-37898b6baf30',
  'USB-C Fast Charger 65W': '1583863788434-e58a36330cf0',
  'Cast Iron Skillet 12"': '1584990347449-a0c8b0b4e1b6',
  'Pour-Over Coffee Set': '1495474472287-4d71bcdd2085',
  'Stainless Steel Water Bottle': '1602143407151-7111542de6e8',
  'Ceramic Dinnerware Set (16 pc)': '1610701596007-11502861dcfa',
  'Linen Throw Blanket': '1580301762395-21ce84d00bc6',
  'Classic Denim Jacket': '1576995853123-5a10305d93c0',
  'Leather Crossbody Bag': '1548036328-c9fa89d128fa',
  'Merino Wool Sweater': '1434389677669-e08b4cac3105',
  'Canvas Sneakers': '1542291026-7eec264c27ff',
  'Non-Slip Yoga Mat': '1601925260368-ae2f83cf8b7f',
  'Trail Running Backpack 12L': '1553062407-98eeb64c6a62',
  'Adjustable Dumbbell Pair': '1583454110551-21f2fa2afe61',
  'Vitamin C Brightening Serum': '1620916566398-39f1143ab7be',
  'Mineral Sunscreen SPF 50': '1556228720-195a672e8a03',
  'Beard & Hair Care Kit': '1503951914875-452162b0f3f1',
  'Dotted Hardcover Notebook': '1531346878377-a5be20888e57',
  'Weekly Desk Planner': '1506784983877-45594efa4cbe',
  'Fountain Pen Starter Set': '1585336261022-680e295ce3fe',
  'Design Patterns Handbook': '1544947950-fa07a98d237f',
};
const photoUrl = (name: string) => {
  const id = photoIds[name];
  return id ? `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=800&h=600&q=75` : null;
};

async function main() {
  const adminName = process.env.ADMIN_NAME || 'Store Admin';
  const passwordHash = await bcrypt.hash(env.adminPassword, 10);
  await prisma.user.upsert({
    where: { email: env.adminEmail },
    update: { name: adminName },
    create: { email: env.adminEmail, name: adminName, passwordHash },
  });

  const ids = new Map<string, number>();
  for (const c of categories) {
    const row = await prisma.category.upsert({ where: { name: c.name }, update: {}, create: c });
    ids.set(c.name, row.id);
  }
  for (const [name, description, price, stock, cat] of products) {
    await prisma.product.upsert({
      where: { name },
      update: {},
      create: { name, description, price, stock, categoryId: ids.get(cat)!, imageUrl: photoUrl(name) },
    });
    // Products without a photo, or still on the old random loremflickr placeholder, get the curated one.
    // Photos you uploaded yourself are never overwritten.
    const photo = photoUrl(name);
    if (photo) {
      await prisma.product.updateMany({
        where: { name, OR: [{ imageUrl: null }, { imageUrl: { startsWith: 'https://loremflickr.com' } }] },
        data: { imageUrl: photo },
      });
    }
  }
  console.log(`Seeded admin, ${categories.length} categories, ${products.length} products`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
