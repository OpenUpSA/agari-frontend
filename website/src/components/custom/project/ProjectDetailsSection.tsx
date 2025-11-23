import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { usePermissions } from '@/hooks/usePermissions';
import { folioApi } from '@/utils/apiClient';
import { toast } from 'sonner';
import { useNavigate } from '@tanstack/react-router';

export type ProjectData = {
  id: string;
  title: string;
  description: string;
  pathogen?: string;
  organisation_id?: string;
}

interface ProjectDetailsSectionProps {
  project?: ProjectData;
  onSaveProject?: (data: { title: string; description: string }) => void;
  onDeleteProject?: () => void;
}

export const ProjectDetailsSection: React.FC<ProjectDetailsSectionProps> = ({
  project,
  onSaveProject,
  onDeleteProject
}) => {
  const permissions = usePermissions();
  const navigate = useNavigate();
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
  const [viewInDialog, setViewInDialog] = useState<'edit' | 'delete'>('edit');
  const [tempTitle, setTempTitle] = useState(project?.title || '');
  const [tempDescription, setTempDescription] = useState(project?.description || '');
  const [deleting, setDeleting] = useState(false);

  const canDeleteProject = permissions.canDeleteProject(
    project?.id || '',
    project?.organisation_id
  );

  useEffect(() => {
    if (project) {
      setTempTitle(project.title);
      setTempDescription(project.description);
    }
  }, [project]);

  const handleOpenDetailsDialog = () => {
    setTempTitle(project?.title || '');
    setTempDescription(project?.description || '');
    setViewInDialog('edit');
    setIsDetailsDialogOpen(true);
  };

  const handleSaveDetails = () => {
    onSaveProject?.({ title: tempTitle, description: tempDescription });
    setIsDetailsDialogOpen(false);
  };

  const handleCancel = () => {
    setTempTitle(project?.title || '');
    setTempDescription(project?.description || '');
    setIsDetailsDialogOpen(false);
  };

  const handleDelete = () => {
    setViewInDialog('delete');
  };

  const handleDeleteProject = async () => {
    if (!project?.id) return;

    setDeleting(true);
    try {
      const response = await folioApi.deleteProject(project.id);
      
      if (!response.ok) {
        throw new Error('Failed to delete project');
      }

      toast(
        <div className="flex items-start">
          <div className="flex-shrink-0 pt-0.5 text-green-600 dark:text-green-400">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
              <path d="m9 11 3 3L22 4"></path>
            </svg>
          </div>
          <div className="ml-3 flex-1">
            <p className="text-sm font-semibold">Project "{project.title}" has been successfully deleted.</p>
          </div>
        </div>
      );

      setIsDetailsDialogOpen(false);
      
      navigate({ to: '/projects' });

      if (onDeleteProject) {
        onDeleteProject();
      }
    } catch (error) {
      console.error('Failed to delete project:', error);
      toast.error('Failed to delete project. Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <Card className="w-full max-w-none">
        <CardHeader>
          <div className="flex justify-between items-start">
            <div className="flex flex-col space-y-1.5">
              <CardTitle>Project Details</CardTitle>
              <CardDescription>Update your project's name and description.</CardDescription>
            </div>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleOpenDetailsDialog}
            >
              Edit
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h4 className="font-medium text-sm text-gray-900 dark:text-gray-100">Project Name</h4>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {project?.title || 'No title set'}
            </p>
          </div>
          <div>
            <h4 className="font-medium text-sm text-gray-900 dark:text-gray-100">Description</h4>
            <p className="text-sm text-gray-500 dark:text-gray-400 max-w-prose">
              {project?.description || 'No description set'}
            </p>
          </div>
          {project?.pathogen && (
            <div>
              <h4 className="font-medium text-sm text-gray-900 dark:text-gray-100">Pathogen</h4>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {project.pathogen}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={isDetailsDialogOpen} onOpenChange={setIsDetailsDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          {viewInDialog === 'edit' ? (
            <>
          <DialogHeader>
            <DialogTitle>Edit Project Details</DialogTitle>
            <DialogDescription>
              Make changes to your project's name and description.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div className="space-y-2">
              <label htmlFor="project-title" className="text-sm font-medium text-gray-900 dark:text-gray-100">
                Project Name
              </label>
              <Input 
                id="project-title" 
                value={tempTitle} 
                onChange={(e) => setTempTitle(e.target.value)}
                placeholder="Enter project name"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="project-description" className="text-sm font-medium text-gray-900 dark:text-gray-100">
                Description
              </label>
              <Textarea 
                id="project-description" 
                value={tempDescription} 
                onChange={(e) => setTempDescription(e.target.value)} 
                rows={5}
                placeholder="Enter project description"
              />
            </div>
          </div>
          <DialogFooter className="flex-row justify-between sm:justify-between">
            {canDeleteProject && (
              <Button 
                type="button" 
                variant="destructive" 
                onClick={handleDelete}
              >
                Delete Project
              </Button>
            )}
            <div className="flex gap-2 ml-auto">
              <Button type="button" variant="outline" onClick={handleCancel}>
                Cancel
              </Button>
              <Button 
                type="button" 
                onClick={handleSaveDetails}
                className="bg-green-800 hover:bg-green-900 text-white"
              >
                Save Changes
              </Button>
            </div>
          </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold leading-none tracking-tight">Delete "{project?.title}"?</DialogTitle>
              <DialogDescription className="text-sm text-gray-500 dark:text-gray-400">
                This will permanently delete the project, including all its submissions and member access settings. This action cannot be reversed.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="sm:justify-end">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setViewInDialog('edit')}
                disabled={deleting}
              >
                Cancel
              </Button>
              <Button 
                type="button" 
                variant="destructive" 
                onClick={handleDeleteProject}
                disabled={deleting}
              >
                {deleting ? 'Deleting...' : 'Confirm Delete'}
              </Button>
            </DialogFooter>
          </>
        )}
        </DialogContent>
      </Dialog>
    </>
  );
};