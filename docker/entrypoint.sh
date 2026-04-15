#!/bin/sh
set -e

if [ ! -d node_modules ]; then
  npm install
fi

npx prisma generate
npx prisma migrate deploy

if [ "${RUN_DB_SEED:-false}" = "true" ]; then
  npx prisma db seed
fi

echo "Starting Next.js dev server..."
exec npm run dev
