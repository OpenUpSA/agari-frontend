import { useState } from "react"
import { useNavigate } from "@tanstack/react-router"
import { useQueryClient } from '@tanstack/react-query'
import { Logo, Spinner } from "@/components/custom"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { platformApi } from "@/utils/apiClient"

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

export function TermsConditionsScreen() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [acceptDataConsent, setAcceptDataConsent] = useState(false)
  const [acceptPrivacyPolicy, setAcceptPrivacyPolicy] = useState(false)
  const [acceptTermsOfUse, setAcceptTermsOfUse] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const ready = acceptDataConsent && acceptPrivacyPolicy && acceptTermsOfUse

  const handleAccept = async () => {
    if (!ready || saving) return
    
    setSaving(true)
    
    try {
      const userInfoResponse = await platformApi.getUserInfo()
      const userInfo = await userInfoResponse.json()
      
      if (!userInfo.user_id) {
        throw new Error('User ID not available')
      }
  
      try {
        await platformApi.updateUserProfile(userInfo.user_id, {
          accepted_terms: true,
          accepted_governance: true
        })
      } catch (error) {
        console.error('Profile update error:', error)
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

  if (error) {
    return (
      <div className="min-h-screen bg-slate-100 dark:bg-slate-900 flex flex-col items-center justify-center p-4">
        <div className="mb-8">
          <Logo />
        </div>
        <div className="w-full max-w-lg bg-white dark:bg-slate-950 rounded-xl shadow-lg p-8">
          <div className="text-center space-y-4">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-50">
              Unable to Complete Setup
            </h1>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {error}
            </p>
            <Button 
              onClick={() => setError(null)}
              className="bg-green-800 hover:bg-green-800/90 dark:bg-green-700 dark:hover:bg-green-700/90 text-gray-50"
            >
              Try Again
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

      <div className="w-full max-w-2xl bg-white dark:bg-slate-950 rounded-xl shadow-lg p-8">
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
          <div className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
            <p className="mb-4">
              As part of the sign up and sign in process, we require the provision of certain personal
              information, none of which is special personal information, to help manage the access control for
              AGARI and maintain security and service provision. If you do not provide this information, you
              will not be able to access the AGARI data sharing platform. Your information may be processed
              internationally. You have rights to access, correct, and object to processing. For full details about
              how we handle your data, your rights, and how to contact the Information Regulator and
              responsible party, see our Privacy Policy below.
            </p>
            <p>
              You are also obliged to comply with the conditions contained under the Terms of Use, which
              include prohibitions of uploading unlawful data and information.
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex items-start space-x-3">
              <Checkbox
                id="dataConsent"
                checked={acceptDataConsent}
                onCheckedChange={checked => setAcceptDataConsent(Boolean(checked))}
                disabled={saving}
                className="mt-1 data-[state=checked]:bg-green-800 data-[state=checked]:border-green-800"
              />
              <label 
                htmlFor="dataConsent" 
                className="text-sm font-medium text-gray-900 dark:text-gray-50 cursor-pointer leading-relaxed"
              >
                I consent to supply my personal information for the purposes of managing access control.
              </label>
            </div>

            <div className="flex items-start space-x-3">
              <Checkbox
                id="privacyPolicy"
                checked={acceptPrivacyPolicy}
                onCheckedChange={checked => setAcceptPrivacyPolicy(Boolean(checked))}
                disabled={saving}
                className="mt-1 data-[state=checked]:bg-green-800 data-[state=checked]:border-green-800"
              />
              <label 
                htmlFor="privacyPolicy" 
                className="text-sm font-medium text-gray-900 dark:text-gray-50 cursor-pointer leading-relaxed"
              >
                I have read and accept the AGARI{' '}
                <a 
                  href="/privacy-policy" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="underline hover:text-green-800 dark:hover:text-green-600 transition-colors"
                >
                  Privacy Policy
                </a>{' '}
                (which includes details about processing).
              </label>
            </div>

            <div className="flex items-start space-x-3">
              <Checkbox
                id="termsOfUse"
                checked={acceptTermsOfUse}
                onCheckedChange={checked => setAcceptTermsOfUse(Boolean(checked))}
                disabled={saving}
                className="mt-1 data-[state=checked]:bg-green-800 data-[state=checked]:border-green-800"
              />
              <label 
                htmlFor="termsOfUse" 
                className="text-sm font-medium text-gray-900 dark:text-gray-50 cursor-pointer leading-relaxed"
              >
                I have read and accept the AGARI{' '}
                <a 
                  href="https://agari.openup.org.za/terms-of-service" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="underline hover:text-green-800 dark:hover:text-green-600 transition-colors"
                >
                  Terms of Use
                </a>
                .
              </label>
            </div>
          </div>

          <div>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              New to pathogen data sharing? See our{' '}
              <a 
                href="/guides" 
                target="_blank" 
                rel="noopener noreferrer"
                className="underline hover:text-green-800 dark:hover:text-green-600 transition-colors font-medium"
              >
                Guide
              </a>{' '}
              for further help understanding data sharing.
            </p>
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
                <span>Completing sign up...</span>
              </div>
            ) : (
              "Complete Sign Up"
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
