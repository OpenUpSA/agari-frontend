import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';

export type OrgForm = {
  name: string;
  slug: string;
  region: string;
  contactName: string;
  contactEmail: string;
  description: string;
  url?: string;
};

interface OrganisationConfigurationSectionProps {
  currentOrg: OrgForm;
  saving: boolean;
  onSave: (data: OrgForm) => void;
}

export function OrganisationConfigurationSection({ 
  currentOrg, 
  saving, 
  onSave 
}: OrganisationConfigurationSectionProps) {
  const [isNameDialogOpen, setIsNameDialogOpen] = useState(false);
  const [isAbbreviationDialogOpen, setIsAbbreviationDialogOpen] = useState(false);
  const [isAboutDialogOpen, setIsAboutDialogOpen] = useState(false);
  const [isUrlDialogOpen, setIsUrlDialogOpen] = useState(false);
  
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
    setTempUrl(currentOrg.url || 'nicd.ac.za');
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

  return (
    <>
      <section id="organisation" className="scroll-mt-24">
        <div className="border border-gray-200 dark:border-gray-800 rounded-lg bg-white dark:bg-gray-900">
          <div className="p-6 border-b border-gray-200 dark:border-gray-800">
            <h3 className="text-2xl font-semibold leading-none tracking-tight">Organisation</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">Configure your organisation details.</p>
          </div>

          <div className="space-y-0 divide-y divide-gray-200 dark:divide-gray-800">
            <div className="px-6 py-6">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <h4 className="text-base font-semibold text-gray-900 dark:text-gray-100">Organisation full name</h4>
                  <p className="text-sm text-gray-700 dark:text-gray-300">
                    {currentOrg.name || 'National Institute for Communicable Diseases'}
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={handleOpenNameDialog} disabled={saving}>
                  Change name
                </Button>
              </div>
            </div>

            <div className="px-6 py-6">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <h4 className="text-base font-semibold text-gray-900 dark:text-gray-100">Organisation abbreviation</h4>
                  <p className="text-sm text-gray-700 dark:text-gray-300">
                    {currentOrg.slug || 'NICD South Africa'}
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={handleOpenAbbreviationDialog} disabled={saving}>
                  Change abbreviation
                </Button>
              </div>
            </div>

            <div className="px-6 py-6">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <h4 className="text-base font-semibold text-gray-900 dark:text-gray-100">Organisation URL</h4>
                  <p className="text-sm text-gray-700 dark:text-gray-300">{currentOrg.url || 'nicd.ac.za'}</p>
                </div>
                <Button variant="outline" size="sm" onClick={handleOpenUrlDialog} disabled={saving}>
                  Edit
                </Button>
              </div>
            </div>

            <div className="px-6 py-6">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <h4 className="text-base font-semibold text-gray-900 dark:text-gray-100">About</h4>
                  <p className="text-sm text-gray-500 dark:text-gray-400 max-w-prose leading-relaxed">
                    {currentOrg.description || 'The National Institute for Communicable Diseases (NICD) is a national public health institute of South Africa, providing reference microbiology, virology, epidemiology, surveillance and public health research to support the government\'s response to communicable disease threats.'}
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={handleOpenAboutDialog} disabled={saving}>
                  Edit
                </Button>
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
    </>
  );
}