<<<<<<< HEAD
const express = require('express');
const cors = require('cors');
const path = require('path');
const { PrismaClient } = require('@prisma/client');
require('dotenv').config();

const app = express();
const prisma = new PrismaClient();
=======
require('dotenv/config');
const express = require('express');
const cors = require('cors');
const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const { Pool } = require('pg');
const path = require('path');
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const app = express();
const PORT = process.env.PORT || 3000;
>>>>>>> d3ecbd8cf82f79458575ad99a2c0b07dda15fe9d

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

// Page d'accueil publique : S.Kilichi.html
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'S.Kilichi.html'));
});

// Catalogue public
app.get('/api/public/products', async (req, res) => {
  try {
    const products = await prisma.product.findMany({
      where: { isActive: true },
      orderBy: { price: 'asc' }
    });
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: 'Erreur chargement catalogue' });
  }
});

// Nouvelle commande client
app.post('/api/public/orders', async (req, res) => {
  const { fullName, phone, city, address, items, paymentMethod, notes } = req.body;
  try {
    const order = await prisma.$transaction(async (tx) => {
      const customer = await tx.customer.upsert({
        where: { phone },
        update: { fullName, city, address },
        create: { fullName, phone, city, address }
      });

      let totalAmount = 0;
      const orderItemsData = [];

      for (const item of items) {
        const product = await tx.product.findUnique({ where: { id: item.productId } });
        if (!product || product.stockQty < item.quantity) {
          throw new Error(`Stock insuffisant pour ${product ? product.name : 'produit'}`);
        }
        totalAmount += product.price * item.quantity;
        orderItemsData.push({
          productId: product.id,
          quantity: item.quantity,
          unitPrice: product.price
        });
        await tx.product.update({
          where: { id: product.id },
          data: { stockQty: { decrement: item.quantity } }
        });
      }

      const orderNumber = `SK-${Date.now().toString().slice(-6)}`;
      return tx.order.create({
        data: {
          orderNumber,
          customerId: customer.id,
          totalAmount,
          paymentMethod: paymentMethod || 'CASH_ON_DELIVERY',
          notes,
          items: { create: orderItemsData }
        }
      });
    });

    res.status(201).json({
      message: 'Commande enregistrée',
      orderNumber: order.orderNumber,
      totalAmount: order.totalAmount
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Middleware admin
const verifyAdmin = (req, res, next) => {
  const key = req.headers['x-admin-key'];
  const expected = process.env.ADMIN_SECRET_KEY || 'SUPER_KILICHI_2026_PRO';
  if (!key || key !== expected) {
    return res.status(401).json({ error: 'Clé admin invalide' });
  }
  next();
};

// Dashboard entreprise
app.get('/api/enterprise/dashboard', verifyAdmin, async (req, res) => {
  try {
    const [orders, expenses, products, customers] = await Promise.all([
      prisma.order.findMany({
        include: { customer: true, items: { include: { product: true } } },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.expense.findMany({ orderBy: { expenseDate: 'desc' } }),
      prisma.product.findMany({ orderBy: { id: 'asc' } }),
      prisma.customer.findMany()
    ]);

    const validOrders = orders.filter((o) => o.status !== 'CANCELLED');
    const totalRevenue = validOrders.reduce((s, o) => s + o.totalAmount, 0);
    const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);

    res.json({
      kpis: {
        totalRevenue,
        totalExpenses,
        netProfit: totalRevenue - totalExpenses,
        totalOrders: validOrders.length,
        totalCustomers: customers.length
      },
      orders,
      expenses,
      products,
      customers
    });
  } catch (err) {
    res.status(500).json({ error: 'Erreur dashboard' });
  }
});

app.patch('/api/enterprise/orders/:id', verifyAdmin, async (req, res) => {
  const { status, paymentStatus } = req.body;
  const updated = await prisma.order.update({
    where: { id: Number(req.params.id) },
    data: {
      ...(status && { status }),
      ...(typeof paymentStatus === 'boolean' && { paymentStatus })
    }
  });
  res.json(updated);
});

app.post('/api/enterprise/expenses', verifyAdmin, async (req, res) => {
  const { title, category, amount } = req.body;
  const expense = await prisma.expense.create({
    data: { title, category, amount: Number(amount) }
  });
  res.status(201).json(expense);
});

<<<<<<< HEAD
const PORT = process.env.PORT || 3000;
=======

>>>>>>> d3ecbd8cf82f79458575ad99a2c0b07dda15fe9d
app.listen(PORT, () => {
  console.log(`SUPER KILICHI serveur démarré sur http://localhost:${PORT}`);
});

// Demande de livraison à la secrétaire (générée et enregistrée par le serveur + base de données)
app.post('/api/public/delivery-request', async (req, res) => {
  const { fullName, phone, geolocation, itemsSummary, totalAmount } = req.body;

  try {
    const safeName = (fullName && String(fullName).trim()) || 'Non précisé';
    const safeGeo = (geolocation && String(geolocation).trim()) || 'Non renseignée';
    const safeItems = (itemsSummary && String(itemsSummary).trim()) || '10 sachets de 500F';
    const safePhone = (phone && String(phone).trim()) || `SEC-${Date.now().toString().slice(-6)}`;

    // Numéro séquentiel basé sur le nombre de commandes en base (commence à 101)
    const existingCount = await prisma.order.count();
    const seqNumber = 101 + existingCount;
    const orderLabel = `n°${seqNumber}`;
    const orderNumber = `SK-${seqNumber}-${Date.now().toString().slice(-4)}`;

    const order = await prisma.$transaction(async (tx) => {
      const customer = await tx.customer.upsert({
        where: { phone: safePhone },
        update: { fullName: safeName, address: safeGeo },
        create: { fullName: safeName, phone: safePhone, city: 'Ouagadougou', address: safeGeo }
      });

      return tx.order.create({
        data: {
          orderNumber,
          customerId: customer.id,
          totalAmount: Number(totalAmount) || 5000,
          status: 'PENDING',
          paymentMethod: 'CASH_ON_DELIVERY',
          paymentStatus: false,
          notes: `Secrétaire | Articles: ${safeItems} | Géo: ${safeGeo}`
        }
      });
    });

    const now = new Date(order.createdAt);
    const dateStr = now.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
    const timeStr = now.toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit'
    });
    const dateTimeStr = `${dateStr} à ${timeStr}`;

    const message =
      `Bonjour Madame la Secrétaire, nouvelle demande de livraison SUPER KILICHI :\n` +
      `• Commande ${orderLabel} : ${safeItems}\n` +
      `• Livraison à Mr/Mdm : ${safeName}\n` +
      `• Géolocalisation : ${safeGeo}\n` +
      `• Date et heure : ${dateTimeStr}`;

    res.status(201).json({
      orderNumber: order.orderNumber,
      orderLabel,
      fullName: safeName,
      geolocation: safeGeo,
      itemsSummary: safeItems,
      dateTimeStr,
      message
    });
  } catch (err) {
    console.error('Erreur delivery-request :', err);
    res.status(400).json({ error: 'Impossible de créer la commande en base de données' });
  }
});