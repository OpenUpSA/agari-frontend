import { useEffect, useState } from "react"
import { useNavigate } from "@tanstack/react-router"
import { AuthLayout, Text, AuthHeader, Spinner } from "@/components/custom"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useOnboardingStore } from "@/hooks/useOnboardingStore"

interface CreateAccountFormProps {
  orgName?: string
}

const titles = ["Mr", "Mrs", "Miss", "Ms", "Mx", "Dr", "Prof", "Rev", "Pastor", "Fr", "Sr (Sister)", "Br (Brother)", "Rabbi", "Imam", "Sheikh", "Capt", "Maj", "Col", "Lt", "Cmdr", "Judge", "Justice", "Hon", "Adv", "Eng", "Sir", "Dame", "Lord", "Lady", "Chief", "None / Prefer no title", "Other"]

const labelClasses = "text-sm font-medium text-zinc-950 mb-1 block"

function CreateAccountForm({ orgName = "{{org_name}}" }: CreateAccountFormProps) {
  const navigate = useNavigate()
  const { profile, setProfileAsync, setCompleted, setTermsStartedAsync } = useOnboardingStore()
  const [form, setForm] = useState(profile)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setForm(profile)
  }, [profile])

  const isValid = Boolean(form.title && form.firstName && form.surname)

  const update = (patch: Partial<typeof form>) => setForm(prev => ({ ...prev, ...patch }))

  const handleSubmit = async () => {
    if (!isValid || saving) return
    setSaving(true)
    try {
      await setProfileAsync(form)
      await setTermsStartedAsync(true)
      setCompleted(false)
      navigate({ to: "/create-account/terms" })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6 mt-6">
      <div className="space-y-4">
        <div className="space-y-2">
          <Text as="label" className={labelClasses}>Title</Text>
          <Select 
            value={form.title}
            onValueChange={value => update({ title: value })}
            disabled={saving}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select..." />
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
          <Text as="label" className={labelClasses}>First Name</Text>
          <Input 
            type="text" 
            placeholder="Your first name"
            className="w-full"
            value={form.firstName}
            onChange={e => update({ firstName: e.target.value })}
            disabled={saving}
          />
        </div>

        <div className="space-y-2">
          <Text as="label" className={labelClasses}>Surname</Text>
          <Input 
            type="text" 
            placeholder="Your surname"
            className="w-full"
            value={form.surname}
            onChange={e => update({ surname: e.target.value })}
            disabled={saving}
          />
        </div>
      </div>

      <div className="px-6 -mx-6">
        <Button 
          className="w-full bg-[#348f41] hover:bg-[#2a7334] text-white disabled:opacity-50 disabled:cursor-not-allowed"
          onClick={handleSubmit}
          disabled={!isValid || saving}
        >
          {saving ? (
            <div className="flex items-center justify-center gap-2">
              <Spinner size="sm" color="white" />
              <span>Creating account...</span>
            </div>
          ) : (
            "Next"
          )}
        </Button>
      </div>
    </div>
  )
}

export function CreateAccountScreen() {
  return (
    <AuthLayout maxWidth="max-w-[448px]">
      <AuthHeader title="Create an account" subtitle="to join ACME Corp. Incorporated" align="left" compact={true} />
      <CreateAccountForm />
    </AuthLayout>
  )
}
