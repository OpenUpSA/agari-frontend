import { RouterServer, createRequestHandler, renderRouterToStream } from '@tanstack/react-router/ssr/server'
import type { FastifyReply, FastifyRequest } from 'fastify'
import { pipeline } from 'node:stream/promises'
import './utils/fetch-polyfill'
import { createRouter } from './router'
import { setRuntimeConfig } from './runtimeConfig'

export async function render({ request, reply, head, agariEnv }: {
  head: string
  request: FastifyRequest
  reply: FastifyReply
  agariEnv: 'staging' | 'production'
}) {

  // Convert the fastify request to a fetch request
  const url = new URL(request.url, `http://${request.hostname}`).href
  const headers = new Headers()
  for (const [key, value] of Object.entries(request.headers))
    headers.set(key, value as any)
  const fetchRequest = new Request(url, { method: request.method, headers })

  // keep runtime config aligned for this render pass
  setRuntimeConfig({ agariEnv })

  // Create a request handler
  const handler = createRequestHandler({
    request: fetchRequest,
    createRouter: () => {
      const router = createRouter({ agariEnv })
      // Update each router instance with the head info from vite
      router.update({ context: { ...router.options.context, head: head } })
      return router
    },
  })

  // Let's use the default stream handler to create the response
  const response = await handler(({ request, responseHeaders, router }) =>
    renderRouterToStream({
      request,
      responseHeaders,
      router,
      children: <RouterServer router={router} />,
    }),
  )

  // Convert the fetch response back to a fastify reply
  reply.code(response.status)

  response.headers.forEach((value, name) => {
    reply.header(name, value)
  })

  // Stream the response body
  return pipeline(response.body as any, reply.raw)
}
