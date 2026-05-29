const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  const email = 'demo@vesti.app';
  const password = 'Demo1234!';
  const name = 'Usuario Demo';

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    // Actualizar si ya existe
    await prisma.user.update({
      where: { email },
      data: {
        subscriptionTier: 'PREMIUM',
        creditsRemaining: 9999,
        isDemo: true,
        onboardingCompleted: true,
        gender: 'PREFER_NOT',
        age: 25,
        stylePreferences: JSON.stringify(['CASUAL', 'TRENDY', 'MINIMALIST']),
      },
    });
    console.log('Usuario demo actualizado.');
    console.log('Email:', email);
    console.log('Password:', password);
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      name,
      subscriptionTier: 'PREMIUM',
      creditsRemaining: 9999,
      isDemo: true,
      onboardingCompleted: true,
      gender: 'PREFER_NOT',
      age: 25,
      stylePreferences: JSON.stringify(['CASUAL', 'TRENDY', 'MINIMALIST']),
    },
  });

  console.log('✓ Usuario demo creado exitosamente');
  console.log('-----------------------------------');
  console.log('Email:    ', email);
  console.log('Password: ', password);
  console.log('Plan:      PREMIUM (ilimitado)');
  console.log('ID:       ', user.id);
  console.log('-----------------------------------');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
