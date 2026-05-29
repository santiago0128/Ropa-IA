const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Token de acceso requerido' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        email: true,
        name: true,
        subscriptionTier: true,
        subscriptionExpiresAt: true,
        creditsRemaining: true,
        isDemo: true,
      },
    });

    if (!user) {
      return res.status(401).json({ error: 'Usuario no encontrado' });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expirado', code: 'TOKEN_EXPIRED' });
    }
    return res.status(401).json({ error: 'Token inválido' });
  }
};

const checkSubscription = (requiredTier) => {
  return (req, res, next) => {
    const user = req.user;
    const tierOrder = { FREE: 0, BASIC: 1, PREMIUM: 2 };

    if (tierOrder[user.subscriptionTier] < tierOrder[requiredTier]) {
      return res.status(403).json({
        error: 'Plan insuficiente',
        required: requiredTier,
        current: user.subscriptionTier,
        upgrade_url: '/api/subscriptions/plans',
      });
    }

    if (user.subscriptionTier !== 'FREE' && user.subscriptionExpiresAt) {
      if (new Date() > new Date(user.subscriptionExpiresAt)) {
        return res.status(403).json({
          error: 'Suscripción expirada',
          code: 'SUBSCRIPTION_EXPIRED',
        });
      }
    }

    next();
  };
};

const checkCredits = async (req, res, next) => {
  const user = req.user;

  // Demo y Premium: ilimitado
  if (user.isDemo || user.subscriptionTier === 'PREMIUM') {
    return next();
  }

  if (user.creditsRemaining <= 0) {
    return res.status(403).json({
      error: 'Sin créditos disponibles. Compra más consultas o suscríbete a Premium.',
      code: 'NO_CREDITS',
      creditsRemaining: 0,
      upgrade_url: '/api/subscriptions/plans',
    });
  }

  next();
};

module.exports = { authenticate, checkSubscription, checkCredits };
