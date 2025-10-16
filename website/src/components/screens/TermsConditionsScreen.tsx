import { useEffect, useState, type ReactNode } from "react"
import { useNavigate } from "@tanstack/react-router"
import { AuthLayout, Text, Spinner, AuthHeader } from "@/components/custom"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { useOnboardingStore } from "@/hooks/useOnboardingStore"

function Separator() {
  return <div className="h-px bg-zinc-200 w-full" />
}

interface TermsSectionProps {
  title: string
  content: string | ReactNode
}

function TermsSection({ title, content }: TermsSectionProps) {
  return (
    <div className="space-y-0">
      <Text as="h3" size="lg" weight="semibold" leading="7">{title}</Text>
      <Text as="p" variant="body" size="sm" leading={"5"} className="text-zinc-950 dark:text-zinc-50">{content}</Text>
    </div>
  )
}

export function TermsConditionsScreen() {
  const navigate = useNavigate()
  const { terms, setTerms, setTermsAsync, setCompletedAsync, setTermsStarted } = useOnboardingStore()
  const [acceptGovernance, setAcceptGovernance] = useState(terms.acceptGovernance)
  const [acceptTerms, setAcceptTerms] = useState(terms.acceptTerms)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setAcceptGovernance(terms.acceptGovernance)
    setAcceptTerms(terms.acceptTerms)
  }, [terms])

  useEffect(() => {
    setTermsStarted(true)
  }, [setTermsStarted])

  const ready = acceptGovernance && acceptTerms

  const handleAccept = async () => {
    if (!ready || saving) return
    setSaving(true)
    try {
      console.log('accepting terms')
      await setTermsAsync({ acceptGovernance: true, acceptTerms: true })
      console.log('completing terms')
      await setCompletedAsync(true)
      console.log('navigating')
      let target = '/projects'
      const invitedProjectId = localStorage.getItem('agari_invited_project_id')
      const invitedProjectRole = localStorage.getItem('agari_invited_project_role')
      
      if (invitedProjectId) {
        localStorage.removeItem('agari_invited_project_id')
        localStorage.removeItem('agari_invited_project_role')
        
        if (invitedProjectRole === 'project-admin') {
          target = `/projects/${invitedProjectId}/settings`
        } else if (invitedProjectRole === 'project-contributor') {
          target = `/projects/${invitedProjectId}/submissions`
        } else if (invitedProjectRole === 'project-viewer') {
          target = `/projects/${invitedProjectId}/isolates`
        } else {
          target = `/projects/${invitedProjectId}/settings`
        }
      }
      navigate({ to: target, reloadDocument: true })
    } finally {
      setSaving(false)
    }
  }

  return (
    <AuthLayout maxWidth="max-w-[448px]">
      <div className="space-y-6">
        <AuthHeader title="Terms & Conditions" subtitle="To use AGARI you need to agree to the following governance terms." align="left" compact="true"/>

        <div className="space-y-4">
          <TermsSection
            title="Informed Consent"
            content="We collect and use your health information only for the purposes we have clearly explained to you. By taking part in this platform you confirm that you understand and accept those purposes."
          />

          <TermsSection
            title="Ethical Oversight"
            content="An independent ethics committee has reviewed and approved the way we gather, store and analyse all health data for this study."
          />

          <TermsSection
            title="Legal Compliance"
            content="All data handling complies with law, including the Protection of Personal Information Act (POPIA) and the National Health Act."
          />

          <TermsSection
            title="Data Security"
            content={
              <>
                Every dataset and storage drive is password-protected and encrypted.
                <br /><br />
                We never send identifiable health data by e-mail. Any passwords or de-encryption keys are provided through a separate, secure channel.
              </>
            }
          />

          <TermsSection
            title="Separation of Identifiers"
            content="Once data are anonymised, we take technical and organisational steps to ensure they cannot be traced."
          />
        </div>

        <Separator />

        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Checkbox
              id="governance"
              checked={acceptGovernance}
              onCheckedChange={checked => {
                const next = Boolean(checked)
                setAcceptGovernance(next)
                setTerms({ acceptGovernance: next })
              }}
              disabled={saving}
            />
            <Text 
              as="label" 
              htmlFor="governance" 
              variant="body-medium"
              className="cursor-pointer"
            >
              Accept governance terms
            </Text>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="terms"
              checked={acceptTerms}
              onCheckedChange={checked => {
                const next = Boolean(checked)
                setAcceptTerms(next)
                setTerms({ acceptTerms: next })
              }}
              disabled={saving}
            />
            <Text 
              as="label" 
              htmlFor="terms" 
              variant="body-medium"
              className="cursor-pointer"
            >
              Accept terms and conditions
            </Text>
          </div>
        </div>

        <div className="px-6 -mx-6">
          <Button 
            className="w-full bg-[#348f41] hover:bg-[#2a7334] text-white disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={!ready || saving}
            onClick={handleAccept}
          >
            {saving ? (
              <div className="flex items-center justify-center gap-2">
                <Spinner size="sm" color="white" />
                <span>Accepting terms...</span>
              </div>
            ) : (
              "Done"
            )}
          </Button>
        </div>
      </div>
    </AuthLayout>
  )
}
