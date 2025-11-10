import { useEffect, useState } from "react"
import { useNavigate } from "@tanstack/react-router"
import { useQueryClient } from '@tanstack/react-query'
import { Logo, Spinner } from "@/components/custom"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { folioApi } from "@/utils/apiClient"

function StepIndicator({ currentStep, totalSteps }: { currentStep: number; totalSteps: number }) {
  return (
    <div className="flex items-center gap-2 mb-6">
      {Array.from({ length: totalSteps }, (_, i) => (
        <div
          key={i}
          className={`h-1.5 flex-1 rounded-full transition-colors ${
            i < currentStep
              ? 'bg-green-700 dark:bg-green-600'
              : 'bg-gray-200 dark:bg-gray-700'
          }`}
        />
      ))}
    </div>
  )
}

interface TermsSection {
  heading?: string
  content: string
}

interface AgariTerms {
  title: string
  lastUpdated: string
  sections: TermsSection[]
}

export function TermsConditionsScreen() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [acceptGovernance, setAcceptGovernance] = useState(false)
  const [acceptTerms, setAcceptTerms] = useState(false)
  const [saving, setSaving] = useState(false)
  
  const [governanceText, setGovernanceText] = useState<string>("")
  const [agariTerms, setAgariTerms] = useState<AgariTerms | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchTerms = async () => {
      try {
        const [governanceRes, agariTermsRes] = await Promise.all([
          fetch('/terms/governance.md'),
          fetch('/terms/agari-terms.json')
        ])
        
        if (!governanceRes.ok || !agariTermsRes.ok) {
          throw new Error('Failed to load terms and conditions')
        }
        
        const governanceMd = await governanceRes.text()
        const agariTermsData = await agariTermsRes.json()

        const governanceContent = governanceMd.replace(/^#\s+.*\n\n/, '').trim()
        
        setGovernanceText(governanceContent)
        setAgariTerms(agariTermsData)
        setError(null)
      } catch (error) {
        console.error('Failed to load terms:', error)
        setError('Failed to load terms and conditions. Please refresh the page.')
      } finally {
        setLoading(false)
      }
    }

    fetchTerms()
  }, [])

  const ready = acceptGovernance && acceptTerms

  const handleAccept = async () => {
    if (!ready || saving) return
    
    setSaving(true)
    
    try {
      const userInfoResponse = await folioApi.getUserInfo()
      const userInfo = await userInfoResponse.json()
      
      if (!userInfo.user_id) {
        throw new Error('User ID not available')
      }
  
      try {
        await folioApi.updateUserProfile(userInfo.user_id, {
          accepted_terms: acceptTerms,
          accepted_governance: acceptGovernance
        })
      } catch (error) {
      }
      
      localStorage.setItem('agari_onboarding_complete', 'true')
      
      queryClient.invalidateQueries({ queryKey: ['user-info'] })
      
      window.dispatchEvent(new Event('refetch-user'))
      window.dispatchEvent(new CustomEvent('onboarding-complete'))
      
      const redirectUrl = localStorage.getItem('agari_redirect_after_onboarding')
      
      if (redirectUrl) {
        localStorage.removeItem('agari_redirect_after_onboarding')
      }
      
      await new Promise(resolve => setTimeout(resolve, 500))
      
      const target = redirectUrl || '/projects'
      
      window.location.href = target
      
    } catch (error) {
      console.error('Failed to complete onboarding:', error)
      setError('Failed to complete setup. Please try again.')
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 dark:bg-slate-900 flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-100 dark:bg-slate-900 flex flex-col items-center justify-center p-4">
        <div className="mb-8">
          <Logo />
        </div>
        <div className="w-full max-w-lg bg-white dark:bg-slate-950 rounded-xl shadow-lg p-8">
          <div className="text-center space-y-4">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-50">
              Unable to Load Terms
            </h1>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {error}
            </p>
            <Button 
              onClick={() => window.location.reload()}
              className="bg-green-800 hover:bg-green-800/90 dark:bg-green-700 dark:hover:bg-green-700/90 text-gray-50"
            >
              Refresh Page
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-900 flex flex-col items-center justify-center p-4">
      <div className="mb-8">
        <Logo />
      </div>

      <div className="w-full max-w-lg bg-white dark:bg-slate-950 rounded-xl shadow-lg p-8">
        <StepIndicator currentStep={2} totalSteps={2} />
        
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-50 mb-2">
            Terms & Conditions
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Please review and accept the terms to continue.
          </p>
        </div>

        <div className="space-y-6">
          <div className="rounded-md border border-gray-200 dark:border-gray-700 p-4 bg-slate-50 dark:bg-slate-900/50">
            <h4 className="font-semibold text-gray-800 dark:text-gray-200 mb-3">Governance Terms</h4>
            <div className="space-y-3 text-sm text-gray-600 dark:text-gray-400 whitespace-pre-line">
              {governanceText}
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-start space-x-3">
              <Checkbox
                id="governance"
                checked={acceptGovernance}
                onCheckedChange={checked => setAcceptGovernance(Boolean(checked))}
                disabled={saving}
                className="mt-0.5"
              />
              <label 
                htmlFor="governance" 
                className="text-sm font-medium text-gray-900 dark:text-gray-50 cursor-pointer leading-none"
              >
                I accept the governance terms.
              </label>
            </div>

            <div className="flex items-start space-x-3">
              <Checkbox
                id="terms"
                checked={acceptTerms}
                onCheckedChange={checked => setAcceptTerms(Boolean(checked))}
                disabled={saving}
                className="mt-0.5"
              />
              <div className="text-sm font-medium text-gray-900 dark:text-gray-50 leading-none">
                I accept the AGARI{' '}
                <Dialog>
                  <DialogTrigger asChild>
                    <button 
                      type="button" 
                      className="underline hover:text-green-800 dark:hover:text-green-600 transition-colors"
                    >
                      terms and conditions
                    </button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-2xl h-[70vh] flex flex-col">
                    <DialogHeader>
                      <DialogTitle>{agariTerms?.title}</DialogTitle>
                      <DialogDescription>
                        Last updated: {agariTerms?.lastUpdated}
                      </DialogDescription>
                    </DialogHeader>
                    <div className="flex-1 overflow-y-auto pr-4 text-sm text-gray-600 dark:text-gray-400 space-y-4">
                      {agariTerms?.sections.map((section, index) => (
                        <div key={index}>
                          {section.heading && (
                            <h4 className="font-semibold text-base text-gray-800 dark:text-gray-200 pt-2">
                              {section.heading}
                            </h4>
                          )}
                          <p>{section.content}</p>
                        </div>
                      ))}
                    </div>
                  </DialogContent>
                </Dialog>
                .
              </div>
            </div>
          </div>

          <Button 
            type="button"
            className="w-full bg-green-800 hover:bg-green-800/90 dark:bg-green-700 dark:hover:bg-green-700/90 text-gray-50"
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
    </div>
  )
}

