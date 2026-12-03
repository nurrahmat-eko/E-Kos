# syntax=docker/dockerfile:1
# Image API E-Kos. Tidak terikat penyedia hosting: cukup runtime container + PostgreSQL
# + disk persisten untuk STORAGE_ROOT.
ARG NODE_IMAGE=node:24-bookworm-slim

FROM ${NODE_IMAGE} AS base
# Prisma schema engine (migrate deploy) butuh OpenSSL; tzdata untuk TZ=Asia/Jakarta.
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates tzdata \
  && rm -rf /var/lib/apt/lists/*
# Tim memakai Node 24 LTS minimal 24.22.1 (sama dengan laptop dan VPS).
RUN node -e "const [a,b,c]=process.versions.node.split('.').map(Number); \
  if (a!==24 || b<22 || (b===22 && c<1)) { console.error('Butuh Node 24 LTS >= 24.22.1, didapat '+process.version); process.exit(1); }"
ENV NODE_ENV=production \
  TZ=Asia/Jakarta \
  PORT=4000 \
  STORAGE_ROOT=/app/storage
WORKDIR /app

# Tahap dependensi: alat build hanya dipakai di sini (cadangan jika bcrypt tidak
# punya prebuild untuk platform target).
FROM base AS deps
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json prisma.config.js ./
COPY prisma ./prisma
# prisma.config.js mewajibkan DATABASE_URL saat dimuat. Nilai palsu ini hanya untuk
# build (generate tidak membuka koneksi) dan tidak ikut ke image akhir.
ARG BUILD_DATABASE_URL=postgresql://build:build@localhost:5432/build
RUN DATABASE_URL="$BUILD_DATABASE_URL" npm ci --omit=dev \
  && DATABASE_URL="$BUILD_DATABASE_URL" ./node_modules/.bin/prisma generate \
  && npm cache clean --force

FROM base AS runtime
# Kode dimiliki root (hanya-baca bagi proses); user node hanya bisa menulis ke storage.
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN mkdir -p storage/private/identities storage/private/payments \
    storage/private/complaints storage/public/rooms \
  && chown -R node:node /app/storage
USER node
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||4000)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
# Setara `npm run start:prod`. `exec` menjadikan node PID 1 agar SIGTERM dari
# runtime container sampai ke handler graceful shutdown di server.js.
CMD ["sh", "-c", "./node_modules/.bin/prisma migrate deploy && exec node src/server.js"]
