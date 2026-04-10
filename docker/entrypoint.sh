#!/bin/sh
set -e

if [ ! -d node_modules ]; then
  npm install
fi

npx prisma generate
npx prisma migrate deploy
npx prisma db seed
echo "Starting Next.js dev server..."
exec npm run dev