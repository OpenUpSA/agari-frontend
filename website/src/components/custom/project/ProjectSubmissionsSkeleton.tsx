import * as React from 'react'
import { ChevronRight } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

export const ProjectSubmissionsSkeleton: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* Breadcrumb skeleton */}
      <nav className="flex items-center space-x-2 text-sm">
        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-16"></div>
        <ChevronRight className="h-4 w-4 text-gray-300 dark:text-gray-600" />
        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-24"></div>
        <ChevronRight className="h-4 w-4 text-gray-300 dark:text-gray-600" />
        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-32"></div>
      </nav>

      {/* Header section skeleton */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
        <div className="flex-1">
          {/* Title */}
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-80 mb-2"></div>
          
          {/* Submission ID */}
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-48 mb-4"></div>
          
          {/* Metadata row */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            {/* Status badge */}
            <div className="h-7 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse w-20"></div>
            {/* Records count */}
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-24"></div>
            {/* Created date */}
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-40"></div>
          </div>
        </div>
        
        {/* Action buttons */}
        <div className="flex items-center gap-2">
          <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-48"></div>
          <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-24"></div>
          <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-20"></div>
        </div>
      </div>

      {/* Tabs content skeleton */}
      <Card>
        <div className="px-6 pt-4">
          {/* Tabs skeleton */}
          <div className="flex space-x-1 bg-gray-100 dark:bg-gray-800 rounded-lg p-1 w-fit mb-6">
            <div className="h-9 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-40"></div>
            <div className="h-9 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-44"></div>
            <div className="h-9 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-24"></div>
          </div>
        </div>

        {/* Tab content skeleton */}
        <div className="px-6 pb-6">
          {/* Table skeleton */}
          <div className="rounded-lg border border-gray-200 dark:border-gray-700">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[15%]">
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-16"></div>
                  </TableHead>
                  <TableHead className="w-[15%]">
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-20"></div>
                  </TableHead>
                  <TableHead className="w-[15%]">
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-18"></div>
                  </TableHead>
                  <TableHead className="w-[20%]">
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-24"></div>
                  </TableHead>
                  <TableHead className="w-[35%]">
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-28"></div>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {Array.from({ length: 5 }, (_, i) => (
                  <TableRow key={i}>
                    <TableCell>
                      <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-12"></div>
                    </TableCell>
                    <TableCell>
                      <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-16"></div>
                    </TableCell>
                    <TableCell>
                      <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-14"></div>
                    </TableCell>
                    <TableCell>
                      <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-20"></div>
                    </TableCell>
                    <TableCell>
                      <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-32"></div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      </Card>
      
      {/* Activity Log skeleton */}
      <Card>
        <CardHeader>
          <div className="space-y-2">
            <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-32"></div>
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-80"></div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="flex space-x-3">
                {/* Avatar skeleton */}
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 bg-gray-200 dark:bg-gray-700 rounded-full animate-pulse"></div>
                </div>
                {/* Activity content skeleton */}
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-64"></div>
                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-48"></div>
                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-32"></div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
