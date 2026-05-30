const OpenAI = require('openai');
const { getImageBase64 } = require('./cloudinary.service');

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const AI_MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';

const parseJsonField = (value) => {
  if (Array.isArray(value)) return value;
  try { return JSON.parse(value || '[]'); } catch { return []; }
};

const buildClothingDescription = (item) => {
  const tags = parseJsonField(item.tags);
  const seasons = parseJsonField(item.seasons);
  const parts = [`[ID: ${item.id}]`, item.name, `Categoría: ${item.category}`, `Color: ${item.color}`];
  if (item.brand) parts.push(`Marca: ${item.brand}`);
  if (seasons.length) parts.push(`Temporadas: ${seasons.join(', ')}`);
  if (tags.length) parts.push(`Tags: ${tags.join(', ')}`);
  if (item.description) parts.push(`Descripción: ${item.description}`);
  return parts.join(' | ');
};

const GENDER_LABELS = {
  MALE: 'hombre', FEMALE: 'mujer', NON_BINARY: 'persona no binaria', PREFER_NOT: 'persona',
};

const STYLE_LABELS = {
  CLASSIC: 'clásico', CASUAL: 'casual', STREETWEAR: 'streetwear/urbano', FORMAL: 'formal',
  SPORTY: 'deportivo', BOHEMIAN: 'bohemio', MINIMALIST: 'minimalista', TRENDY: 'trendy',
  ANDROGYNOUS: 'andrógino — mezcla prendas masculinas y femeninas libremente, sin restricciones de género',
  FEMININE_EDGE: 'femenino bold — prendas femeninas con actitud fuerte, atrevidas y con carácter',
  MASCULINE_SOFT: 'masculino suave — prendas típicamente masculinas combinadas con toques delicados o románticos',
  GENDER_FREE: 'sin género — cualquier prenda sin importar si es "para hombre" o "para mujer", total libertad de expresión',
};

// Filtra prendas que encajan con el estilo preferido del usuario
const filterByPreferences = (items, stylePreferences) => {
  if (!stylePreferences?.length) return items;

  const styleTagMap = {
    FORMAL: ['formal', 'elegante', 'oficina', 'traje', 'camisa', 'corbata', 'blazer'],
    CASUAL: ['casual', 'cómodo', 'relajado', 'jeans', 'camiseta', 't-shirt'],
    SPORTY: ['deporte', 'deportivo', 'sport', 'running', 'gym', 'athletic'],
    STREETWEAR: ['streetwear', 'urbano', 'hoodie', 'sudadera', 'sneakers', 'urban'],
    MINIMALIST: ['minimalista', 'básico', 'simple', 'neutro', 'blanco', 'negro', 'gris'],
    TRENDY: ['trendy', 'moda', 'moderno', 'fashionable', 'estampado'],
    BOHEMIAN: ['bohemio', 'boho', 'floral', 'étnico', 'hippie'],
    CLASSIC: ['clásico', 'tradicional', 'oxford', 'polo', 'chino'],
    // Estilos de expresión — no filtran por género, incluyen todo
    ANDROGYNOUS: [],
    FEMININE_EDGE: ['femenino', 'falda', 'vestido', 'blusa', 'tacón', 'floral', 'encaje'],
    MASCULINE_SOFT: ['camisa', 'pantalón', 'chino', 'polo', 'sweater'],
    GENDER_FREE: [],
  };

  // Si el usuario tiene estilos de expresión libre, no filtrar prendas — incluir todo
  const hasOpenStyle = stylePreferences.some(s => ['ANDROGYNOUS', 'GENDER_FREE'].includes(s));
  if (hasOpenStyle) return items;

  const preferredKeywords = stylePreferences.flatMap(s => styleTagMap[s] || []);
  if (!preferredKeywords.length) return items;

  const scored = items.map(item => {
    const text = [item.name, item.category, item.description, ...parseJsonField(item.tags)]
      .join(' ').toLowerCase();
    const score = preferredKeywords.filter(k => text.includes(k)).length;
    return { item, score };
  });

  // Ordenar por score pero mantener todos (solo priorizar, no excluir)
  return scored.sort((a, b) => b.score - a.score).map(s => s.item);
};

const generateOutfit = async ({ clothingItems, occasion, vibe, season, preferences, userProfile = {}, recentItemIds = [], totalWardrobe = 0 }) => {
  // 1. Filtrar por preferencias de estilo del usuario
  const filteredItems = filterByPreferences(clothingItems, userProfile.stylePreferences);

  // 2. Separar prendas con y sin imagen
  const itemsWithImages = filteredItems.filter(i => i.imageUrl);
  const itemsTextOnly = filteredItems.filter(i => !i.imageUrl);

  const userContent = [];

  for (const item of itemsWithImages.slice(0, 15)) {
    try {
      const base64 = await getImageBase64(item.imageUrl);
      if (!base64) { itemsTextOnly.push(item); continue; }
      const mediaType = item.imageUrl.toLowerCase().includes('.png') ? 'image/png' : 'image/jpeg';
      userContent.push({ type: 'image_url', image_url: { url: `data:${mediaType};base64,${base64}`, detail: 'low' } });
      userContent.push({ type: 'text', text: buildClothingDescription(item) });
    } catch {
      itemsTextOnly.push(item);
    }
  }

  if (itemsTextOnly.length > 0) {
    userContent.push({
      type: 'text',
      text: `Prendas sin imagen:\n${itemsTextOnly.map(i => buildClothingDescription(i)).join('\n')}`,
    });
  }

  const allItemIds = filteredItems.map(i => `"${i.id}"`).join(', ');

  // 3. Construir contexto
  const occasionText = occasion ? `OCASIÓN: ${occasion}` : 'OCASIÓN: No especificada';
  const vibeText = vibe ? `FEELING/ESTILO DESEADO: "${vibe}" — PRIORIDAD MÁXIMA. Cada outfit DEBE reflejar este feeling.` : '';
  const seasonText = season ? `TEMPORADA: ${season}` : '';
  const preferencesText = preferences ? `PREFERENCIAS DEL USUARIO: ${preferences}` : '';

  const genderText = userProfile.gender && userProfile.gender !== 'PREFER_NOT'
    ? `GÉNERO: ${GENDER_LABELS[userProfile.gender] || userProfile.gender}` : '';
  const ageText = userProfile.age ? `EDAD: ${userProfile.age} años` : '';
  const stylesText = userProfile.stylePreferences?.length
    ? `ESTILOS PREFERIDOS: ${userProfile.stylePreferences.map(s => STYLE_LABELS[s] || s).join(', ')}` : '';
  const profileSection = [genderText, ageText, stylesText].filter(Boolean).join('\n');
  const profileContext = profileSection ? `\nPERFIL DEL USUARIO:\n${profileSection}` : '';

  // 4. Contexto de variedad basado en historial
  const wardrobeSize = totalWardrobe || filteredItems.length;
  const recentText = recentItemIds.length > 0
    ? `PRENDAS USADAS RECIENTEMENTE (últimos 14 días): [${recentItemIds.map(id => `"${id}"`).join(', ')}]
REGLA DE VARIEDAD: El armario tiene ${wardrobeSize} prendas en total. ${
  wardrobeSize < 10
    ? 'El armario es pequeño, se permite repetir prendas pero intenta variar la combinación.'
    : wardrobeSize < 20
    ? 'Evita usar las mismas 3+ prendas recientes en el mismo outfit.'
    : 'Prioriza prendas que NO están en la lista de recientes. Solo usa una prenda reciente por outfit como máximo, salvo que el usuario lo pida.'
}`
    : 'No hay historial reciente — usa las mejores combinaciones disponibles.';

  const rules = `
REGLAS OBLIGATORIAS:
- Genera EXACTAMENTE 5 outfits, cada uno diferente al resto
- MÁXIMO 1 prenda por categoría: 1 pantalón/falda, 1 top, 1 calzado, opcionalmente 1 abrigo/accesorio
- Solo usa IDs de esta lista: [${allItemIds}]
- Cada outfit debe tener un score del 1 al 5 (5 = más recomendado para la ocasión/feeling)
- Ordénalos de mayor a menor score (el primero es el más recomendado)
- Para reunión/trabajo formal: colores sobrios, sin rotos, sin estampados llamativos
- ${recentText}`;

  const prompt = `Eres un estilista personal experto. Analiza el armario y genera los 5 mejores outfits posibles.

${occasionText}
${vibeText}
${seasonText}
${preferencesText}${profileContext}
${rules}

Responde SOLO con este JSON válido:
{
  "outfits": [
    {
      "outfit_name": "nombre creativo",
      "score": 5,
      "rank_reason": "por qué este es el mejor (1 frase corta)",
      "selected_item_ids": ["id1", "id2", "id3"],
      "occasion": "ocasión",
      "season": "temporada",
      "style_explanation": "por qué funciona este look",
      "styling_tips": ["tip 1", "tip 2"],
      "color_harmony": "armonía de colores"
    }
  ]
}`;

  userContent.push({ type: 'text', text: prompt });

  const response = await client.chat.completions.create({
    model: AI_MODEL,
    max_completion_tokens: 2500,
    messages: [{ role: 'user', content: userContent }],
    response_format: { type: 'json_object' },
  });

  const content = response.choices[0].message.content;
  const parsed = JSON.parse(content);

  return {
    parsed,
    rawResponse: content,
    inputTokens: response.usage.prompt_tokens,
    outputTokens: response.usage.completion_tokens,
  };
};

const analyzeClothingItem = async (imageUrl, existingData = {}) => {
  let base64, mediaType;
  try {
    base64 = await getImageBase64(imageUrl);
    if (!base64) return null;
    mediaType = imageUrl.toLowerCase().includes('.png') ? 'image/png' : 'image/jpeg';
  } catch {
    return null;
  }

  const response = await client.chat.completions.create({
    model: AI_MODEL,
    max_completion_tokens: 512,
    messages: [{
      role: 'user',
      content: [
        { type: 'image_url', image_url: { url: `data:${mediaType};base64,${base64}`, detail: 'low' } },
        {
          type: 'text',
          text: `Analiza esta prenda de ropa y responde SOLO con JSON válido:
{
  "name": "nombre descriptivo de la prenda",
  "category": "una de exactamente: TOPS, BOTTOMS, DRESSES, OUTERWEAR, SHOES, ACCESSORIES, HATS, BAGS, JEWELRY, SPORTSWEAR, UNDERWEAR, OTHER",
  "color": "color principal",
  "tags": ["tag1", "tag2"],
  "seasons": ["una o más de: SPRING, SUMMER, AUTUMN, WINTER, ALL_SEASON"],
  "description": "descripción breve incluyendo detalles como material, estilo, si tiene rotos, rayas, etc"
}
${existingData.name ? `El usuario llama a esta prenda: ${existingData.name}` : ''}`,
        },
      ],
    }],
    response_format: { type: 'json_object' },
  });

  const content = response.choices[0].message.content;
  return JSON.parse(content);
};

module.exports = { generateOutfit, analyzeClothingItem };
