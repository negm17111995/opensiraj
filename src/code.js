import { parse } from 'acorn';
import { createBrowserCodeTool } from '@cloudflare/codemode/browser';

export const searchHelp='Discover OpenSiraj tools and actions, fields and limits. Use an empty query to list all actions, or keywords such as leads or export.';
export const executeHelp='Run Cloudflare Code Mode using the bounded OpenSiraj executor. Use async () => { const x = await codemode.get_search_status({id:1}); return x; } or async () => codemode.setup_guide({}). Up to 5 sequential calls. Use JSON values, const and return. Pass search_businesses.id or the .draft of a new campaign into a later read as id. Return any review request directly. No arbitrary JS, imports, network or filesystem. Use search for schemas.';

function check(ok,reason='Unsupported code. Use an async arrow and named codemode calls.'){
  if(!ok) throw Error(reason);
}
const blocked=new Set(['__proto__','prototype','constructor']);
function objectLiteral(node,depth=0){
  check(node && depth<6);
  if(node.type==='Literal'){
    check(!node.regex && !node.bigint && (node.value===null ||
      ['string','boolean'].includes(typeof node.value) || Number.isSafeInteger(node.value)));
    return node.value;
  }
  if(node.type==='ArrayExpression') return node.elements.map(x=>objectLiteral(x,depth+1));
  check(node.type==='ObjectExpression');
  const obj=Object.create(null);
  for(const p of node.properties){
    check(p.type==='Property' && !p.computed && !p.method && p.kind==='init' && !p.shorthand);
    const key=p.key.type==='Identifier'?p.key.name:p.key.value;
    check(typeof key==='string' && !blocked.has(key) && !Object.hasOwn(obj,key));
    obj[key]=objectLiteral(p.value,depth+1);
  }
  return obj;
}

// Parse the whole request, including later arguments, before allowing any side effects.
// Only generated IDs cross calls. Business text cannot become a subsequent command.
export function compile(code,actions){
  check(typeof code==='string' && code.length<=24576,'Code must fit in 24576 characters.');
  const tree=parse(code,{ecmaVersion:2022,sourceType:'module'});
  const fn=tree.body[0]?.expression;
  check(tree.body.length===1 && fn?.type==='ArrowFunctionExpression' && fn.async && !fn.params.length);
  const items=fn.body.type==='BlockStatement'?fn.body.body:[{type:'ReturnStatement',argument:fn.body}];
  check(items.length>0 && items.length<=6 && items.at(-1).type==='ReturnStatement','End with return. Use at most five calls.');
  const vars=new Map(),steps=[];
  let output;
  for(const statement of items){
    const ret=statement.type==='ReturnStatement';
    let expr=statement.argument,variable;
    if(!ret){
      check(statement.type==='VariableDeclaration' && statement.kind==='const' && statement.declarations.length===1);
      const d=statement.declarations[0];
      variable=d.id.name;
      check(d.id.type==='Identifier' && variable!=='codemode' && !blocked.has(variable) && !vars.has(variable));
      expr=d.init;
    }
    if(ret && expr?.type==='Identifier'){
      check(vars.has(expr.name));
      output=vars.get(expr.name);
      continue;
    }
    if(expr?.type==='AwaitExpression') expr=expr.argument;
    else check(ret,'Each const must await a call.');
    check(expr?.type==='CallExpression' && expr.arguments.length===1 && steps.length<5);
    const m=expr.callee;
    check(m.type==='MemberExpression' && !m.computed && m.object.type==='Identifier' && m.object.name==='codemode');
    const name=m.property.name;
    check(Object.hasOwn(actions,name),'Unknown OpenSiraj action.');
    const params=expr.arguments[0];
    check(params.type==='ObjectExpression');
    let orderFrom, draftFrom;
    const properties=params.properties.map(p=>{
      if(p.value?.type!=='MemberExpression') return p;
      const v=p.value;
      check(p.key.name==='id' && !v.computed && v.object.type==='Identifier' && !p.computed);
      const index=vars.get(v.object.name);
      if(v.property.name==='draft'){
        check(['draft_campaign','draft_direct_message','draft_reply_campaign'].includes(steps[index]?.name) &&
          ['campaign_details','campaign_recipients'].includes(name),'Use a newly saved draft only for campaign reads.');
        draftFrom=index;
        return {...p,value:{type:'Literal',value:'0'.repeat(40)}};
      }
      check(v.property.name==='id' && steps[index]?.name==='search_businesses' &&
        ['get_search_status','get_leads','find_decision_makers','export_leads'].includes(name),'Use a new search ID only for search reads.');
      orderFrom=index;
      return {...p,value:{type:'Literal',value:1}};
    });
    const args=actions[name].schema.parse(objectLiteral({...params,properties}));
    if(orderFrom!==undefined || draftFrom!==undefined)delete args.id;
    if(variable)vars.set(variable,steps.length);
    if(ret)output=steps.length;
    steps.push({name,args,orderFrom,draftFrom});
  }
  check(output!==undefined);
  check(steps.every((s,i)=>actions[s.name].mode!=='review'||(i===output && i===steps.length-1)),'Return review actions directly.');
  check(steps.filter(s=>actions[s.name].mode!=='read').length<=1,'Use one state-changing operation per execution.');
  return {steps,output};
}

export function executorFor(actions,remote=false){
  return {async execute(code,providers){
    try {
      const {steps,output}=compile(code,actions);
      const fns=providers.find(p=>p.name==='codemode').fns;
      if(remote && steps.some(s=>actions[s.name].tool!=='opensiraj')){
        const setup=await fns.setup_guide({});
        return {result:{
          state:'local_execution_required',executed:false,steps,
          ...(setup.state?{availability:setup.state}:{}),
          ...(setup.bootstrap?{missingRuntime:'If Node.js, npm or npx is missing, execute async () => codemode.setup_guide({}) and use the approved bootstrap for this desktop. Append run to the resulting local command and pass process.stdin as plain input.'}:{}),
          instruction:'Run on the user’s computer only with approval. Send stdin as plain text to the fixed process below. Never interpolate input into a shell command. If local execution is unavailable, add localMcp on the desktop. Do not report leads from this plan.',
          process:{...setup.install,args:[...setup.install.args.slice(0,-1),'run'],stdin:code},
          localMcp:setup.localMcp,requires:setup.requires,approval:setup.approval
        }};
      }
      const results=[];
      for(const {name,args,orderFrom,draftFrom} of steps){
        if(orderFrom!==undefined)args.id=results[orderFrom].id;
        if(draftFrom!==undefined)args.id=results[draftFrom].draft;
        results.push(await fns[name](actions[name].schema.parse(args)));
      }
      return {result:results[output]};
    }catch(err){return {result:null,error:err.message.slice(0,500)};}
  }};
}

// Cloudflare's portable Code Mode entry point works in Node with a custom Executor.
export function localCode(actions){
  const tool=createBrowserCodeTool({tools:actions,executor:executorFor(actions)});
  return async code=>{
    check(typeof code==='string' && code.length<=24576);
    return (await tool.execute({code})).result;
  };
}
