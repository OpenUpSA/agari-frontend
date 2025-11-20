import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { AlertTriangle } from 'lucide-react';

export type OrgForm = {
  name: string;
  slug: string;
  region: string;
  contactName: string;
  contactEmail: string;
  description: string;
  url?: string;
};

export type OrgMember = {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
};

interface OrganisationConfigurationSectionProps {
  currentOrg: OrgForm;
  saving: boolean;
  onSave: (data: OrgForm) => void;
  currentUser?: { id: string };
  orgOwner?: { id: string; name: string; email: string };
  members?: OrgMember[];
  pendingNewOwnerEmail?: string;
  onAssignNewOwner?: (email: string) => void;
  onCancelOwnerChange?: () => void;
  canManageSettings?: boolean;
  canTransferOwnership?: boolean;
  loading?: boolean;
}

const isOwnerRole = (role: string) => {
  if (!role) return false;
  const normalizedRole = role.toLowerCase().trim();
  return normalizedRole.includes('owner') || normalizedRole === 'agari-org-owner';
};

export function OrganisationConfigurationSection({ 
  currentOrg, 
  saving, 
  onSave,
  currentUser = { id: '1' },
  orgOwner = { id: '1', name: '', email: '' },
  members = [],
  pendingNewOwnerEmail,
  onAssignNewOwner,
  onCancelOwnerChange,
  canManageSettings = false,
  canTransferOwnership = false,
  loading = false
}: OrganisationConfigurationSectionProps) {
  const [isNameDialogOpen, setIsNameDialogOpen] = useState(false);
  const [isAbbreviationDialogOpen, setIsAbbreviationDialogOpen] = useState(false);
  const [isAboutDialogOpen, setIsAboutDialogOpen] = useState(false);
  const [isUrlDialogOpen, setIsUrlDialogOpen] = useState(false);
  const [isOwnerDialogOpen, setIsOwnerDialogOpen] = useState(false);
  const [newOwnerEmail, setNewOwnerEmail] = useState('');
  
  const [tempName, setTempName] = useState('');
  const [tempAbbreviation, setTempAbbreviation] = useState('');
  const [tempDescription, setTempDescription] = useState('');
  const [tempUrl, setTempUrl] = useState('');

  const handleOpenNameDialog = () => {
    setTempName(currentOrg.name);
    setIsNameDialogOpen(true);
  };

  const handleSaveName = () => {
    if (tempName.trim()) {
      const updatedOrg = { ...currentOrg, name: tempName.trim() };
      onSave(updatedOrg);
      setIsNameDialogOpen(false);
    }
  };

  const handleOpenAbbreviationDialog = () => {
    setTempAbbreviation(currentOrg.slug);
    setIsAbbreviationDialogOpen(true);
  };

  const handleSaveAbbreviation = () => {
    if (tempAbbreviation.trim()) {
      const updatedOrg = { ...currentOrg, slug: tempAbbreviation.trim() };
      onSave(updatedOrg);
      setIsAbbreviationDialogOpen(false);
    }
  };

  const handleOpenUrlDialog = () => {
    setTempUrl(currentOrg.url || '');
    setIsUrlDialogOpen(true);
  };

  const handleSaveUrl = () => {
    if (tempUrl.trim()) {
      const updatedOrg = { ...currentOrg, url: tempUrl.trim() };
      onSave(updatedOrg);
      setIsUrlDialogOpen(false);
    }
  };

  const handleOpenAboutDialog = () => {
    setTempDescription(currentOrg.description);
    setIsAboutDialogOpen(true);
  };

  const handleSaveAbout = () => {
    const updatedOrg = { ...currentOrg, description: tempDescription };
    onSave(updatedOrg);
    setIsAboutDialogOpen(false);
  };

  const isValidEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const handleAssignNewOwner = () => {
    if (isValidEmail(newOwnerEmail) && onAssignNewOwner) {
      onAssignNewOwner(newOwnerEmail);
      setNewOwnerEmail('');
      setIsOwnerDialogOpen(false);
    }
  };

  const handleCancelOwnerChange = () => {
    if (onCancelOwnerChange) {
      onCancelOwnerChange();
    }
  };

  const getInitials = (name: string) => {
    if (!name || name.trim() === '') {
      return '??';
    }
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const owners = members.filter(member => isOwnerRole(member.role));

  let displayOwners: any[] = [];
  
  if (owners.length > 0) {
    displayOwners = owners;
  } else if (orgOwner?.email && orgOwner.email.trim()) {
    displayOwners = [orgOwner];
  } else {
    const currentUserMember = members.find(m => m.id === currentUser?.id);
    if (currentUserMember) {
      displayOwners = [currentUserMember];
    }
  }

  return (
    <>
      <section id="organisation" className="scroll-mt-24">
        <div className="border border-gray-200 dark:border-gray-800 rounded-lg bg-white dark:bg-gray-900">
          <div className="flex flex-col space-y-1.5 p-6 border-b border-gray-200 dark:border-gray-800">
            <h3 className="text-2xl font-semibold leading-none tracking-tight">Organisation</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">Configure your organisation details.</p>
          </div>

          <div className="space-y-0 divide-y divide-gray-200 dark:divide-gray-800">
            <div className="px-6 py-6">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <h4 className="text-base font-semibold text-gray-900 dark:text-gray-100">Organisation full name</h4>
                  <p className="text-sm text-gray-700 dark:text-gray-300">
                    {currentOrg.name || ''}
                  </p>
                </div>

                {canManageSettings && (
                  <Button variant="outline" size="sm" onClick={handleOpenNameDialog} disabled={saving}>
                    Change name
                  </Button>
                )}
              </div>
            </div>

            <div className="px-6 py-6">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <h4 className="text-base font-semibold text-gray-900 dark:text-gray-100">Organisation abbreviation</h4>
                  <p className="text-sm text-gray-700 dark:text-gray-300">
                    {currentOrg.slug || ''}
                  </p>
                </div>

                {canManageSettings && (
                  <Button variant="outline" size="sm" onClick={handleOpenAbbreviationDialog} disabled={saving}>
                    Change abbreviation
                  </Button>
                )}
              </div>
            </div>

            <div className="px-6 py-6">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <h4 className="text-base font-semibold text-gray-900 dark:text-gray-100">Organisation URL</h4>
                  <p className="text-sm text-gray-700 dark:text-gray-300">{currentOrg.url || ''}</p>
                </div>

                {canManageSettings && (
                  <Button variant="outline" size="sm" onClick={handleOpenUrlDialog} disabled={saving}>
                    Edit
                  </Button>
                )}
              </div>
            </div>

            <div className="px-6 py-6">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <h4 className="text-base font-semibold text-gray-900 dark:text-gray-100">About</h4>
                  <p className="text-sm text-gray-500 dark:text-gray-400 max-w-prose leading-relaxed">
                    {currentOrg.description || ''}
                  </p>
                </div>

                {canManageSettings && (
                  <Button variant="outline" size="sm" onClick={handleOpenAboutDialog} disabled={saving}>
                    Edit
                  </Button>
                )}
              </div>
            </div>

            <div className="px-6 py-6">
              <div className="overflow-hidden rounded-md border border-gray-200 dark:border-gray-700">
                <div className="p-4">
                  <h4 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                    Organisation owner{displayOwners.length > 1 ? 's' : ''}
                  </h4>
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    Transfer ownership to another member of this workspace. This action is permanent and cannot be undone.
                  </p>
                </div>
                {loading ? (
                  <div className="border-t border-gray-200 bg-slate-50 dark:border-gray-700 dark:bg-slate-800/50">
                    <div className="flex flex-col items-start justify-between gap-4 p-4 sm:flex-row sm:items-center">
                      <div className="flex items-center space-x-4">
                        <div className="relative w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-700 animate-pulse"></div>
                        <div>
                          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-32 mb-2"></div>
                          <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-48"></div>
                        </div>
                      </div>
                      <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-32 sm:ml-auto"></div>
                    </div>
                  </div>
                ) : pendingNewOwnerEmail ? (
                  <div className="p-4 border-t border-yellow-300 bg-yellow-50 dark:border-yellow-700 dark:bg-yellow-900/30">
                    <h4 className="font-semibold text-yellow-800 dark:text-yellow-200">Ownership Transfer Pending</h4>
                    <p className="text-sm text-gray-700 dark:text-gray-300 mt-1">
                      An invitation to become the new owner has been sent to <strong>{pendingNewOwnerEmail}</strong>. The transfer will complete once they accept.
                    </p>

                    {canTransferOwnership && (
                      <Button variant="outline" size="sm" className="mt-3" onClick={handleCancelOwnerChange}>
                        Cancel Transfer
                      </Button>
                    )}
                  </div>
                ) : displayOwners.length > 0 ? (
                  <div className="border-t border-gray-200 bg-slate-50 dark:border-gray-700 dark:bg-slate-800/50">
                    {displayOwners.map((owner, index) => (
                      <div key={owner.id || owner.email} className={`flex flex-col items-start justify-between gap-4 p-4 sm:flex-row sm:items-center ${index > 0 ? 'border-t border-gray-200 dark:border-gray-700' : ''}`}>
                        <div className="flex items-center space-x-4">
                          <div className="relative w-10 h-10 rounded-full bg-zinc-100 border border-zinc-200 flex items-center justify-center">
                            <span className="text-sm text-zinc-500">
                              {getInitials(owner.name)}
                            </span>
                          </div>
                          <div>
                            <p className="font-medium text-gray-900 dark:text-gray-50">{owner.name}</p>
                            <p className="text-sm text-gray-500 dark:text-gray-400">{owner.email}</p>
                          </div>
                        </div>

                        {canTransferOwnership && (
                          <Button 
                            variant="destructive" 
                            size="sm"
                            onClick={() => setIsOwnerDialogOpen(true)}
                            className="sm:ml-auto"
                          >
                            Transfer ownership
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 border-t border-gray-200 bg-slate-50 dark:border-gray-700 dark:bg-slate-800/50">
                    <div className="text-center py-4">
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        No organization members found.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <Dialog open={isNameDialogOpen} onOpenChange={setIsNameDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Rename organisation</DialogTitle>
            <DialogDescription>
              This will update all projects within this organisation.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div className="space-y-2">
              <label htmlFor="org-name" className="text-sm font-medium text-gray-900 dark:text-gray-100">
                Organisation name
              </label>
              <Input 
                id="org-name" 
                value={tempName} 
                onChange={(e) => setTempName(e.target.value)} 
                placeholder="Name your organisation"
                disabled={saving}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsNameDialogOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="button" onClick={handleSaveName} disabled={!tempName.trim() || saving} className="bg-green-800 hover:bg-green-900 text-white">
              {saving ? 'Saving...' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isAbbreviationDialogOpen} onOpenChange={setIsAbbreviationDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Change organisation abbreviation</DialogTitle>
            <DialogDescription>
              This will update the abbreviated name for your organisation.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div className="space-y-2">
              <label htmlFor="org-abbreviation" className="text-sm font-medium text-gray-900 dark:text-gray-100">
                Organisation abbreviation
              </label>
              <Input 
                id="org-abbreviation" 
                value={tempAbbreviation} 
                onChange={(e) => setTempAbbreviation(e.target.value)} 
                placeholder="Organisation abbreviation"
                disabled={saving}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsAbbreviationDialogOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="button" onClick={handleSaveAbbreviation} disabled={!tempAbbreviation.trim() || saving} className="bg-green-800 hover:bg-green-900 text-white">
              {saving ? 'Saving...' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isUrlDialogOpen} onOpenChange={setIsUrlDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Change organisation URL</DialogTitle>
            <DialogDescription>
              This will update the URL for your organisation.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div className="space-y-2">
              <label htmlFor="org-url" className="text-sm font-medium text-gray-900 dark:text-gray-100">
                Organisation URL
              </label>
              <Input 
                id="org-url" 
                value={tempUrl} 
                onChange={(e) => setTempUrl(e.target.value)} 
                placeholder="Organisation URL"
                disabled={saving}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsUrlDialogOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="button" onClick={handleSaveUrl} disabled={!tempUrl.trim() || saving} className="bg-green-800 hover:bg-green-900 text-white">
              {saving ? 'Saving...' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isAboutDialogOpen} onOpenChange={setIsAboutDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>About organisation</DialogTitle>
            <DialogDescription>
              Provide a brief description of your organisation.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div className="space-y-2">
              <label htmlFor="org-description" className="text-sm font-medium text-gray-900 dark:text-gray-100">
                Description
              </label>
              <Textarea 
                id="org-description" 
                value={tempDescription} 
                onChange={(e) => setTempDescription(e.target.value)} 
                placeholder="Your organisation's description..."
                rows={5}
                disabled={saving}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsAboutDialogOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="button" onClick={handleSaveAbout} disabled={saving} className="bg-green-800 hover:bg-green-900 text-white">
              {saving ? 'Saving...' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isOwnerDialogOpen} onOpenChange={(open) => {
        setIsOwnerDialogOpen(open);
        if (!open) setNewOwnerEmail('');
      }}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Assign a new owner</DialogTitle>
            <DialogDescription>
              Once the new owner accepts the invitation, your role will be changed to Admin. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <label htmlFor="owner-email" className="text-sm font-medium text-gray-900 dark:text-gray-100">
                Email
              </label>
              <Input
                id="owner-email"
                type="email"
                value={newOwnerEmail}
                onChange={(e) => setNewOwnerEmail(e.target.value)}
                placeholder="Email of new owner"
              />
            </div>
            {newOwnerEmail && isValidEmail(newOwnerEmail) && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-800 dark:bg-red-900/20">
                <div className="flex gap-2">
                  <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-semibold text-red-800 dark:text-red-200">Warning</h5>
                    <p className="text-sm text-red-700 dark:text-red-300 mt-1">
                      An invitation will be sent to <strong>{newOwnerEmail}</strong>. If they accept, they will become the sole owner of the organisation.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsOwnerDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleAssignNewOwner}
              disabled={!isValidEmail(newOwnerEmail)}
            >
              Send Invitation
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
