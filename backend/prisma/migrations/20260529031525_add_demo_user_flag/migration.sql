-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_users" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "avatar_url" TEXT,
    "subscription_tier" TEXT NOT NULL DEFAULT 'FREE',
    "subscription_expires_at" DATETIME,
    "credits_remaining" INTEGER NOT NULL DEFAULT 5,
    "gender" TEXT,
    "age" INTEGER,
    "style_preferences" TEXT NOT NULL DEFAULT '[]',
    "onboarding_completed" BOOLEAN NOT NULL DEFAULT false,
    "is_demo" BOOLEAN NOT NULL DEFAULT false,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);
INSERT INTO "new_users" ("age", "avatar_url", "created_at", "credits_remaining", "email", "gender", "id", "name", "onboarding_completed", "password_hash", "style_preferences", "subscription_expires_at", "subscription_tier", "updated_at") SELECT "age", "avatar_url", "created_at", "credits_remaining", "email", "gender", "id", "name", "onboarding_completed", "password_hash", "style_preferences", "subscription_expires_at", "subscription_tier", "updated_at" FROM "users";
DROP TABLE "users";
ALTER TABLE "new_users" RENAME TO "users";
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
