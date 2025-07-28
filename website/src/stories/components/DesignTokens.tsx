import { Button } from '@/components/ui/button'
import React, { useState } from 'react'
import tokenJSON from '../../constants/tokens.generated.json'
import { Copy } from 'lucide-react'
import { Input } from '@/components/ui/input'

const sections = [
  {
    title: 'Typography',
    groups: [{ title: null, group: 'typography' }]
  },
  {
    title: 'shadcn',
    groups: [
      { title: 'Light', group: 'shadcn-light' },
      { title: 'Dark', group: 'shadcn-dark' }
    ]
  },
  {
    title: 'Colours',
    groups: [
      { title: 'Tailwind', group: 'colors-tailwind' },
      { title: 'Custom', group: 'colors' }
    ]
  },
  {
    title: 'Primitives',
    groups: [
      { title: 'Tailwind', group: 'primitives-tailwind' },
      { title: 'Custom', group: 'primitives' }
    ]
  }
]

export function DesignTokens() {
  const [filter, setFilter] = useState('')

  const filteredTokens = tokenJSON.filter(token =>
    token.variableName.toLowerCase().includes(filter.toLowerCase()) ||
    token.type.toLowerCase().includes(filter.toLowerCase())
  )

  const getGroupTokens = (groupName) => filteredTokens.filter(token => token.group === groupName)


  const renderValue = (token) => {
    if (token.type.toLowerCase() === 'color') {
      return (
        <div className="flex items-center">
          <div
            style={{ backgroundColor: token.resolvedValue, width: '24px', height: '24px' }}
            className="border border-gray-300"
          ></div>
          <span className="ml-2">&nbsp;{token.resolvedValue}</span>
        </div>
      )
    }
    return token.resolvedValue
  }

  const renderTable = (tokens) => (
    <table style={{width: '100%'}}>
      <thead>
        <tr>
          <th width="240">Name</th>
          <th>Type</th>
          <th width="60%">Value</th>
          <th width="50"></th>
        </tr>
      </thead>
      <tbody>
        {tokens.map((token, index) => (
          <tr key={index}>
            <td><b>{token.variableName}</b></td>
            <td>{token.type.toLowerCase()}</td>
            <td>{renderValue(token)}</td>
            <td>
              <Button
                variant="ghost"
                title="Copy to clipboard"
                onClick={() => navigator.clipboard.writeText(`var(--${token.variableName})`)}
              >
                <Copy />
              </Button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )

  return (
    // <div className="max-h-[80vh] overflow-y-auto">
    <div className="">
      <div className="sticky top-0 bg-white z-20 pt-4 pb-4">
        <Input
          placeholder="Filter by name"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
      </div>
      {sections.map((section, index) => {
        const sectionTokens = section.groups
          .map(g => getGroupTokens(g.group))
          .filter(tokens => tokens.length > 0)

        if (sectionTokens.length === 0) return null

        return (
          <div key={index}>
            <h2 className="bg-white z-10 py-2 text-2xl">{section.title}</h2>
            {section.groups.map((sub, subIndex) => {
              const subTokens = getGroupTokens(sub.group)
              if (subTokens.length === 0) return null
              return (
                <div key={subIndex}>
                  {sub.title && <h3 className="bg-white z-9 py-1 text-xl">{sub.title}</h3>}
                  {renderTable(subTokens)}
                </div>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}
