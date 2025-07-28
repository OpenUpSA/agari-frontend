FROM oven/bun:1
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install
RUN chown -R 9999:9999 /app
COPY . .
EXPOSE 3000
CMD ["bun", "run", "dev"]
