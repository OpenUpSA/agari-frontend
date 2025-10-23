import { useState, useEffect } from 'react'
import { useUser } from '@/components/providers/UserProvider'
import { useOnboardingStore } from '@/hooks/useOnboardingStore'
import { folioApi } from '@/utils/apiClient'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Crown } from 'lucide-react'
import { toast } from 'sonner'

export function ProfileScreen() {
  const { currentUser } = useUser()
  const onboardingStore = useOnboardingStore()
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [userBio, setUserBio] = useState<string>('')
  const [isLoadingBio, setIsLoadingBio] = useState(true)
  const [editForm, setEditForm] = useState({
    name: currentUser?.name || '',
    email: currentUser?.email || '',
    about: ''
  })

  useEffect(() => {
    const fetchUserBio = async () => {
      if (!currentUser?.id) return
      
      try {
        const response = await folioApi.getUser(currentUser.id)
        const userData = await response.json()
        setUserBio(userData.bio || '')
      } catch (error) {
        console.error('Failed to fetch user bio:', error)
        setUserBio('')
      } finally {
        setIsLoadingBio(false)
      }
    }
    
    fetchUserBio()
  }, [currentUser?.id])

  // Early return if no user is loaded
  if (!currentUser) {
    return (
      <div className="container mx-auto px-4 sm:px-2 lg:px-8 py-8">
        <div className="text-center">
          <p className="text-gray-500 dark:text-gray-400">Loading user profile...</p>
        </div>
      </div>
    )
  }

  const handleEditProfile = () => {
    if (!currentUser) return
    
    setEditForm({
      name: currentUser.name,
      email: currentUser.email,
      about: userBio
    })
    setIsEditDialogOpen(true)
  }

  const handleSaveProfile = async () => {
    if (!currentUser?.id) {
      toast.error('User ID not available')
      return
    }
    
    setIsEditDialogOpen(false)
    
    toast.loading('Saving profile...', { id: 'profile-save' })
    
    try {
      const nameParts = editForm.name.trim().split(' ')
      const firstName = nameParts[0] || ''
      const surname = nameParts.slice(1).join(' ') || ''
      
      await onboardingStore.setProfileAsync({
        firstName,
        surname,
        email: editForm.email
      })
      
      await folioApi.updateUserProfile(currentUser.id, {
        name: firstName,
        surname: surname,
        bio: editForm.about,
        email: editForm.email
      })
      
      setUserBio(editForm.about)
      
      toast.success('Profile updated successfully', { id: 'profile-save' })
    } catch (error) {
      console.error('Failed to save profile:', error)
      toast.error('Failed to update profile', { id: 'profile-save' })
    }
  }

  const handleCancelEdit = () => {
    setIsEditDialogOpen(false)
  }

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase()
  }

  const getOrganizationName = () => {
    return 'National Institute for Communicable Diseases'
  }

  const getAboutText = () => {
    if (isLoadingBio) return 'Loading...'
    return userBio || 'No additional information available.'
  }

  return (
    <>
      <div className="bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-gray-800">
        <div className="container mx-auto px-4 sm:px-2 lg:px-8">
          <div className="py-6 flex justify-between items-start">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-50">User Profile</h1>
              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">View and manage your personal information.</p>
            </div>
            <Button 
              onClick={handleEditProfile}
              className="bg-green-800 hover:bg-green-900 text-white"
            >
              Edit Profile
            </Button>
          </div>
        </div>
      </div>
      <div className="container mx-auto px-4 sm:px-2 lg:px-8 py-8">
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg p-8">
          <div className="flex items-start gap-6">
            <div className="w-24 h-24 bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center text-2xl font-semibold text-gray-600 dark:text-gray-300 flex-shrink-0">
              {getInitials(currentUser.name)}
            </div>
            <div className="flex-1">
              <div className="space-y-4">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">{currentUser.name}</h2>
                  <p className="text-gray-500 dark:text-gray-400 mt-1">{currentUser.email}</p>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{getOrganizationName()}</h3>
                </div>
                <div className="flex items-center gap-2">
                  {currentUser.role === 'Owner' && (
                    <div className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400">
                      <Crown className="w-4 h-4 mr-1" />
                      Owner
                    </div>
                  )}
                  {currentUser.role === 'Admin' && (
                    <div className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400">
                      Admin
                    </div>
                  )}
                  {(currentUser.role as string) === 'Contributor' && (
                    <div className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400">
                      Contributor
                    </div>
                  )}
                  {(currentUser.role as string) === 'Viewer' && (
                    <div className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400">
                      Viewer
                    </div>
                  )}
                  {!['Owner', 'Admin', 'Contributor', 'Viewer'].includes(currentUser.role as string) && (
                    <div className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400">
                      {currentUser.role}
                    </div>
                  )}
                </div>
                <div className="pt-4">
                  <h4 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-2">About</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400 max-w-2xl">
                    {getAboutText()}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Profile</DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-6">
            <div className="space-y-2">
              <label htmlFor="full-name" className="text-sm font-medium text-gray-900 dark:text-gray-100">
                Full Name
              </label>
              <Input 
                id="full-name" 
                value={editForm.name} 
                onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value }))} 
                placeholder="Enter your full name"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="email-address" className="text-sm font-medium text-gray-900 dark:text-gray-100">
                Email Address
              </label>
              <Input 
                id="email-address" 
                type="email"
                value={editForm.email} 
                onChange={(e) => setEditForm(prev => ({ ...prev, email: e.target.value }))} 
                placeholder="Enter your email address"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="about" className="text-sm font-medium text-gray-900 dark:text-gray-100">
                About
              </label>
              <Textarea 
                id="about" 
                value={editForm.about} 
                onChange={(e) => setEditForm(prev => ({ ...prev, about: e.target.value }))} 
                placeholder="Tell us about yourself..."
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleCancelEdit} disabled={isSaving}>
              Cancel
            </Button>
            <Button type="button" onClick={handleSaveProfile} className="bg-green-800 hover:bg-green-900 text-white" disabled={isSaving}>
              {isSaving ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}