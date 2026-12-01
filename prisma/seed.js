require('dotenv/config');
const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const formats = [
  { price: 500, weightGrams: 35, label: 'Format Découverte' },
  { price: 1000, weightGrams: 75, label: 'Format Classique' },
  { price: 2000, weightGrams: 160, label: 'Format Familial' },
  { price: 3000, weightGrams: 250, label: 'Format Grand Partage' },
  { price: 5000, weightGrams: 450, label: 'Format Festin / Cadeau' },
];

const flavors = [
  {
    flavor: 'Pimenté',
    prefix: 'Kilichi Pimenté',
    description: 'Bœuf séché artisanalement au soleil puis grillé, relevé aux épices sahéliennes et piment doux/fort.',
  },
  {
    flavor: 'Salé',
    prefix: 'Kilichi Salé',
    description: 'Bœuf séché et grillé selon la tradition, assaisonnement salé et aromatique équilibré, 100 % naturel.',
  },
];

async function main() {
  for (const flav of flavors) {
    for (const fmt of formats) {
      const name = `${flav.prefix} ${fmt.price}F`;

      const existing = await prisma.product.findFirst({
        where: { name },
      });

      if (existing) {
        await prisma.product.update({
          where: { id: existing.id },
          data: {
            flavor: flav.flavor,
            weightGrams: fmt.weightGrams,
            price: fmt.price,
            description: `${fmt.label} — ${flav.description}`,
            isActive: true,
          },
        });
      } else {
        await prisma.product.create({
          data: {
            name,
            flavor: flav.flavor,
            weightGrams: fmt.weightGrams,
            price: fmt.price,
            stockQty: 50,
            description: `${fmt.label} — ${flav.description}`,
            isActive: true,
          },
        });
      }
    }
  }

  console.log('Seed terminé : 10 produits SUPER KILICHI synchronisés en base.');
}

main()
  .catch((err) => {
    console.error('Erreur lors du seed :', err);
    if (err?.cause) {
      console.error('Cause détaillée :', err.cause);
    }
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });