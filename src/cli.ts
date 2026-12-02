#!/usr/bin/env node
import { formatFile, formatFiles, formatText, quality, scanFiles } from './engine.js';
import { languages } from './languages.js';
import { startServer } from './server.js';

const args=process.argv.slice(2); const command=args[0]??'help'; const json=args.includes('--json');
const option=(name:string)=>{const i=args.indexOf(name);return i>=0?args[i+1]:undefined;};
function output(value:unknown):void { if(json) console.log(JSON.stringify(value,null,2)); else console.log(typeof value==='string'?value:JSON.stringify(value,null,2)); }
async function main():Promise<void> {
  if(command==='mcp') return startServer();
  if(command==='languages'){output(languages);return;}
  if(command==='doctor'){output({node:process.version,platform:process.platform,note:'Run polish doctor --json. Formatter availability is checked per operation.'});return;}
  if(command==='format'||command==='check'||command==='lint'||command==='analyze'){
    const positional=args.slice(1).filter(x=>!x.startsWith('--')&&x!==option('--exclude'));
    const target=positional[0]??'.';
    if(command==='lint'){output({status:'unsupported',reason:'Lint adapters are listed but lint dispatch is not implemented.'});process.exitCode=2;return;}
    const info=await (await import('node:fs/promises')).stat(target);
    if(command==='analyze'){const files=info.isDirectory()?await scanFiles(target):[target];output(await Promise.all(files.map(f=>quality(f))));return;}
    const files=info.isDirectory()?await scanFiles(target,option('--exclude')?[option('--exclude')!]:[]):[target];
    if(command==='check'){const results=await formatFiles(files,{dryRun:true});output(results);if(results.some(x=>x.changed||x.status==='error'))process.exitCode=1;return;}
    const results=await formatFiles(files,{dryRun:args.includes('--dry-run'),backup:args.includes('--backup')});output(results);if(results.some(x=>x.status==='error'))process.exitCode=1;return;
  }
  if(command==='format-text') { const file=option('--file');if(!file)throw new Error('Usage: polish format-text --file example.ts < source.ts');const source=await new Promise<string>(resolve=>{let text='';process.stdin.setEncoding('utf8');process.stdin.on('data',c=>text+=c);process.stdin.on('end',()=>resolve(text));});output(await formatText(source,file));return; }
  if(command==='setup'){output('Polish is ready for local use. Global agent configuration changes are not performed by this command in this release.');return;}
  if(command==='config'){const {projectRules}=await import('./engine.js');output(await projectRules(process.cwd()));return;}
  if(command==='restore'){output({status:'unsupported',reason:'Backup listing is available through MCP; automated restore selection is not implemented.'});process.exitCode=2;return;}
  output('Polish — local code formatting infrastructure\n\nCommands: mcp, format <path>, check <path>, analyze <path>, lint <path>, format-text --file <name>, languages, doctor, config, setup\nOptions: --dry-run, --backup, --json');
}
main().catch(error=>{console.error(error instanceof Error?error.message:String(error));process.exitCode=1;});
