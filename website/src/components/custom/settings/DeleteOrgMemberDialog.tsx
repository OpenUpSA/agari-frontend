import React from 'react';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import type { OrganisationMember } from '@/services/organisationService';

interface DeleteOrgMemberDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  memberToDelete: OrganisationMember | null;
  onConfirmDelete: () => void;
  deleting?: boolean;
}

export const DeleteOrgMemberDialog: React.FC<DeleteOrgMemberDialogProps> = ({ 
  open, 
  onOpenChange, 
  memberToDelete, 
  onConfirmDelete, 
  deleting = false 
}) => {
  if (!memberToDelete) return null;

  const displayName = memberToDelete.name || memberToDelete.email.split('@')[0];
  const description = `Are you sure you want to permanently delete ${displayName} (${memberToDelete.email})? This action cannot be undone.`;
  const buttonText = deleting ? "Deleting..." : "Delete User";

  return (
    <Dialog open={open} onOpenChange={!deleting ? onOpenChange : undefined}>
      <DialogContent className="sm:max-w-xl max-w-[calc(100vw-2rem)] p-6 gap-3" showCloseButton={!deleting}>
        <DialogHeader className="space-y-1">
          <DialogTitle className="text-lg font-semibold leading-none tracking-tight">Delete user</DialogTitle>
          <DialogDescription className="text-sm text-gray-500 dark:text-gray-400">
            {description}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2 mt-3">
          <Button 
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={deleting}
            className="inline-flex items-center rounded-md text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 justify-center border border-green-800 bg-white text-green-800 hover:bg-green-50 hover:text-green-900 dark:border-green-700 dark:bg-slate-900 dark:text-green-600 dark:hover:bg-slate-800 dark:hover:text-green-500 h-10 px-4 py-2"
          >
            Cancel
          </Button>
          <Button 
            onClick={onConfirmDelete}
            disabled={deleting}
            className="inline-flex items-center rounded-md text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 justify-center bg-red-500 text-gray-50 hover:bg-red-500/90 dark:bg-red-900 dark:text-gray-50 dark:hover:bg-red-900/90 h-10 px-4 py-2"
          >
            {buttonText}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
