const { z } = require('zod');
const { PrismaClient } = require('@prisma/client');
const aiService = require('../services/ai.service');

const prisma = new PrismaClient();

const generateOutfitSchema = z.object({
  occasion: z.string().optional(),
  season: z.enum(['SPRING', 'SUMMER', 'AUTUMN', 'WINTER', 'ALL_SEASON']).optional(),
  preferences: z.string().max(500).optional(),
  clothingItemIds: z.array(z.string()).optional(),
  mode: z.enum(['single', 'multiple']).optional().default('single'),
  // Perfil del usuario para personalización
  gender: z.string().optional(),
  age: z.number().optional(),
  stylePreferences: z.array(z.string()).optional(),
});

const getOutfits = async (req, res, next) => {
  try {
    const outfits = await prisma.outfit.findMany({
      where: { userId: req.user.id },
      include: {
        items: { include: { clothingItem: true } },
      },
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

    let clothingItems;
    if (data.clothingItemIds?.length) {
      clothingItems = await prisma.clothingItem.findMany({
        where: { id: { in: data.clothingItemIds }, userId: req.user.id },
      });
    } else {
      clothingItems = await prisma.clothingItem.findMany({
        where: { userId: req.user.id },
        take: 30,
      });
    }

    if (clothingItems.length < 2) {
      return res.status(400).json({ error: 'Necesitas al menos 2 prendas para generar un outfit' });
    }

    // Enriquecer con perfil del usuario si está disponible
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

    const result = await aiService.generateOutfit({
      clothingItems,
      occasion: data.occasion,
      season: data.season,
      preferences: data.preferences,
      mode: data.mode,
      userProfile: profileData,
    });

    const isUnlimited = req.user.isDemo || req.user.subscriptionTier === 'PREMIUM';

    // Descontar crédito solo si no es premium ni demo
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
        metadata: JSON.stringify({
          inputTokens: result.inputTokens,
          outputTokens: result.outputTokens,
        }),
      },
    });

    // Modo múltiple: devuelve varios outfits
    if (data.mode === 'multiple' && result.parsed.outfits) {
      const outfitsWithItems = result.parsed.outfits.map(outfit => ({
        ...outfit,
        selectedItems: clothingItems.filter(item =>
          outfit.selected_item_ids?.includes(item.id)
        ),
      }));
      return res.json({
        mode: 'multiple',
        outfits: outfitsWithItems,
        creditsRemaining: isUnlimited ? null : req.user.creditsRemaining - 1,
      });
    }

    // Modo single: devuelve un outfit
    const selectedItems = clothingItems.filter(item =>
      result.parsed.selected_item_ids?.includes(item.id)
    );

    res.json({
      mode: 'single',
      suggestion: result.parsed,
      selectedItems,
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
      return res.status(400).json({ error: 'No se encontraron prendas válidas para guardar' });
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
        items: {
          create: clothingItemIds.map(id => ({ clothingItemId: id })),
        },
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
    const existing = await prisma.outfit.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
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
    const outfit = await prisma.outfit.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!outfit) return res.status(404).json({ error: 'Outfit no encontrado' });

    await prisma.outfit.delete({ where: { id: req.params.id } });
    res.json({ message: 'Outfit eliminado' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getOutfits, getOutfit, generateOutfit, saveOutfit, updateOutfit, deleteOutfit };
