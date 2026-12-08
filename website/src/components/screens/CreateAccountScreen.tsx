import { useEffect, useState } from "react"
import { useNavigate } from "@tanstack/react-router"
import { Logo, Spinner } from "@/components/custom"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { platformApi } from "@/utils/apiClient"
import { useOnboardingStore } from "@/hooks/useOnboardingStore"
import { toast } from "sonner"

const titles = ["Mr", "Mrs", "Miss", "Ms", "Mx", "Dr", "Prof", "Rev", "Pastor", "Fr", "Sr (Sister)", "Br (Brother)", "Rabbi", "Imam", "Sheikh", "Capt", "Maj", "Col", "Lt", "Cmdr", "Judge", "Justice", "Hon", "Adv", "Eng", "Sir", "Dame", "Lord", "Lady", "Chief", "None / Prefer no title", "Other"]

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

export function CreateAccountScreen() {
  const navigate = useNavigate()
  const onboardingStore = useOnboardingStore()
  const [form, setForm] = useState({
    title: "",
    firstName: "",
    surname: "",
    email: ""
  })
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadUserData = async () => {
      try {
        const userInfoResponse = await platformApi.getUserInfo()
        const userInfo = await userInfoResponse.json()
        
        if (userInfo.user_id) {
          const userResponse = await platformApi.getUser(userInfo.user_id)
          const userData = await userResponse.json()
          
          setForm({
            title: userData.title || "",
            firstName: userData.name || "",
            surname: userData.surname || "",
            email: userData.email || userInfo.email || ""
          })
        }
      } catch (error) {
        console.error('Failed to load user data:', error)
      } finally {
        setLoading(false)
      }
    }

    loadUserData()
  }, [])

  const isValid = Boolean(form.title && form.firstName && form.surname)

  const update = (patch: Partial<typeof form>) => setForm(prev => ({ ...prev, ...patch }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isValid || saving) return
    
    setSaving(true)
    try {
      const userInfoResponse = await platformApi.getUserInfo()
      const userInfo = await userInfoResponse.json()
      
      if (!userInfo.user_id) {
        throw new Error('User ID not available')
      }
  
      const updatePayload = {
        title: form.title,
        name: form.firstName,
        surname: form.surname,
        ...(form.email !== userInfo.email && { email: form.email })
      }
  
      await Promise.all([
        platformApi.updateUserProfile(userInfo.user_id, updatePayload),
        onboardingStore.setProfileAsync({
          title: form.title,
          firstName: form.firstName,
          surname: form.surname,
          email: form.email
        })
      ])

      navigate({ to: "/create-account/terms" })
    } catch (error) {
      console.error('Profile save error:', error)
      toast.error('Failed to save profile. Please try again.')
    } finally {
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

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-900 flex flex-col items-center justify-center p-4">
      <div className="mb-8">
        <Logo />
      </div>

      <div className="w-full max-w-lg bg-white dark:bg-slate-950 rounded-xl shadow-lg p-8">
        <StepIndicator currentStep={1} totalSteps={2} />
        
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-50 mb-2">
            Create your account
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Please enter your details below to set up your profile.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-900 dark:text-gray-50">
              Title
            </label>
            <Select 
              value={form.title}
              onValueChange={value => update({ title: value })}
              disabled={saving}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select a title" />
              </SelectTrigger>
              <SelectContent>
                {titles.map((title) => (
                  <SelectItem key={title} value={title}>
                    {title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-900 dark:text-gray-50">
              First name
            </label>
            <Input 
              type="text" 
              placeholder="Enter your first name"
              className="w-full"
              value={form.firstName}
              onChange={e => update({ firstName: e.target.value })}
              disabled={saving}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-900 dark:text-gray-50">
              Surname
            </label>
            <Input 
              type="text" 
              placeholder="Enter your surname"
              className="w-full"
              value={form.surname}
              onChange={e => update({ surname: e.target.value })}
              disabled={saving}
            />
          </div>

          <Button 
            type="submit"
            className="w-full bg-green-800 hover:bg-green-800/90 dark:bg-green-700 dark:hover:bg-green-700/90 text-gray-50"
            disabled={!isValid || saving}
          >
            {saving ? (
              <div className="flex items-center justify-center gap-2">
                <Spinner size="sm" color="white" />
                <span>Saving profile...</span>
              </div>
            ) : (
              "Next"
            )}
          </Button>
        </form>
      </div>
    </div>
  )
}
