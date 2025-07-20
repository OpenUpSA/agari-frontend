import asyncio
from mcp_use import MCPClient
import json

async def main():
  client = MCPClient.from_dict({"mcpServers": {"figma": {"url": "http://127.0.0.1:3845/sse"}}})
  
  session = await client.create_session("figma")
  
  nodes = ["0:1", "21:1150", "4705:338", "4:463"]
  all = {}
  
  for node in nodes:
    vars = await session.connector.call_tool("get_variable_defs", {"nodeId": node})
    vars = json.loads(vars.content[0].text)
    for [k, v] in vars.items():
      all[k] = v
  for [k, v] in sorted(all.items(), key=lambda x: x[0]):
    print(k + '   ' + v)
  # all_vars = vars1.get('variables', []) + vars2.get('variables', [])
  # for var in sorted(all_vars, key=lambda x: x.get('name', '')):
  #   print(f"{var['name']}: {var.get('value', 'N/A')}")
  
  # await client.close_all_sessions()

if __name__ == "__main__":
  asyncio.run(main())
