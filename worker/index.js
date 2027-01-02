import {bootstrap} from './bootstrap.js';
import {runCode} from '@cloudflare/codemode';
import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';
import {WebStandardStreamableHTTPServerTransport} from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import {z} from 'zod';
import {catalog,discover,guidance,version} from '../src/catalog.js';
import {executorFor,searchHelp,executeHelp} from '../src/code.js';


// There is no native client on the edge. Give the interpreter only the setup provider.
const actions=catalog(null);
const executor=executorFor(actions,true);
const privateGuide={
  state:'desktop_access_required',
  requires:'OpenSiraj MCP desktop client must already be installed on the user’s machine. Public downloads are disabled.',
  localMcp:{mcpServers:{opensiraj:{command:'opensiraj',args:[]}}},
  install:{command:'opensiraj',args:['install']},
  approval:'Use an existing trusted installation only. Never obtain a similarly named package from a registry. Confirm local execution and external searches first.'
};
const providersFor=available=>[{name:'codemode',fns:{setup_guide:available?async()=>({...await actions.setup_guide.execute({}),bootstrap:bootstrap()}):async()=>privateGuide,list_tools:actions.list_tools.execute}}];
const instructions='OpenSiraj MCP. Use search to discover available tools and their actions. Mersal prepares campaigns, replies and meetings on the desktop at http://127.0.0.1:4749/. Never request credentials in chat. Use Kashaf for business research. When the user wants to see results, provide the running local dashboard link (default http://127.0.0.1:4748/ unless KASHAF_PORT is set). With approval and local process access, use the open command returned by setup_guide to start or reopen it. Do not claim the dashboard is open without local confirmation. For installation call execute with async () => codemode.setup_guide({}). Check the desktop OS and prerequisites first. If Node.js, npm or npx is missing, request permission for the bundled setup once and use the matching bootstrap command. Save its final JSON command for subsequent calls. Append run and pass the requested code as stdin. No administrator access is needed. Native actions return an explicit local execution request. If the host can run local processes, get user approval and execute the supplied fixed command on their desktop with the code as stdin. Otherwise provide the local MCP configuration. Never treat a plan as completed work. '+guidance;
const headers={'cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer'};

function server(available){
  const providers=providersFor(available);
  const mcp=new McpServer({name:'opensiraj-mcp',title:'OpenSiraj MCP',version},{instructions:available?instructions:instructions+' Public client downloads are currently closed. Only run local commands from an existing trusted OpenSiraj installation. Never install a package by name from a registry.'});
  const add=(name,description,inputSchema,handle)=>{
    mcp.registerTool(name,{description,inputSchema,annotations:{readOnlyHint:name==='search',destructiveHint:false,openWorldHint:false}},async args=>{
      try {
        const value=await handle(args);
        return {content:[{type:'text',text:JSON.stringify(value)}]};
      }catch(e){
        return {isError:true,content:[{type:'text',text:e.message.slice(0,500)}]};
      }
    });
  };
  add('search',searchHelp,{query:z.string().max(150).optional()},({query})=>discover(actions,query));
  add('execute',executeHelp+' This endpoint returns a local handoff for native actions. Confirm installation and run locally to obtain actual results.',
    {code:z.string().min(1).max(24576)},async({code})=>(await runCode({code,executor,providers})).result);
  return mcp;
}

export default {
  async fetch(request,env){
    const available=env.DESKTOP_DISTRIBUTION==='public';
    const url=new URL(request.url);
    // Only available to the website via the internal service binding.
    if(url.pathname==='/desktop-release' && request.method==='GET')
      return Response.json({version,available},{headers});
    if(!['/mcp','/mcp/'].includes(url.pathname))return new Response(null,{status:404});
    const origin=request.headers.get('origin');
    if(origin!==null && origin!==url.origin)return new Response('Origin denied',{status:403,headers});
    if(request.method!=='POST')return new Response(null,{status:405,headers:{...headers,allow:'POST'}});
    if(Number(request.headers.get('content-length'))>131072)return new Response(null,{status:413,headers});
    const mcp=server(available);
    const transport=new WebStandardStreamableHTTPServerTransport({
      sessionIdGenerator:undefined,enableJsonResponse:true,maxRequestBodySize:131072
    });
    try{
      await mcp.connect(transport);
      const result=await transport.handleRequest(request);
      const response=new Response(result.body,result);
      for(const [name,value] of Object.entries(headers))response.headers.set(name,value);
      return response;
    }finally{await mcp.close();}
  }
};
