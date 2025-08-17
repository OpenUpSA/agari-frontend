import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { EmptyState } from '@/components/custom/EmptyState'

// Temporary local types; will be replaced by types from API layer
export type OrgMember = {
  id: string
  name: string
  email: string
  role: 'Owner' | 'Admin' | 'Member'
}

export interface OrganizationMembersTableProps {
  members?: OrgMember[]
  onInviteClick?: () => void
  onRoleChange?: (memberId: string, role: OrgMember['role']) => void
  onRemove?: (memberId: string) => void
}

export function OrganizationMembersTable({
  members = [],
  onInviteClick,
  onRoleChange,
  onRemove
}: OrganizationMembersTableProps) {
  const [q, setQ] = React.useState('')
  const filtered = React.useMemo(() => {
    const term = q.trim().toLowerCase()
    if (!term) return members
    return members.filter(m =>
      [m.name, m.email, m.role].some(v => String(v).toLowerCase().includes(term))
    )
  }, [q, members])

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex-1">
          <Input
            placeholder="Search members..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="max-w-md"
          />
        </div>
        <div>
          <Button className="bg-[#348f41] hover:bg-[#2a7334] text-white" onClick={onInviteClick}>
            Invite members
          </Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No members"
          description="There are no members to show yet."
          action={<Button onClick={onInviteClick}>Invite members</Button>}
        />
      ) : (
        <div className="overflow-x-auto rounded-md border border-gray-200 dark:border-gray-800">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">
            <thead className="bg-gray-50 dark:bg-slate-900/50">
              <tr>
                <Th>Name</Th>
                <Th>Email</Th>
                <Th>Role</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800 bg-white dark:bg-slate-900">
              {filtered.map((m) => (
                <tr key={m.id}>
                  <Td>
                    <div className="font-medium text-gray-900 dark:text-gray-50">{m.name}</div>
                  </Td>
                  <Td>
                    <div className="text-gray-600 dark:text-gray-300">{m.email}</div>
                  </Td>
                  <Td>
                    <Select
                      value={m.role}
                      onValueChange={(v) => onRoleChange?.(m.id, v as OrgMember['role'])}
                    >
                      <SelectTrigger className="w-[140px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Owner">Owner</SelectItem>
                        <SelectItem value="Admin">Admin</SelectItem>
                        <SelectItem value="Member">Member</SelectItem>
                      </SelectContent>
                    </Select>
                  </Td>
                  <Td className="text-right">
                    <Button variant="outline" onClick={() => onRemove?.(m.id)}>
                      Remove
                    </Button>
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="text-xs text-gray-500 dark:text-gray-400">
        TODO: Wire to mock-service (GET /org/members, PATCH /org/members/:id/role, DELETE /org/members/:id).
      </div>
    </div>
  )
}

function Th({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <th
      scope="col"
      className={`px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-300 ${className}`}
    >
      {children}
    </th>
  )
}

function Td({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <td className={`px-4 py-3 align-middle ${className}`}>{children}</td>
}