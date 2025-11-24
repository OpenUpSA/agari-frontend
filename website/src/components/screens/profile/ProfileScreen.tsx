import { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useUser } from '@/components/providers/UserProvider'
import { useOnboardingStore } from '@/hooks/useOnboardingStore'
import { folioApi } from '@/utils/apiClient'
import { projectService } from '@/services/projectService'
import { organisationService } from '@/services/organisationService'
import { getUserRoleInfo } from '@/utils/roleHelpers'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Crown, Shield, Eye, Pencil } from 'lucide-react'
import { toast } from 'sonner'
import { ProfileScreenSkeleton } from './ProfileScreenSkeleton'

export function ProfileScreen() {
  const { currentUser } = useUser()
  const onboardingStore = useOnboardingStore()
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [userBio, setUserBio] = useState<string>('')
  const [isLoadingBio, setIsLoadingBio] = useState(true)
  const [userRoleInfo, setUserRoleInfo] = useState<any>(null)
  const [isLoadingRoleInfo, setIsLoadingRoleInfo] = useState(true)
  const [editForm, setEditForm] = useState({
    name: currentUser?.name || '',
    email: currentUser?.email || '',
    about: ''
  })

  const userInfoQuery = useQuery({
    queryKey: ['user-info'],
    queryFn: async () => {
      const response = await folioApi.getUserInfo()
      if (!response.ok) throw new Error('Failed to fetch user info')
      return await response.json()
    },
    staleTime: 10 * 60 * 1000,
  })

  const orgId = userInfoQuery.data?.organisation_id?.[0]

  const orgQuery = useQuery({
    queryKey: ['organisation', orgId],
    queryFn: async () => {
      if (!orgId) throw new Error('No organisation found')
      return await organisationService.getOrganisation(orgId)
    },
    enabled: !!orgId,
    staleTime: 5 * 60 * 1000,
  })

  useEffect(() => {
    const fetchUserData = async () => {
      if (!currentUser?.id) return
      
      try {
        const response = await folioApi.getUser(currentUser.id)
        const userData = await response.json()
        setUserBio(userData.bio || '')
        
        const userInfo = await projectService.getUserInfo()
        if (userInfo) {
          const roleInfo = getUserRoleInfo(userInfo)
          setUserRoleInfo({ ...roleInfo, rawUserInfo: userInfo })
        }
      } catch (error) {
        console.error('Failed to fetch user data:', error)
        setUserBio('')
        setUserRoleInfo(null)
      } finally {
        setIsLoadingBio(false)
        setIsLoadingRoleInfo(false)
      }
    }
    
    fetchUserData()
  }, [currentUser?.id])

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
    setIsSaving(true)
    
    const loadingToastId = toast.loading('Saving profile...')
    
    try {
      const nameParts = editForm.name.trim().split(' ')
      const firstName = nameParts[0] || ''
      const surname = nameParts.slice(1).join(' ') || ''
      
      await onboardingStore.setProfileAsync({
        title: '',
        firstName,
        surname,
        email: editForm.email
      })
      
      await folioApi.updateUserProfile(currentUser.id, {
        name: firstName,
        surname: surname,
        bio: editForm.about,
      })
      
      if (editForm.email !== currentUser.email) {
        try {
          await folioApi.updateUserEmail(currentUser.id, {
            email: editForm.email
          })
        } catch (emailError) {
          console.error('Email update error:', emailError)
          toast.dismiss(loadingToastId)
          toast.success('Profile updated successfully. Email update failed - please try again.', {
            style: {
              background: '#166534',
              color: '#fff',
              border: 'none',
            },
          })
          setUserBio(editForm.about)
          setIsSaving(false)
          return
        }
      }
      
      setUserBio(editForm.about)
      
      toast.dismiss(loadingToastId)
      toast.success('Profile updated successfully!', {
        style: {
          background: '#166534',
          color: '#fff',
          border: 'none',
        },
      })

      setTimeout(() => {
        window.location.reload()
      }, 1000)
    } catch (error) {
      console.error('Failed to save profile - Full error:', error)
      console.error('Error details:', error instanceof Error ? error.message : 'Unknown error');
      toast.dismiss(loadingToastId)
      toast.error(`Failed to update profile: ${error instanceof Error ? error.message : 'Unknown error'}`)
      setIsSaving(false)
    }
  }

  const handleCancelEdit = () => {
    setIsEditDialogOpen(false)
  }

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase()
  }

  const getAboutText = () => {
    if (isLoadingBio) return 'Loading...'
    return userBio || 'No additional information available.'
  }

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'Owner':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-lg text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-900/50">
            <Crown className="h-3.5 w-3.5" />
            Owner
          </span>
        )
      case 'Organisation Admin':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-lg text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-900/50">
            <Shield className="h-3.5 w-3.5" />
            Organisation Admin
          </span>
        )
      case 'Organisation Contributor':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-lg text-green-800 dark:text-green-300 bg-green-100 dark:bg-green-900/50">
            <Pencil className="h-3.5 w-3.5" />
            Organisation Contributor
          </span>
        )
      case 'Organisation Viewer':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-lg text-blue-800 dark:text-blue-300 bg-blue-100 dark:bg-blue-900/50">
            <Eye className="h-3.5 w-3.5" />
            Organisation Viewer
          </span>
        )
      case 'Project Admin':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-lg text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-900/50">
            <Shield className="h-3.5 w-3.5" />
            Admin
          </span>
        )
      case 'Project Contributor':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-lg text-green-800 dark:text-green-300 bg-green-100 dark:bg-green-900/50">
            <Pencil className="h-3.5 w-3.5" />
            Contributor
          </span>
        )
      case 'Project Viewer':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-lg text-blue-800 dark:text-blue-300 bg-blue-100 dark:bg-blue-900/50">
            <Eye className="h-3.5 w-3.5" />
            Viewer
          </span>
        )
      case 'Contributor':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-lg text-green-800 dark:text-green-300 bg-green-100 dark:bg-green-900/50">
            <Pencil className="h-3.5 w-3.5" />
            Contributor
          </span>
        )
      case 'Viewer':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-lg text-blue-800 dark:text-blue-300 bg-blue-100 dark:bg-blue-900/50">
            <Eye className="h-3.5 w-3.5" />
            Viewer
          </span>
        )
      default:
        return null
    }
  }

  const getProjectRoleBadges = (userInfo: any) => {
    if (!userInfo) return []
    
    const projectAdminIds = userInfo.attributes?.['project-admin'] || []
    const projectContributorIds = userInfo.attributes?.['project-contributor'] || []
    const projectViewerIds = userInfo.attributes?.['project-viewer'] || []

    const badges = []
    
    if (projectAdminIds.length > 0) {
      badges.push(getRoleBadge('Project Admin'))
    }
    if (projectContributorIds.length > 0) {
      badges.push(getRoleBadge('Project Contributor'))
    }
    if (projectViewerIds.length > 0) {
      badges.push(getRoleBadge('Project Viewer'))
    }
    
    return badges
  }

  const getOrganizationRoleBadges = (userInfo: any) => {
    if (!userInfo) return []
    
    const orgRoles = userInfo.roles || []
    const badges = []
    
    if (orgRoles.includes('agari-org-owner')) {
      badges.push(getRoleBadge('Owner'))
    }
    if (orgRoles.includes('agari-org-admin')) {
      badges.push(getRoleBadge('Organisation Admin'))
    }
    if (orgRoles.includes('agari-org-contributor')) {
      badges.push(getRoleBadge('Organisation Contributor'))
    }
    if (orgRoles.includes('agari-org-viewer')) {
      badges.push(getRoleBadge('Organisation Viewer'))
    }
    
    return badges
  }

  const getAllRoleBadges = (userInfo: any) => {
    if (!userInfo) return []
    
    const orgBadges = getOrganizationRoleBadges(userInfo)
    const projectBadges = getProjectRoleBadges(userInfo)
    
    return [...orgBadges, ...projectBadges]
  }

  if (!currentUser) return null

  if (isLoadingBio || isLoadingRoleInfo) {
    return <ProfileScreenSkeleton />
  }

  return (
    <>
      <div className="bg-neutral-50 dark:bg-slate-950">
        <div className="max-w-[1440px] mx-auto px-6">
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
      <div className="max-w-[1440px] mx-auto px-6 py-8 bg-neutral-50 dark:bg-slate-950">
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg p-8">
          <div className="flex items-start gap-6">
            <div className="w-32 h-32 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center text-3xl font-semibold text-gray-600 dark:text-gray-300 flex-shrink-0">
              {getInitials(currentUser.name)}
            </div>
            <div className="flex-1">
              <div className="space-y-3">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">{currentUser.name}</h2>
                  <p className="text-gray-500 dark:text-gray-400 mt-1">{currentUser.email}</p>
                </div>
                
                {orgQuery.data && (
                  <div>
                    <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">
                      {orgQuery.data.name}
                    </h3>
                  </div>
                )}
                
                {!isLoadingRoleInfo && userRoleInfo?.rawUserInfo && getAllRoleBadges(userRoleInfo.rawUserInfo).length > 0 && (
                  <div className="flex items-center gap-2 flex-wrap">
                    {getAllRoleBadges(userRoleInfo.rawUserInfo).map((badge, index) => (
                      <span key={index}>{badge}</span>
                    ))}
                  </div>
                )}
                
                <div className="pt-2">
                  <h4 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-2">About</h4>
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
                rows={6}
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
