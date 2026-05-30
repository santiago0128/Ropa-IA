const { PrismaClient } = require('@prisma/client');
const OpenAI = require('openai');

const prisma = new PrismaClient();
const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const AI_MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';

const parseJsonField = (value) => {
  if (Array.isArray(value)) return value;
  try { return JSON.parse(value || '[]'); } catch { return []; }
};

const STYLE_LABELS = {
  CLASSIC: 'clásico', CASUAL: 'casual', STREETWEAR: 'streetwear/urbano', FORMAL: 'formal',
  SPORTY: 'deportivo', BOHEMIAN: 'bohemio', MINIMALIST: 'minimalista', TRENDY: 'trendy',
  ANDROGYNOUS: 'andrógino (mezcla masculino y femenino)',
  FEMININE_EDGE: 'femenino bold con actitud',
  MASCULINE_SOFT: 'masculino con toques delicados',
  GENDER_FREE: 'sin género, total libertad de expresión',
};

const GENDER_LABELS = {
  MALE: 'hombre', FEMALE: 'mujer', NON_BINARY: 'persona no binaria', PREFER_NOT: 'persona',
};

const buildWardrobeContext = (items) => {
  if (!items.length) return 'El usuario aún no tiene prendas en su armario.';
  const byCategory = {};
  items.forEach(item => {
    if (!byCategory[item.category]) byCategory[item.category] = [];
    byCategory[item.category].push(item);
  });
  return Object.entries(byCategory).map(([cat, catItems]) => {
    const list = catItems.map(i => {
      const tags = parseJsonField(i.tags);
      return `  - ${i.name} (${i.color}${i.brand ? `, ${i.brand}` : ''}${tags.length ? `, tags: ${tags.join('/')}` : ''})`;
    }).join('\n');
    return `${cat}:\n${list}`;
  }).join('\n\n');
};

const buildSystemPrompt = (user, wardrobeItems) => {
  const gender = user.gender && user.gender !== 'PREFER_NOT' ? GENDER_LABELS[user.gender] || 'persona' : 'persona';
  const age = user.age ? `${user.age} años` : null;
  const styles = parseJsonField(user.stylePreferences).map(s => STYLE_LABELS[s] || s).join(', ');

  const profileLines = [
    `- Género: ${gender}`,
    age ? `- Edad: ${age}` : null,
    styles ? `- Estilos preferidos: ${styles}` : null,
    `- Prendas en armario: ${wardrobeItems.length}`,
  ].filter(Boolean).join('\n');

  return `Eres Vesti, un asesor de moda personal experto, empático y directo.

PERFIL DEL USUARIO:
${profileLines}

ARMARIO ACTUAL:
${buildWardrobeContext(wardrobeItems)}

CÓMO RESPONDER:
- Cuando el usuario adjunte una imagen de una prenda o look que quiere comprar/evaluar, analízala visualmente y da una recomendación concreta
- Al analizar una imagen: describe qué ves, si combina con su estilo y armario, y si vale la pena comprarlo
- Siempre relaciona la recomendación con prendas concretas que el usuario ya tiene
- Si ves huecos en el armario (sin zapatos formales, sin abrigo, etc.), menciónalo
- Sugiere colores, materiales y marcas accesibles
- Tono cercano, como un amigo experto en moda
- Respuestas concisas: máximo 200 palabras salvo que pidan más detalle
- Siempre en español`;
};

const chat = async (req, res, next) => {
  try {
    const { message, history = [], images = [] } = req.body;

    if (!message?.trim() && images.length === 0) {
      return res.status(400).json({ error: 'Envía un mensaje o una imagen' });
    }

    const [user, wardrobeItems] = await Promise.all([
      prisma.user.findUnique({
        where: { id: req.user.id },
        select: { gender: true, age: true, stylePreferences: true, name: true },
      }),
      prisma.clothingItem.findMany({
        where: { userId: req.user.id },
        select: { name: true, category: true, color: true, brand: true, tags: true, description: true, timesWorn: true },
        orderBy: { createdAt: 'desc' },
        take: 60,
      }),
    ]);

    const systemPrompt = buildSystemPrompt(user, wardrobeItems);

    const recentHistory = history.slice(-10).map(msg => ({
      role: msg.role,
      content: msg.content,
    }));

    // Construir el contenido del mensaje actual (texto + imágenes opcionales)
    const userContent = [];

    // Agregar imágenes adjuntas (en base64)
    for (const img of images) {
      if (!img.base64 || !img.mimeType) continue;
      userContent.push({
        type: 'image_url',
        image_url: {
          url: `data:${img.mimeType};base64,${img.base64}`,
          detail: 'low',
        },
      });
    }

    // Agregar texto
    const textContent = message?.trim() || (images.length > 0 ? '¿Qué opinas de esta prenda? ¿Combina con mi estilo y armario?' : '');
    userContent.push({ type: 'text', text: textContent });

    const messages = [
      { role: 'system', content: systemPrompt },
      ...recentHistory,
      { role: 'user', content: userContent },
    ];

    const response = await client.chat.completions.create({
      model: AI_MODEL,
      max_completion_tokens: 600,
      messages,
    });

    const reply = response.choices[0].message.content;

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
        actionType: 'ADVISOR_CHAT',
        creditsUsed: isUnlimited ? 0 : 1,
        metadata: JSON.stringify({
          inputTokens: response.usage.prompt_tokens,
          outputTokens: response.usage.completion_tokens,
          hasImages: images.length > 0,
        }),
      },
    });

    res.json({
      reply,
      role: 'assistant',
      creditsRemaining: isUnlimited ? null : req.user.creditsRemaining - 1,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { chat };
