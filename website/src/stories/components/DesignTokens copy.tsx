import { Button } from '@/components/ui/button'
import tokenJSON from '../../constants/tokens.generated.json'
import { Copy } from 'lucide-react'

console.log(tokenJSON)

const tokens = tokenJSON.map(token => (
  <tr>
    <td>{token.group}</td>
    <td>{token.variableName}</td>
    <td>{token.type.toLowerCase()}</td>
    <td>{token.resolvedValue}</td>
    <td><Button variant={"ghost"}><Copy/></Button></td>

  </tr>
))

export function DesignTokens() {
  return (
    <>
      <table>
      <thead>
        <tr>
          <th>Group</th><th>Name</th><th>Type</th><th>Value</th><th></th>
        </tr>
      </thead>
      <tbody>
        {tokens}
      </tbody>
      </table>
    </>
  )
}