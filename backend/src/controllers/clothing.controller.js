const { z } = require('zod');
const { PrismaClient } = require('@prisma/client');
const { deleteImage } = require('../services/cloudinary.service');

const prisma = new PrismaClient();

const clothingLimits = { FREE: 10, BASIC: 100, PREMIUM: Infinity };

const clothingSchema = z.object({
  name: z.string().min(1).max(100),
  category: z.enum(['TOPS', 'BOTTOMS', 'DRESSES', 'OUTERWEAR', 'SHOES', 'ACCESSORIES', 'HATS', 'BAGS', 'JEWELRY', 'SPORTSWEAR', 'UNDERWEAR', 'OTHER']),
  color: z.string().min(1).max(50),
  brand: z.string().max(100).optional(),
  tags: z.array(z.string()).optional().default([]),
  seasons: z.array(z.enum(['SPRING', 'SUMMER', 'AUTUMN', 'WINTER', 'ALL_SEASON'])).optional().default([]),
  description: z.string().max(500).optional(),
});

const parseJsonField = (value) => {
  if (Array.isArray(value)) return value;
  try { return JSON.parse(value || '[]'); } catch { return []; }
};

const serializeItem = (item) => ({
  ...item,
  tags: parseJsonField(item.tags),
  seasons: parseJsonField(item.seasons),
});

const getClothing = async (req, res, next) => {
  try {
    const { category, search } = req.query;
    const where = { userId: req.user.id };
    if (category) where.category = category;
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { brand: { contains: search } },
      ];
    }

    const items = await prisma.clothingItem.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    res.json({ items: items.map(serializeItem), total: items.length });
  } catch (error) {
    next(error);
  }
};

const getClothingItem = async (req, res, next) => {
  try {
    const item = await prisma.clothingItem.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!item) return res.status(404).json({ error: 'Prenda no encontrada' });
    res.json(serializeItem(item));
  } catch (error) {
    next(error);
  }
};

const createClothingItem = async (req, res, next) => {
  try {
    const count = await prisma.clothingItem.count({ where: { userId: req.user.id } });
    // Demo tiene límite de PREMIUM (ilimitado)
    const tier = req.user.isDemo ? 'PREMIUM' : req.user.subscriptionTier;
    const limit = clothingLimits[tier] ?? 10;
    if (count >= limit) {
      return res.status(403).json({
        error: `Límite de prendas alcanzado (${limit}). ${tier === 'FREE' ? 'Compra créditos o suscríbete a Premium.' : 'Actualiza tu plan.'}`,
        code: 'CLOTHING_LIMIT_REACHED',
      });
    }

    let bodyRaw = req.body;
    if (typeof req.body.data === 'string') {
      try { bodyRaw = JSON.parse(req.body.data); } catch {}
    }
    const data = clothingSchema.parse(bodyRaw);
    const imageUrl = req.file
      ? `http://${req.hostname}:${process.env.PORT || 3000}/uploads/${req.file.filename}`
      : null;

    const item = await prisma.clothingItem.create({
      data: {
        name: data.name,
        category: data.category,
        color: data.color,
        brand: data.brand,
        description: data.description,
        tags: JSON.stringify(data.tags),
        seasons: JSON.stringify(data.seasons),
        userId: req.user.id,
        imageUrl,
      },
    });

    res.status(201).json(serializeItem(item));
  } catch (error) {
    next(error);
  }
};

const updateClothingItem = async (req, res, next) => {
  try {
    const existing = await prisma.clothingItem.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!existing) return res.status(404).json({ error: 'Prenda no encontrada' });

    let bodyRaw = req.body;
    if (typeof req.body.data === 'string') {
      try { bodyRaw = JSON.parse(req.body.data); } catch {}
    }
    const data = clothingSchema.partial().parse(bodyRaw);

    let imageUrl = existing.imageUrl;
    if (req.file) {
      if (existing.imageUrl) await deleteImage(existing.imageUrl);
      imageUrl = `http://${req.hostname}:${process.env.PORT || 3000}/uploads/${req.file.filename}`;
    }

    const updateData = { imageUrl };
    if (data.name !== undefined) updateData.name = data.name;
    if (data.category !== undefined) updateData.category = data.category;
    if (data.color !== undefined) updateData.color = data.color;
    if (data.brand !== undefined) updateData.brand = data.brand;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.tags !== undefined) updateData.tags = JSON.stringify(data.tags);
    if (data.seasons !== undefined) updateData.seasons = JSON.stringify(data.seasons);

    const item = await prisma.clothingItem.update({
      where: { id: req.params.id },
      data: updateData,
    });

    res.json(serializeItem(item));
  } catch (error) {
    next(error);
  }
};

const deleteClothingItem = async (req, res, next) => {
  try {
    const item = await prisma.clothingItem.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!item) return res.status(404).json({ error: 'Prenda no encontrada' });

    if (item.imageUrl) await deleteImage(item.imageUrl);
    await prisma.clothingItem.delete({ where: { id: req.params.id } });

    res.json({ message: 'Prenda eliminada correctamente' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getClothing, getClothingItem, createClothingItem, updateClothingItem, deleteClothingItem };
