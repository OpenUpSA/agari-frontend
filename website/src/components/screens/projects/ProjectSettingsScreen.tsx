import React, { useState } from 'react';
import { 
  ProjectSettingsPanel, 
  type ProjectData, 
  type ActivityLogEntry
} from '@/components/custom/project/ProjectSettingsPanel';
import { type ProjectMember } from '@/components/custom/project/ProjectMembersTable';
import { type SharingPolicy } from '@/components/custom/project/SharingPolicySelector';

const Toast = ({ message, show, onClose }: { message: string; show: boolean; onClose: () => void }) => {
  if (!show) return null;
  
  return (
    <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50">
      <div className="bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-lg shadow-lg flex items-center gap-3">
        <div className="w-5 h-5 bg-green-500 text-white rounded-full flex items-center justify-center text-sm">✓</div>
        <span className="font-medium">Success</span>
        <span>{message}</span>
        <button 
          onClick={onClose}
          className="ml-2 text-green-600 hover:text-green-800"
        >
          ✕
        </button>
      </div>
    </div>
  );
};

export function ProjectSettingsScreen() {
  const [showToast, setShowToast] = useState(false);
  
  const project: ProjectData = {
    id: '1',
    title: 'West African Cholera Surveillance',
    description: 'Comprehensive genomic surveillance project tracking cholera outbreaks across West Africa.',
    sharingPolicy: 'semi-private'
  };

  const members: ProjectMember[] = [
    {
      id: '1',
      name: 'Max Theiler',
      email: 'owner@nicd.ac.za',
      role: 'Owner',
      status: 'Active',
    },
    {
      id: '2',
      name: 'Allan MacLeod Cormack',
      email: 'admin@nicd.ac.za',
      role: 'Organisation Admin',
      status: 'Active',
    },
  ];

  const activityLog: ActivityLogEntry[] = [
  ];

  const handleSaveProject = (data: { title: string; description: string }) => {
  };

  const handleSavePolicy = (policy: SharingPolicy) => {
  };

  const handleMembersInvited = () => {
    setShowToast(true);
    setTimeout(() => setShowToast(false), 5000);
  };

  return (
    <div className="min-h-screen bg-neutral-50">
      <div className="px-6 py-6">
      <Toast 
        message="Invitations sent successfully." 
        show={showToast} 
        onClose={() => setShowToast(false)} 
      />
        
      <ProjectSettingsPanel
        project={project}
        members={members}
        activityLog={activityLog}
        onSaveProject={handleSaveProject}
        onSavePolicy={handleSavePolicy}
        onMembersInvited={handleMembersInvited}
      />
    </div>
  </div>
  );
}