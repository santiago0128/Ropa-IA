const { z } = require('zod');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const USER_SELECT = {
  id: true, email: true, name: true, avatarUrl: true,
  subscriptionTier: true, creditsRemaining: true,
  gender: true, age: true, stylePreferences: true, onboardingCompleted: true,
};

const profileSchema = z.object({
  name: z.string().min(2).max(100).optional(),
});

const onboardingSchema = z.object({
  gender: z.enum(['MALE', 'FEMALE', 'NON_BINARY', 'PREFER_NOT']),
  age: z.number().int().min(13).max(100),
  stylePreferences: z.array(z.string()).min(1),
});

const updateProfile = async (req, res, next) => {
  try {
    const data = profileSchema.parse(req.body);
    const avatarUrl = req.file?.path;

    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        ...(data.name && { name: data.name }),
        ...(avatarUrl && { avatarUrl }),
      },
      select: USER_SELECT,
    });

    res.json(user);
  } catch (error) {
    next(error);
  }
};

const saveOnboarding = async (req, res, next) => {
  try {
    const data = onboardingSchema.parse(req.body);

    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        gender: data.gender,
        age: data.age,
        stylePreferences: JSON.stringify(data.stylePreferences),
        onboardingCompleted: true,
      },
      select: USER_SELECT,
    });

    res.json({ user });
  } catch (error) {
    next(error);
  }
};

const getStats = async (req, res, next) => {
  try {
    const [clothingCount, outfitCount, mostWorn, recentOutfits] = await Promise.all([
      prisma.clothingItem.count({ where: { userId: req.user.id } }),
      prisma.outfit.count({ where: { userId: req.user.id } }),
      prisma.clothingItem.findMany({
        where: { userId: req.user.id },
        orderBy: { timesWorn: 'desc' },
        take: 5,
      }),
      prisma.outfit.findMany({
        where: { userId: req.user.id },
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: { items: { include: { clothingItem: true } } },
      }),
    ]);

    const byCategory = await prisma.clothingItem.groupBy({
      by: ['category'],
      where: { userId: req.user.id },
      _count: { category: true },
    });

    res.json({
      clothingCount,
      outfitCount,
      mostWorn,
      recentOutfits,
      byCategory: byCategory.map(c => ({ category: c.category, count: c._count.category })),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { updateProfile, getStats, saveOnboarding };
