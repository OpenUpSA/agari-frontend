import path from 'node:path'
import Fastify, { FastifyInstance } from 'fastify'
import getPort, { portNumbers } from 'get-port'
import * as zlib from 'node:zlib'
import type { ViteDevServer } from 'vite'
import PinoColada from '@/utils/pino-colada-fork'
import { agariVersion } from '@/constants/agariVersion.generated'

const isTest = process.env.NODE_ENV === 'test' || !!process.env.VITE_TEST_BUILD
const agariEnv:'staging'|'production' = (process.env?.AGARI_ENV === "production") ? 'production' : 'staging'


function banner(host, port) {
  const time = new Date().toLocaleDateString('en-GB') + ' ' + new Date().toLocaleTimeString('en-GB')
  console.log(`
>>>>>>>>  AGARI Website  <<<<<<<<
Started at  : ${time}
Running on  : http://${host}:${port}
Version     : ${agariVersion}
Environment : ${agariEnv}
---------------------------------
`)
}

const pinoColada = PinoColada({ })
const loggerStream = { write: (x) => process.stdout.write(pinoColada(x)) }


export async function createServer(
  root = process.cwd(),
  isProd = process.env.NODE_ENV === 'production',
  hmrPort?: number,
) {

  const logger = (!isTest) ? { level: 'info', stream: loggerStream } : undefined
  // const logger = (!isTest && !isProd) ? { level: 'info', stream: loggerStream } : undefined
  
  const fastify = Fastify({ logger })

  let vite: ViteDevServer | undefined

  if (!isProd) {
    vite = await (await import('vite')).createServer({
      root,
      logLevel: isTest ? 'error' : 'info',
      server: {
        middlewareMode: true,
        watch: { usePolling: true, interval: 100, },
        hmr: { port: hmrPort, },
      },
      appType: 'custom',
    })
    await fastify.register(import('@fastify/middie'))
    await fastify.use(vite.middlewares)
  } else {
    fastify.addHook('onSend', async (_request, reply, payload) =>
      reply.statusCode === 304 ? null : payload
    )
    await fastify.register(import('@fastify/compress'), {
      brotliOptions: { flush: zlib.constants.BROTLI_OPERATION_FLUSH },
      zlibOptions: { flush: zlib.constants.Z_SYNC_FLUSH }
    })
    await fastify.register(import('@fastify/static'), {
      root: path.join(root, 'dist/client'),
      prefix: '/',
      wildcard: false,
    })
  }

  fastify.get('*', async (request, reply) => {
    try {
      const url = request.url

      const urlWithoutQuery = url.split('?')[0]
      if (path.extname(urlWithoutQuery) !== '') {
        console.warn(`${url} is not valid router path`)
        reply.code(404)
        return `${url} is not valid router path`
      }

      // Extract head from vite's index transformation
      let viteHead = ''
      if (!isProd && vite) {
        const transformed = await vite.transformIndexHtml(
          url,
          `<html><head></head><body></body></html>`,
        )
        viteHead = transformed.substring(
          transformed.indexOf('<head>') + 6,
          transformed.indexOf('</head>'),
        )
      }

      // Load entry module
      const entry = await (async () => {
        if (!isProd && vite) {
          return vite.ssrLoadModule('/src/entry-server.tsx')
        } else {
          return import('./dist/server/entry-server.js')
        }
      })()

      await entry.render({ request, reply, head: viteHead, agariEnv })
    } catch (e: any) {
      if (!isProd && vite) {
        vite.ssrFixStacktrace(e)
      }
      console.error(e.stack)
      reply.code(500).send(e.stack)
    }
  })

  return { fastify, vite }
}

if (!isTest) {
  createServer().then(async ({ fastify }) => {
    const host = '0.0.0.0'
    const port = await getPort({ port: parseInt(process.env.PORT) || portNumbers(3000, 3100) })
    banner(host, port)
    try {
      await fastify.listen({ port, host: '0.0.0.0' })
      console.info(`Client Server: http://localhost:${port}`)
    } catch (err) {
      fastify.log.error(err)
      process.exit(1)
    }
  })
}
