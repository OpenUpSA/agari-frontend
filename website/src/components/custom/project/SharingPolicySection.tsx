import React, { useState } from 'react';
import { Globe, Shield, ShieldHalf } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';

export type SharingPolicy = 'public' | 'semi-private' | 'private';

export interface SharingPolicySelectorProps {
  value: SharingPolicy;
  onChange: (policy: SharingPolicy) => void;
  disabled?: boolean;
  showRecommended?: boolean;
}

const policyInfo = {
  'private': {
    icon: Shield,
    title: 'Private',
    description: 'Only invited members can view metadata and download genomic sequences from this project.',
  },
  'semi-private': {
    icon: ShieldHalf,
    title: 'Semi-private',
    description: 'Share only aggregated metadata to assist counties with pathogen surveillance. Only invited members can download metadata and genomic sequences from this project.',
  },
  'public': {
    icon: Globe,
    title: 'Public',
    description: 'All AGARI members can view metadata and download genomic sequences from this project.',
  },
};

export function SharingPolicySelector({ 
  value, 
  onChange, 
  disabled = false, 
  showRecommended = false 
}: SharingPolicySelectorProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {Object.entries(policyInfo).map(([policyKey, { icon: Icon, title, description }]) => {
        const isSelected = value === policyKey;
        const isRecommended = showRecommended && policyKey === 'semi-private';
        
        return (
          <div
            key={policyKey}
            onClick={() => !disabled && onChange(policyKey as SharingPolicy)}
            className={`p-6 rounded-lg border-2 transition-all relative ${
              disabled 
                ? 'cursor-not-allowed opacity-50' 
                : 'cursor-pointer hover:shadow-md'
            } ${
              isSelected
                ? 'border-green-700 bg-green-50/50 dark:bg-green-900/20'
                : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
            }`}
          >
            {isRecommended && (
              <div className="absolute top-2 right-2 bg-blue-100 text-blue-800 text-xs font-semibold px-2 py-1 rounded-full">
                Recommended
              </div>
            )}
            <Icon className="h-8 w-8 mb-3 text-gray-700 dark:text-gray-300" />
            <h4 className="font-semibold text-lg mb-2">{title}</h4>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {description}
            </p>
          </div>
        );
      })}
    </div>
  );
}

interface SharingPolicySectionProps {
  sharingPolicy?: SharingPolicy;
  onSharingPolicyChange?: (policy: SharingPolicy) => void;
}

export const SharingPolicySection: React.FC<SharingPolicySectionProps> = ({
  sharingPolicy = 'semi-private',
  onSharingPolicyChange
}) => {
  const [isPolicyDialogOpen, setIsPolicyDialogOpen] = useState(false);
  const [tempPolicy, setTempPolicy] = useState<SharingPolicy>(sharingPolicy);

  const currentPolicyInfo = policyInfo[sharingPolicy];
  const CurrentIcon = currentPolicyInfo.icon;

  const handleOpenPolicyDialog = () => {
    setTempPolicy(sharingPolicy);
    setIsPolicyDialogOpen(true);
  };

  const handleSavePolicy = () => {
    onSharingPolicyChange?.(tempPolicy);
    setIsPolicyDialogOpen(false);
  };

  const handleCancel = () => {
    setTempPolicy(sharingPolicy);
    setIsPolicyDialogOpen(false);
  };

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle className="text-2xl font-semibold leading-none tracking-tight">Sharing Policy</CardTitle>
              <CardDescription>Control who can access this project's data.</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={handleOpenPolicyDialog}>
              Change policy
            </Button>
          </div>
        </CardHeader>
        <CardContent>
        <div className="flex items-start space-x-4 p-4 rounded-lg bg-slate-50 dark:bg-slate-900/50">
            <CurrentIcon className="h-8 w-8 text-gray-700 dark:text-gray-300 mt-1 flex-shrink-0" />
            <div className="flex-1">
                <h4 className="font-semibold text-lg mb-2">{currentPolicyInfo.title}</h4>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                    {currentPolicyInfo.description}
                </p>
                </div>
          </div>
        </CardContent>
      </Card>

      <Dialog open={isPolicyDialogOpen} onOpenChange={setIsPolicyDialogOpen}>
        <DialogContent className="sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>Change Sharing Policy</DialogTitle>
            <DialogDescription>
              Choose how you want to share your project data with others.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <SharingPolicySelector
              value={tempPolicy}
              onChange={setTempPolicy}
              showRecommended={true}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleCancel}>
              Cancel
            </Button>
            <Button type="button" onClick={handleSavePolicy} className="bg-green-800 hover:bg-green-900 text-white">
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export { policyInfo };