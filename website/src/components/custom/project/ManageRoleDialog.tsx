import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Shield, Pencil, Eye } from 'lucide-react';

export interface ManageRoleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  memberName: string;
  currentRole: string;
  isActive: boolean;
  onSave: (role: string, isActive: boolean) => void;
}

type OrganisationRole = 'Organisation Admin' | 'Organisation Contributor' | 'Organisation Viewer';

const roleOptions: { role: OrganisationRole; icon: React.FC<any>; description: string }[] = [
  {
    role: 'Organisation Admin',
    icon: Shield,
    description: 'Can manage organisation settings, members, and all projects.'
  },
  {
    role: 'Organisation Contributor', 
    icon: Pencil,
    description: 'Can upload data to all current and future projects.'
  },
  {
    role: 'Organisation Viewer',
    icon: Eye,
    description: 'Can view data from all projects.'
  }
];

export function ManageRoleDialog({ 
  open, 
  onOpenChange, 
  memberName, 
  currentRole, 
  isActive: initialIsActive,
  onSave 
}: ManageRoleDialogProps) {
  const [selectedRole, setSelectedRole] = useState<OrganisationRole>(
    currentRole as OrganisationRole || 'Organisation Admin'
  );
  const [isActive, setIsActive] = useState(true); // Default to Active
  const [accessType, setAccessType] = useState<'all' | 'specific'>('all');

  // Set Active as default when dialog opens
  useEffect(() => {
    if (open) {
      setIsActive(true);
    }
  }, [open]);

  const handleSave = () => {
    onSave(selectedRole, isActive);
    onOpenChange(false);
  };

  const handleCancel = () => {
    setSelectedRole(currentRole as OrganisationRole || 'Organisation Admin');
    setIsActive(true); // Reset to Active default
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px]">
        <DialogHeader>
          <DialogTitle>Manage role for {memberName}</DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div
              onClick={() => setAccessType('all')}
              className={`p-4 rounded-lg border-2 cursor-pointer text-center transition-colors ${
                accessType === 'all' 
                  ? 'border-gray-300 bg-gray-50' 
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <h4 className="font-medium mb-2">All projects</h4>
              <p className="text-sm text-gray-500">
                Access to all current and future projects in the organisation.
              </p>
            </div>

            <div
              onClick={() => setAccessType('specific')}
              className={`p-4 rounded-lg border-2 cursor-pointer text-center transition-colors ${
                accessType === 'specific' 
                  ? 'border-gray-300 bg-gray-50' 
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <h4 className="font-medium mb-2">Specific projects</h4>
              <p className="text-sm text-gray-500">
                Access is granted on a per-project basis.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {roleOptions.map(({ role, icon: Icon, description }) => (
              <div
                key={role}
                onClick={() => setSelectedRole(role)}
                className={`p-4 rounded-lg border-2 cursor-pointer transition-colors ${
                  selectedRole === role
                    ? 'border-green-800 bg-green-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="flex items-start gap-3">
                  <Icon className="h-5 w-5 mt-0.5 text-gray-600" />
                  <div>
                    <h4 className="font-medium text-gray-900">{role}</h4>
                    <p className="text-sm text-gray-500 mt-1">{description}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-3 pt-4 border-t">
            <div 
              onClick={() => setIsActive(!isActive)}
              className={`w-12 h-6 rounded-full cursor-pointer transition-colors ${
                isActive ? 'bg-green-800' : 'bg-gray-300'
              }`}
            >
              <div className={`w-5 h-5 bg-white rounded-full shadow transition-transform translate-y-0.5 ${
                isActive ? 'translate-x-6' : 'translate-x-0.5'
              }`} />
            </div>
            <span className="text-sm font-medium text-gray-900">
              User is {isActive ? 'Active' : 'Inactive'}
            </span>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleCancel}>
            Cancel
          </Button>
          <Button onClick={handleSave} className="bg-green-800 hover:bg-green-800 text-white">
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}