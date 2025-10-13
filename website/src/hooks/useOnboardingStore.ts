import { useEffect } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { projectService } from "@/services/projectService"

export type OnboardingProfile = {
  title: string
  firstName: string
  surname: string
  email: string
}

export type OnboardingTerms = {
  acceptGovernance: boolean
  acceptTerms: boolean
}

export type OnboardingSnapshot = {
  profile: OnboardingProfile
  terms: OnboardingTerms
  completed: boolean
  progress: {
    profile: boolean
    terms: boolean
    termsStarted: boolean
    completed: boolean
  }
}

type OnboardingEntry = {
  profile?: Partial<OnboardingProfile>
  terms?: Partial<OnboardingTerms>
  completed?: boolean
  termsStarted?: boolean
}

type OnboardingDatabase = Record<string, OnboardingEntry>

const storageKey = "agari_onboarding_db"
const emptyProfile = { title: "", firstName: "", surname: "", email: "" }
const emptyTerms = { acceptGovernance: false, acceptTerms: false }
const emptySnapshot: OnboardingSnapshot = {
  profile: emptyProfile,
  terms: emptyTerms,
  completed: false,
  progress: { profile: false, terms: false, termsStarted: false, completed: false }
}

const isBrowser = () => typeof window !== "undefined"

const readDb = (): OnboardingDatabase => {
  if (!isBrowser()) return {}
  const raw = window.localStorage.getItem(storageKey)
  if (!raw) return {}
  try {
    const parsed = JSON.parse(raw)
    return typeof parsed === "object" && parsed ? parsed : {}
  } catch {
    return {}
  }
}

const writeDb = (db: OnboardingDatabase) => {
  if (!isBrowser()) return
  window.localStorage.setItem(storageKey, JSON.stringify(db))
}

const computeSnapshot = (email: string, entry?: OnboardingEntry): OnboardingSnapshot => {
  const profile = {
    title: entry?.profile?.title ?? "",
    firstName: entry?.profile?.firstName ?? "",
    surname: entry?.profile?.surname ?? "",
    email: entry?.profile?.email ?? email
  }
  const terms = {
    acceptGovernance: entry?.terms?.acceptGovernance ?? false,
    acceptTerms: entry?.terms?.acceptTerms ?? false
  }
  const completed = entry?.completed ?? false
  const progress = {
    profile: Boolean(profile.title && profile.firstName && profile.surname),
    terms: terms.acceptGovernance && terms.acceptTerms,
    termsStarted: entry?.termsStarted ?? false,
    completed
  }
  return { profile, terms, completed, progress }
}

const accessEntry = (email: string, mutator?: (entry: OnboardingEntry) => OnboardingEntry | null): OnboardingSnapshot => {
  if (!email) return emptySnapshot
  const db = readDb()
  const current = db[email] ?? {}
  if (!mutator) return computeSnapshot(email, current)
  const next = mutator(current)
  if (next === null) {
    delete db[email]
  } else {
    db[email] = next
  }
  writeDb(db)
  return computeSnapshot(email, next ?? undefined)
}

const onboardingKey = (email: string) => ["onboarding", email] as const

const normalizeEmail = (value?: string | null) => {
  if (!value) return null
  const trimmed = value.trim()
  return trimmed ? trimmed : null
}

const ensureEmail = (email?: string | null) => {
  const provided = normalizeEmail(email)
  if (provided) return provided
  if (!isBrowser()) return null
  return normalizeEmail(window.localStorage.getItem("agari_login_email"))
}

type ProfilePatch = Partial<OnboardingProfile>
type TermsPatch = Partial<OnboardingTerms>

export const useOnboardingStore = (email?: string | null) => {
  const client = useQueryClient()
  const initialEmail = ensureEmail(email)

  const emailQuery = useQuery({
    queryKey: ["onboarding", "resolved-email", email ?? ""],
    queryFn: async () => {
      if (!isBrowser()) return null

      const localEmail = ensureEmail(email)
      if (localEmail) return localEmail

      const user = await projectService.getUser()
      const fetchedEmail = normalizeEmail(typeof user?.email === "string" ? user.email : null)

      if (fetchedEmail) {
        window.localStorage.setItem("agari_login_email", fetchedEmail)
      }

      return fetchedEmail
    },
    initialData: initialEmail ?? undefined,
    enabled: isBrowser(),
    staleTime: Infinity,
    cacheTime: Infinity
  })

  const resolvedEmail = emailQuery.data ?? null
  const isResolvingEmail = emailQuery.isFetching && !resolvedEmail
  const key = onboardingKey(resolvedEmail ?? "_")
  const query = useQuery({
    queryKey: key,
    queryFn: () => (resolvedEmail ? accessEntry(resolvedEmail) : emptySnapshot),
    initialData: emptySnapshot,
    enabled: Boolean(resolvedEmail && isBrowser())
  })

  useEffect(() => {
    if (!resolvedEmail || !isBrowser()) return
    const handler = (event: StorageEvent) => {
      if (event.key === storageKey) client.invalidateQueries({ queryKey: key })
    }
    window.addEventListener("storage", handler)
    return () => window.removeEventListener("storage", handler)
  }, [resolvedEmail, client, key])

  const makeMutation = <T,>(mutate: (entry: OnboardingEntry, payload: T) => OnboardingEntry | null) =>
    useMutation({
      mutationFn: (payload: T) => resolvedEmail ? accessEntry(resolvedEmail, entry => mutate(entry, payload)) : emptySnapshot,
      onSuccess: data => client.setQueryData(key, data)
    })

  const profileMutation = makeMutation<ProfilePatch>((entry, patch) => ({
    ...entry,
    profile: { ...(entry.profile ?? {}), ...patch, email: resolvedEmail ?? entry.profile?.email ?? "" }
  }))

  const termsMutation = makeMutation<TermsPatch>((entry, patch) => ({
    ...entry,
    terms: { ...(entry.terms ?? {}), ...patch }
  }))

  const completionMutation = makeMutation<boolean>((entry, completed) => ({ ...entry, completed }))

  const termsStartedMutation = makeMutation<boolean>((entry, started) => ({ ...entry, termsStarted: started }))

  const resetMutation = makeMutation<void>((_entry,_payload) => ({}))

  const clearMutation = makeMutation<void>((_entry,_payload) => null)

  const snapshot = query.data ?? emptySnapshot

  return {
    email: resolvedEmail,
    snapshot,
    profile: snapshot.profile,
    terms: snapshot.terms,
    completed: snapshot.completed,
    progress: snapshot.progress,
    isReady: Boolean(resolvedEmail) && !isResolvingEmail,
    isResolvingEmail,
    resolvedEmail,
    setProfile: (patch: ProfilePatch) => profileMutation.mutate(patch),
    setProfileAsync: (patch: ProfilePatch) => profileMutation.mutateAsync(patch),
    setTerms: (patch: TermsPatch) => termsMutation.mutate(patch),
    setTermsAsync: (patch: TermsPatch) => termsMutation.mutateAsync(patch),
    setCompleted: (completed: boolean) => completionMutation.mutate(completed),
    setCompletedAsync: (completed: boolean) => completionMutation.mutateAsync(completed),
    setTermsStarted: (started: boolean) => termsStartedMutation.mutate(started),
    setTermsStartedAsync: (started: boolean) => termsStartedMutation.mutateAsync(started),
    reset: () => resetMutation.mutate(),
    resetAsync: () => resetMutation.mutateAsync(),
    clear: () => clearMutation.mutate(),
    clearAsync: () => clearMutation.mutateAsync()
  }
}

export const getOnboardingSnapshot = (email?: string | null) => {
  const resolved = ensureEmail(email)
  if (!resolved) return emptySnapshot
  return accessEntry(resolved)
}
