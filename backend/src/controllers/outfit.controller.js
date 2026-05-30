const { z } = require('zod');
const { PrismaClient } = require('@prisma/client');
const aiService = require('../services/ai.service');

const prisma = new PrismaClient();

const generateOutfitSchema = z.object({
  occasion: z.string().optional(),
  vibe: z.string().max(100).optional(),
  season: z.enum(['SPRING', 'SUMMER', 'AUTUMN', 'WINTER', 'ALL_SEASON']).optional(),
  preferences: z.string().max(500).optional(),
  clothingItemIds: z.array(z.string()).optional(),
  gender: z.string().optional(),
  age: z.number().optional(),
  stylePreferences: z.array(z.string()).optional(),
});

const getOutfits = async (req, res, next) => {
  try {
    const outfits = await prisma.outfit.findMany({
      where: { userId: req.user.id },
      include: { items: { include: { clothingItem: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ outfits });
  } catch (error) {
    next(error);
  }
};

const getOutfit = async (req, res, next) => {
  try {
    const outfit = await prisma.outfit.findFirst({
      where: { id: req.params.id, userId: req.user.id },
      include: { items: { include: { clothingItem: true } } },
    });
    if (!outfit) return res.status(404).json({ error: 'Outfit no encontrado' });
    res.json(outfit);
  } catch (error) {
    next(error);
  }
};

const generateOutfit = async (req, res, next) => {
  try {
    const data = generateOutfitSchema.parse(req.body);

    // 1. Cargar prendas del usuario
    let clothingItems;
    if (data.clothingItemIds?.length) {
      clothingItems = await prisma.clothingItem.findMany({
        where: { id: { in: data.clothingItemIds }, userId: req.user.id },
      });
    } else {
      clothingItems = await prisma.clothingItem.findMany({
        where: { userId: req.user.id },
        take: 50,
      });
    }

    if (clothingItems.length < 2) {
      return res.status(400).json({ error: 'Necesitas al menos 2 prendas para generar un outfit' });
    }

    // 2. Perfil del usuario
    const userProfile = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { gender: true, age: true, stylePreferences: true },
    });
    const profileData = {
      gender: data.gender || userProfile?.gender,
      age: data.age || userProfile?.age,
      stylePreferences: data.stylePreferences || (() => {
        try { return JSON.parse(userProfile?.stylePreferences || '[]'); } catch { return []; }
      })(),
    };

    // 3. Historial reciente (últimos 14 días) para variedad
    const fourteenDaysAgo = new Date();
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);

    const recentCalendar = await prisma.outfitCalendar.findMany({
      where: { userId: req.user.id, wornDate: { gte: fourteenDaysAgo } },
      include: { outfit: { include: { items: true } } },
    });

    const recentItemIds = [...new Set(
      recentCalendar.flatMap(c => c.outfit.items.map(i => i.clothingItemId))
    )];

    // 4. Llamar a la IA
    const result = await aiService.generateOutfit({
      clothingItems,
      occasion: data.occasion,
      vibe: data.vibe,
      season: data.season,
      preferences: data.preferences,
      userProfile: profileData,
      recentItemIds,
      totalWardrobe: clothingItems.length,
    });

    // 5. Descontar crédito
    const isUnlimited = req.user.isDemo || req.user.subscriptionTier === 'PREMIUM';
    if (!isUnlimited) {
      await prisma.user.update({
        where: { id: req.user.id },
        data: { creditsRemaining: { decrement: 1 } },
      });
    }

    await prisma.usageLog.create({
      data: {
        userId: req.user.id,
        actionType: 'GENERATE_OUTFIT',
        creditsUsed: isUnlimited ? 0 : 1,
        metadata: JSON.stringify({ inputTokens: result.inputTokens, outputTokens: result.outputTokens }),
      },
    });

    // 6. Construir respuesta con prendas resueltas
    const outfits = (result.parsed.outfits || []).map(outfit => ({
      ...outfit,
      selectedItems: clothingItems.filter(item => outfit.selected_item_ids?.includes(item.id)),
    }));

    res.json({
      outfits,
      creditsRemaining: isUnlimited ? null : req.user.creditsRemaining - 1,
    });
  } catch (error) {
    next(error);
  }
};

const saveOutfit = async (req, res, next) => {
  try {
    const { name, occasion, season, clothingItemIds, aiGenerated, aiPromptUsed, aiResponse, notes } = req.body;

    const items = await prisma.clothingItem.findMany({
      where: { id: { in: clothingItemIds }, userId: req.user.id },
    });

    if (items.length === 0) {
      return res.status(400).json({ error: 'No se encontraron prendas válidas' });
    }

    const outfit = await prisma.outfit.create({
      data: {
        userId: req.user.id,
        name,
        occasion,
        season,
        aiGenerated: aiGenerated || false,
        aiPromptUsed,
        aiResponse,
        notes,
        items: { create: clothingItemIds.map(id => ({ clothingItemId: id })) },
      },
      include: { items: { include: { clothingItem: true } } },
    });

    res.status(201).json(outfit);
  } catch (error) {
    next(error);
  }
};

const updateOutfit = async (req, res, next) => {
  try {
    const existing = await prisma.outfit.findFirst({ where: { id: req.params.id, userId: req.user.id } });
    if (!existing) return res.status(404).json({ error: 'Outfit no encontrado' });

    const { name, occasion, season, rating, notes } = req.body;
    const outfit = await prisma.outfit.update({
      where: { id: req.params.id },
      data: { name, occasion, season, rating, notes },
      include: { items: { include: { clothingItem: true } } },
    });
    res.json(outfit);
  } catch (error) {
    next(error);
  }
};

const deleteOutfit = async (req, res, next) => {
  try {
    const outfit = await prisma.outfit.findFirst({ where: { id: req.params.id, userId: req.user.id } });
    if (!outfit) return res.status(404).json({ error: 'Outfit no encontrado' });

    // Eliminar entradas de calendario antes de eliminar el outfit
    await prisma.outfitCalendar.deleteMany({ where: { outfitId: req.params.id } });
    await prisma.outfit.delete({ where: { id: req.params.id } });
    res.json({ message: 'Outfit eliminado' });
  } catch (error) {
    next(error);
  }
};

// ── Calendario ──────────────────────────────────────────────────

const getCalendar = async (req, res, next) => {
  try {
    const { month, year } = req.query;
    const where = { userId: req.user.id };

    if (month && year) {
      const start = new Date(Number(year), Number(month) - 1, 1);
      const end = new Date(Number(year), Number(month), 0, 23, 59, 59);
      where.wornDate = { gte: start, lte: end };
    }

    const entries = await prisma.outfitCalendar.findMany({
      where,
      include: {
        outfit: {
          include: { items: { include: { clothingItem: true } } },
        },
      },
      orderBy: { wornDate: 'desc' },
    });

    res.json({ entries });
  } catch (error) {
    next(error);
  }
};

const addToCalendar = async (req, res, next) => {
  try {
    const { outfitId, wornDate, notes } = req.body;

    const outfit = await prisma.outfit.findFirst({ where: { id: outfitId, userId: req.user.id } });
    if (!outfit) return res.status(404).json({ error: 'Outfit no encontrado' });

    const entry = await prisma.outfitCalendar.create({
      data: {
        userId: req.user.id,
        outfitId,
        wornDate: new Date(wornDate),
        notes,
      },
      include: { outfit: { include: { items: { include: { clothingItem: true } } } } },
    });

    // Actualizar timesWorn y lastWornAt de cada prenda del outfit
    const itemIds = entry.outfit.items.map(i => i.clothingItemId);
    await prisma.clothingItem.updateMany({
      where: { id: { in: itemIds } },
      data: { timesWorn: { increment: 1 }, lastWornAt: new Date(wornDate) },
    });

    res.status(201).json(entry);
  } catch (error) {
    next(error);
  }
};

const removeFromCalendar = async (req, res, next) => {
  try {
    const entry = await prisma.outfitCalendar.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!entry) return res.status(404).json({ error: 'Entrada no encontrada' });

    await prisma.outfitCalendar.delete({ where: { id: req.params.id } });
    res.json({ message: 'Entrada eliminada del calendario' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getOutfits, getOutfit, generateOutfit, saveOutfit, updateOutfit, deleteOutfit,
  getCalendar, addToCalendar, removeFromCalendar,
};
