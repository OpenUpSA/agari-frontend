export type AgariEnv = 'staging' | 'production'

type RuntimeConfig = {
  agariEnv: AgariEnv
}

let config: RuntimeConfig = {
  agariEnv: 'staging',
}

export function setRuntimeConfig(next: Partial<RuntimeConfig>) {
  config = { ...config, ...next }
}

export function getRuntimeConfig(): RuntimeConfig {
  return config
}

export function getAgariEnv(): AgariEnv {
  return config.agariEnv
}
