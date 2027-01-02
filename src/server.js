#!/usr/bin/env node
import {mersal} from './mersal.js';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { local } from './sdk.js';
import { catalog, discover, guidance, version } from './catalog.js';
import { localCode, searchHelp, executeHelp } from './code.js';

const app=new McpServer({name:'opensiraj-mcp',title:'OpenSiraj MCP',version},{instructions:guidance});
const actions=catalog(await local(),mersal);
const run=localCode(actions);
function tool(name,description,inputSchema,handler,mode='read'){
  app.registerTool(name,{description,inputSchema,annotations:{
    readOnlyHint:mode==='read',destructiveHint:mode==='destructive'||name==='execute',openWorldHint:mode!=='read'
  }},async args=>{
    try {
      const response=await handler(args);
      const text=typeof response==='string'?response:JSON.stringify(response);
      return {content:[{type:'text',text}]};
    }catch(err){
      return {isError:true,content:[{type:'text',text:String(err.message).slice(0,500)}]};
    }
  });
}
tool('search',searchHelp,{query:z.string().max(150).optional()},x=>discover(actions,x.query));
tool('execute',executeHelp,{code:z.string().min(1).max(24576)},x=>run(x.code),'search');
// Preserve existing configurations and clients that call individual tools.
if(process.argv[1]?.endsWith('server.js') || process.env.KASHAF_CLASSIC==='1'){
  for(const [name,a] of Object.entries(actions)){
    if(a.tool!=='opensiraj')tool(name,a.description,a.schema,a.execute,a.mode);
  }
}
await app.connect(new StdioServerTransport());
