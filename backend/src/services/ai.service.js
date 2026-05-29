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
};

const generateOutfit = async ({ clothingItems, occasion, season, preferences, mode = 'single', userProfile = {} }) => {
  const itemsWithImages = clothingItems.filter(i => i.imageUrl);
  const itemsTextOnly = clothingItems.filter(i => !i.imageUrl);

  const userContent = [];

  // Añadir imágenes con sus IDs claramente
  for (const item of itemsWithImages.slice(0, 15)) {
    try {
      const base64 = await getImageBase64(item.imageUrl);
      if (!base64) { itemsTextOnly.push(item); continue; }
      const mediaType = item.imageUrl.toLowerCase().includes('.png') ? 'image/png' : 'image/jpeg';
      userContent.push({
        type: 'image_url',
        image_url: { url: `data:${mediaType};base64,${base64}`, detail: 'low' },
      });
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

  const allItemIds = clothingItems.map(i => `"${i.id}"`).join(', ');

  const occasionText = occasion ? `OCASIÓN: ${occasion}` : 'OCASIÓN: No especificada (sugiere la más apropiada)';
  const seasonText = season ? `TEMPORADA: ${season}` : 'TEMPORADA: No especificada (sugiere la más apropiada)';
  const preferencesText = preferences ? `PREFERENCIAS ADICIONALES: ${preferences}` : '';

  // Contexto del perfil personal
  const genderText = userProfile.gender && userProfile.gender !== 'PREFER_NOT'
    ? `GÉNERO: ${GENDER_LABELS[userProfile.gender] || userProfile.gender}`
    : '';
  const ageText = userProfile.age ? `EDAD: ${userProfile.age} años` : '';
  const stylesText = userProfile.stylePreferences?.length
    ? `ESTILOS PREFERIDOS: ${userProfile.stylePreferences.map(s => STYLE_LABELS[s] || s).join(', ')}`
    : '';
  const profileSection = [genderText, ageText, stylesText].filter(Boolean).join('\n');

  const rules = `
REGLAS OBLIGATORIAS:
- Un outfit es una combinación coherente de prendas que una persona usa al mismo tiempo
- MÁXIMO 1 prenda por categoría similar: solo 1 pantalón/falda, solo 1 camisa/top, solo 1 zapato, solo 1 abrigo
- NUNCA incluyas 2 pantalones, 2 camisas, 2 zapatos o 2 prendas del mismo tipo en el mismo outfit
- Un outfit completo típico: 1 top + 1 bottom (o vestido) + 1 calzado + opcionalmente 1 accesorio/gorra/bolso
- Solo usa IDs de esta lista: [${allItemIds}]
- Para reunión/trabajo formal: colores sobrios (azul, negro, gris, blanco, beige), sin rotos, sin estampados llamativos
- Para casual: puedes combinar colores y estilos creativamente
- Elige las prendas que MEJOR combinan entre sí en color, estilo y formalidad`;

  const profileContext = profileSection ? `\nPERFIL DEL USUARIO:\n${profileSection}` : '';

  const singlePrompt = `Eres un estilista personal experto que crea looks únicos y personalizados. Analiza las prendas con sus IDs y crea EL MEJOR look posible.

${occasionText}
${seasonText}
${preferencesText}${profileContext}
${rules}

Responde SOLO con este JSON válido:
{
  "outfit_name": "nombre creativo del outfit",
  "selected_item_ids": ["id_exacto_1", "id_exacto_2"],
  "occasion": "ocasión del outfit",
  "season": "temporada",
  "style_explanation": "explica por qué elegiste ESTAS prendas específicas y no otras",
  "styling_tips": ["consejo 1", "consejo 2", "consejo 3"],
  "color_harmony": "describe la armonía de colores"
}`;

  const multiplePrompt = `Eres un estilista personal experto que crea looks únicos y personalizados. Analiza las prendas y crea MÚLTIPLES looks diferentes que se vean bien.

${occasionText}
${seasonText}
${preferencesText}${profileContext}
${rules}

REGLAS ADICIONALES PARA MÚLTIPLES OUTFITS:
- Crea entre 3 y 5 outfits completamente diferentes entre sí
- NINGÚN outfit puede tener la misma combinación de prendas que otro
- Varía los estilos: un outfit más formal, uno más casual, etc.
- Cada outfit debe tener un nombre único y diferente

Responde SOLO con este JSON válido:
{
  "outfits": [
    {
      "outfit_name": "nombre único",
      "selected_item_ids": ["id1", "id2"],
      "occasion": "ocasión sugerida",
      "season": "temporada",
      "style_explanation": "por qué funciona y qué lo hace único",
      "styling_tips": ["consejo 1", "consejo 2"],
      "color_harmony": "armonía de colores"
    }
  ]
}`;

  userContent.push({ type: 'text', text: mode === 'multiple' ? multiplePrompt : singlePrompt });

  const response = await client.chat.completions.create({
    model: AI_MODEL,
    max_completion_tokens: mode === 'multiple' ? 2048 : 1024,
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
