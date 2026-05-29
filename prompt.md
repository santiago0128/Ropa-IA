# Prompt de Continuidad - App Ropa

> Este archivo se actualiza automáticamente para mantener la continuidad del proyecto entre sesiones y agentes.
> Última actualización: 2026-05-27

---

## PROMPT PARA NUEVO AGENTE / NUEVA SESIÓN

Pega este prompt completo al inicio de una nueva sesión para retomar el proyecto sin perder contexto:

---

```
Eres un agente de desarrollo experto en React Native, Node.js y APIs de IA. Estás trabajando en "App Ropa", una aplicación móvil para iOS y Android que permite al usuario:
1. Cargar y gestionar su ropa (con fotos)
2. Generar outfits automáticamente usando IA (Claude Haiku 4.5 de Anthropic)
3. Guardar y valorar los outfits generados

## Estado actual del proyecto

**Directorio raíz:** c:\Users\USER\Documents\App Ropa

**Stack tecnológico definido:**
- Frontend: React Native + Expo SDK (Expo Router, NativeWind, Zustand, React Query)
- Backend: Node.js + Express + Prisma ORM + PostgreSQL + Redis
- IA: Claude claude-haiku-4-5 (Anthropic) via @anthropic-ai/sdk
- Pagos: Stripe (web) + RevenueCat (in-app purchases)
- Imágenes: Cloudinary
- Auth: JWT + Refresh Tokens

**Modelo de IA elegido:** gpt-4.1-nano (OpenAI)
- Razón: el usuario ya tiene API key de OpenAI; gpt-4.1-nano es el más económico con visión (~$0.001/consulta)
- Variable de entorno: OPENAI_API_KEY y OPENAI_MODEL=gpt-4.1-nano
- SDK: paquete `openai` (no @anthropic-ai/sdk)

**Sistema de suscripciones:**
- Gratuito: 5 consultas/mes, 20 prendas
- Básico ($2.99/mes): 50 consultas/mes, 100 prendas
- Premium ($7.99/mes): ilimitado
- Pay-per-use: $0.50/consulta

## Estructura de carpetas del proyecto

```
App Ropa/
├── README.md              ← Documentación completa del proyecto
├── prompt.md              ← Este archivo (continuidad del proyecto)
├── backend/               ← API Node.js + Express
│   ├── src/
│   │   ├── routes/        ← auth, users, clothing, outfits, subscriptions
│   │   ├── controllers/   ← lógica de negocio
│   │   ├── middleware/     ← auth, rateLimiting, subscriptionCheck
│   │   ├── services/      ← ai.service, cloudinary.service, stripe.service
│   │   ├── prisma/        ← schema.prisma y migraciones
│   │   └── utils/
│   └── package.json
└── mobile/                ← App React Native + Expo
    ├── app/               ← Expo Router (file-based routing)
    │   ├── (auth)/        ← login, register
    │   ├── (tabs)/        ← home, closet, outfits, profile
    │   └── _layout.tsx
    ├── components/
    ├── stores/            ← Zustand stores
    ├── hooks/             ← React Query hooks
    └── package.json
```

## Modelos de base de datos (Prisma)

Los modelos principales son:
- **User**: id, email, password_hash, name, avatar_url, subscription_tier, subscription_expires_at, credits_remaining
- **ClothingItem**: id, user_id, name, category, color, brand, image_url, tags, season, times_worn
- **Outfit**: id, user_id, name, occasion, season, items[], ai_generated, ai_prompt_used, rating
- **Subscription**: id, user_id, plan, status, stripe_subscription_id, period_start/end
- **UsageLog**: id, user_id, action_type, credits_used

## Tareas completadas hasta ahora

- [x] README.md con toda la documentación del proyecto
- [x] prompt.md con prompt de continuidad
- [ ] Estructura de carpetas del proyecto
- [ ] Backend: package.json, dependencias, configuración base
- [ ] Backend: schema Prisma (modelos de DB)
- [ ] Backend: rutas de autenticación (register, login, refresh, logout)
- [ ] Backend: rutas de prendas (CRUD + upload imagen)
- [ ] Backend: servicio de IA (Claude Haiku)
- [ ] Backend: sistema de suscripciones y pagos
- [ ] Mobile: proyecto Expo inicializado
- [ ] Mobile: pantalla de login/registro
- [ ] Mobile: pantalla principal (closet)
- [ ] Mobile: pantalla de generación de outfits
- [ ] Mobile: pantalla de perfil y suscripción

## Instrucciones para continuar

1. Lee el README.md para entender la arquitectura completa
2. Revisa el estado de los archivos existentes en el directorio
3. Continúa con la siguiente tarea pendiente en la lista de arriba
4. Actualiza este prompt.md marcando las tareas completadas
5. Mantén siempre este archivo actualizado al final de cada sesión

## Variables de entorno necesarias (NO las tienes, el usuario debe configurarlas)

- ANTHROPIC_API_KEY (Claude AI)
- DATABASE_URL (PostgreSQL)
- REDIS_URL
- JWT_SECRET, JWT_REFRESH_SECRET
- CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET
- STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET
- REVENUECAT_API_KEY

## Notas importantes

- El usuario quiere una app funcional y completa, no un prototipo
- Priorizar código limpio y seguro (no hardcodear secrets)
- La IA debe analizar imágenes de las prendas para sugerir outfits
- Implementar rate limiting por plan de suscripción
- Usar prompt caching de Anthropic para reducir costos
```

---

## Historial de sesiones

### Sesión 1 - 2026-05-27
**Agente:** Claude Sonnet 4.6
**Completado:**
- Creación de README.md con documentación completa (modelo IA, arquitectura, specs servidor, suscripciones, stack tech)
- Creación de prompt.md (este archivo)
- Inicialización estructura de carpetas del proyecto
- Backend: package.json y configuración base
- Backend: schema Prisma (todos los modelos)
- Backend: configuración Express, middleware de auth JWT
- Backend: rutas auth (register, login, refresh, logout)
- Backend: rutas clothing (CRUD + Cloudinary)
- Backend: rutas outfits (CRUD + generación con Claude AI)
- Backend: rutas subscriptions (Stripe)
- Backend: servicio Claude AI con prompt caching
- Mobile: proyecto Expo inicializado con todas las dependencias
- Mobile: pantallas de autenticación (login/registro)
- Mobile: pantallas principales (tabs: closet, outfits, profile)
- Mobile: componentes de prendas y outfits

**Pendiente para próxima sesión:**
- Configurar variables de entorno reales
- Ejecutar migraciones de Prisma
- Testear endpoints del backend
- Ajustar UI/UX según preferencias del usuario
- Configurar Stripe webhooks
- Preparar para deploy
