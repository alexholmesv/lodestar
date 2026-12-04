import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';

const source=readFileSync(new URL('../client/local-workspace-sync.js',import.meta.url),'utf8');

function fixture(){
 const initial={recruiters:[],jobs:[{id:'one',stage:'Saved'}],variants:[],packs:[]};
 const elements=new Map();
 const storage=new Map();
 const calls=[];
 let revision=0;
 let workspace=null;
 let rejectWrites=false;
 const context=createContext({
  localWorkspaceKey:'test',state:initial,customPreview:false,hostedDemo:true,
  $:id=>{if(!elements.has(id))elements.set(id,{});return elements.get(id);},
  uid:()=> 'window-a', AbortSignal, resetPack(){},render(){},renderSearchProfile(){},
  renderPriorityResults(){},renderWorkspaceStatus(){},
  readWorkspace:()=>initial,
  workspaceDiskWriter:null,workspaceStorageMessage:null,
  localStorage:{getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value),
   removeItem:key=>storage.delete(key)},
  fetch:async (url,options)=>{
   if(!options.method)return {ok:true,json:async()=>({revision,workspace})};
   const data=JSON.parse(options.body);
   calls.push(data);
   if(rejectWrites||data.revision!==revision)return {status:409,ok:false};
   workspace=data.workspace;
   revision++;
   return {ok:true,json:async()=>({revision})};
  }
 });
 runInContext(source,context);
 return {context,calls,storage,forceConflict:()=>{rejectWrites=true;}};
}

test('migrates browser data into an empty database and serializes subsequent saves',async ()=>{
 const {context,calls,storage}=fixture();
 await context.connectLocalWorkspace();
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(calls[0].revision,0);
 assert.equal(calls[0].workspace.jobs[0].id,'one');
 context.workspaceDiskWriter({...context.state,jobs:[{id:'one',stage:'Drafting'}]});
 context.workspaceDiskWriter({...context.state,jobs:[{id:'one',stage:'Interview'}]});
 await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(calls.map(call=>call.revision),[0,1,2]);
 assert.equal(calls.at(-1).workspace.jobs[0].stage,'Interview');
 assert.match(context.workspaceStorageMessage,/Saved to local database/);
 assert.equal(storage.size,0);
});

test('a stale write keeps the pending workspace and blocks a restore over the newer copy',async ()=>{
 const {context,storage,forceConflict}=fixture();
 await context.connectLocalWorkspace();
 await new Promise(resolve=>setImmediate(resolve));
 forceConflict();
 const pending={...context.state,jobs:[{id:'one',stage:'Interview'}]};
 context.workspaceDiskWriter(pending);
 await new Promise(resolve=>setImmediate(resolve));
 assert.match(context.workspaceStorageMessage,/newer copy is on disk/);
 assert.equal(JSON.parse(storage.get('test:pending-sqlite')).workspace.jobs[0].stage,'Interview');
 assert.equal(await context.restoreDiskWorkspace({...pending,jobs:[]}),false);
});
