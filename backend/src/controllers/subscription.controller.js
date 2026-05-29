const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const getStripe = () => {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key || key.trim() === '') {
    const err = new Error('El sistema de pagos no está configurado todavía. Por favor contacta al soporte.');
    err.statusCode = 503;
    throw err;
  }
  return require('stripe')(key);
};

const PLANS = {
  PREMIUM: {
    name: 'Plan Premium',
    price: 20.00,
    credits: -1,
    clothingLimit: -1,
    stripePriceId: process.env.STRIPE_PRICE_PREMIUM,
    features: ['Outfits ilimitados', 'Prendas ilimitadas', 'Estilismo personalizado', 'Estadísticas avanzadas'],
  },
};

const getPlans = (req, res) => {
  res.json({
    plans: [
      { tier: 'FREE', name: 'Gratuito', price: 0, credits: 5, clothingLimit: 10, features: ['5 consultas de estilo', 'Hasta 10 prendas', 'Estilismo básico'] },
      { tier: 'PREMIUM', ...PLANS.PREMIUM },
    ],
    creditPack: { name: '10 Consultas de estilo', price: 8.00, credits: 10 },
  });
};

const createCheckoutSession = async (req, res, next) => {
  try {
    // Usuario demo no necesita suscripción
    if (req.user.isDemo) {
      return res.status(400).json({ error: 'La cuenta demo ya tiene acceso Premium ilimitado.' });
    }
    const stripe = getStripe();
    const { plan, successUrl, cancelUrl } = req.body;

    if (!PLANS[plan]) return res.status(400).json({ error: 'Plan inválido' });

    const planConfig = PLANS[plan];
    let customerId = null;
    const existing = await prisma.subscription.findFirst({
      where: { userId: req.user.id, status: 'ACTIVE' },
    });
    if (existing?.stripeCustomerId) customerId = existing.stripeCustomerId;

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      payment_method_types: ['card'],
      customer: customerId || undefined,
      customer_email: customerId ? undefined : req.user.email,
      line_items: [{ price: planConfig.stripePriceId, quantity: 1 }],
      success_url: successUrl || `${process.env.FRONTEND_URL}/subscription/success`,
      cancel_url: cancelUrl || `${process.env.FRONTEND_URL}/subscription/cancel`,
      metadata: { userId: req.user.id, plan },
    });

    res.json({ sessionId: session.id, url: session.url });
  } catch (error) {
    next(error);
  }
};

const buyCredits = async (req, res, next) => {
  try {
    if (req.user.isDemo) {
      return res.status(400).json({ error: 'La cuenta demo ya tiene créditos ilimitados.' });
    }
    const stripe = getStripe();
    const { successUrl, cancelUrl } = req.body;

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      payment_method_types: ['card'],
      customer_email: req.user.email,
      line_items: [{ price: process.env.STRIPE_PRICE_CREDITS, quantity: 1 }],
      success_url: successUrl || `${process.env.FRONTEND_URL}/credits/success`,
      cancel_url: cancelUrl || `${process.env.FRONTEND_URL}/credits/cancel`,
      metadata: { userId: req.user.id, type: 'credits', credits: '10', amount: '8.00' },
    });

    res.json({ sessionId: session.id, url: session.url });
  } catch (error) {
    next(error);
  }
};

const cancelSubscription = async (req, res, next) => {
  try {
    const stripe = getStripe();
    const subscription = await prisma.subscription.findFirst({
      where: { userId: req.user.id, status: 'ACTIVE' },
    });

    if (!subscription?.stripeSubscriptionId) {
      return res.status(404).json({ error: 'No tienes una suscripción activa' });
    }

    await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
      cancel_at_period_end: true,
    });

    await prisma.subscription.update({
      where: { id: subscription.id },
      data: { cancelAtPeriodEnd: true },
    });

    res.json({ message: 'Suscripción cancelada al final del período' });
  } catch (error) {
    next(error);
  }
};

const getSubscription = async (req, res, next) => {
  try {
    const subscription = await prisma.subscription.findFirst({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ subscription, creditsRemaining: req.user.creditsRemaining });
  } catch (error) {
    next(error);
  }
};

const handleWebhook = async (req, res, next) => {
  try {
    const stripe = getStripe();
    const sig = req.headers['stripe-signature'];
    const event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        const { userId, plan, type, credits } = session.metadata;

        if (type === 'credits') {
          await prisma.user.update({
            where: { id: userId },
            data: { creditsRemaining: { increment: parseInt(credits) } },
          });
          break;
        }

        const stripeSubscription = await stripe.subscriptions.retrieve(session.subscription);
        await prisma.subscription.upsert({
          where: { stripeSubscriptionId: session.subscription },
          create: {
            userId, plan, status: 'ACTIVE',
            stripeSubscriptionId: session.subscription,
            stripeCustomerId: session.customer,
            currentPeriodStart: new Date(stripeSubscription.current_period_start * 1000),
            currentPeriodEnd: new Date(stripeSubscription.current_period_end * 1000),
          },
          update: {
            status: 'ACTIVE',
            currentPeriodStart: new Date(stripeSubscription.current_period_start * 1000),
            currentPeriodEnd: new Date(stripeSubscription.current_period_end * 1000),
          },
        });

        const creditsToSet = plan === 'PREMIUM' ? 9999 : PLANS[plan]?.credits || 0;
        await prisma.user.update({
          where: { id: userId },
          data: { subscriptionTier: plan, subscriptionExpiresAt: new Date(stripeSubscription.current_period_end * 1000), creditsRemaining: creditsToSet },
        });
        break;
      }
      case 'customer.subscription.deleted': {
        const sub = event.data.object;
        await prisma.subscription.updateMany({ where: { stripeSubscriptionId: sub.id }, data: { status: 'CANCELED' } });
        const dbSub = await prisma.subscription.findFirst({ where: { stripeSubscriptionId: sub.id } });
        if (dbSub) {
          await prisma.user.update({ where: { id: dbSub.userId }, data: { subscriptionTier: 'FREE', creditsRemaining: 5, subscriptionExpiresAt: null } });
        }
        break;
      }
      case 'invoice.payment_failed': {
        const invoice = event.data.object;
        await prisma.subscription.updateMany({ where: { stripeSubscriptionId: invoice.subscription }, data: { status: 'PAST_DUE' } });
        break;
      }
    }

    res.json({ received: true });
  } catch (error) {
    next(error);
  }
};

module.exports = { getPlans, createCheckoutSession, cancelSubscription, getSubscription, handleWebhook, buyCredits };
