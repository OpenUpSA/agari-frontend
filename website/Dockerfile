FROM oven/bun:1
WORKDIR /app
ENV NODE_ENV=production

COPY --chown=9999:9999 package.json bun.lockb ./
RUN bun install

COPY --chown=9999:9999 . .
RUN bun run build

EXPOSE 3000
CMD ["bun", "run", "dev"]
# CMD ["bun", "serve"]
