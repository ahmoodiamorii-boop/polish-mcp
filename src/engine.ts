import { createHash, randomUUID } from 'node:crypto';
import { execFile as execFileCb, spawn } from 'node:child_process';
import { lstat, mkdir, readFile, realpath, rename, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { detectLanguage, languages } from './languages.js';

const execFile = promisify(execFileCb);
const ignoredDirs = new Set(['.git','node_modules','dist','build','target','vendor','.venv','__pycache__','coverage','.next','.nuxt','.cache']);
const protectedNames = /^(\.env(?:\..*)?|.*\.(?:lock|pem|key|crt|cer|p12|pfx))$/i;
const configNames = ['.editorconfig','.prettierrc','prettier.config.js','prettier.config.cjs','prettier.config.mjs','biome.json','pyproject.toml','ruff.toml','rustfmt.toml','.clang-format','.stylelintrc','.rubocop.yml'];
export interface Operation { status: 'ok'|'skipped'|'error'; file: string; language?: string; formatter?: string; changed?: boolean; reason?: string; elapsedMs: number; diff?: string }
export interface FormatOptions { dryRun?: boolean; backup?: boolean; threshold?: number; }

function hash(value: Buffer | string): string { return createHash('sha256').update(value).digest('hex'); }

async function run(command: string, args: string[], input: string, cwd: string): Promise<string> {
  const configured=Number(process.env.POLISH_TIMEOUT_MS ?? 15000);
  const timeout=Number.isFinite(configured)?Math.min(Math.max(configured,100),120000):15000;
  return await new Promise((resolve,reject)=>{
    const child=spawn(command,args,{cwd,windowsHide:true,stdio:['pipe','pipe','pipe'],shell:false});
    let stdout='';let stderr='';let settled=false;
    const timer=setTimeout(()=>child.kill(),timeout);
    const fail=(error:Error)=>{if(settled)return;settled=true;clearTimeout(timer);reject(error);};
    child.stdout.setEncoding('utf8');child.stderr.setEncoding('utf8');
    child.stdout.on('data',(chunk:string)=>{stdout+=chunk;if(stdout.length>8*1024*1024){child.kill();fail(new Error('Formatter output exceeded 8 MiB'));}});
    child.stderr.on('data',(chunk:string)=>{stderr+=chunk;if(stderr.length>1024*1024)stderr=stderr.slice(-1024*1024);});
    child.on('error',fail);
    child.on('close',(code,signal)=>{if(settled)return;settled=true;clearTimeout(timer);if(signal)return reject(new Error(`Formatter timed out or was terminated (${signal})`));if(code!==0)return reject(new Error(`Formatter exited with code ${code}: ${stderr.trim().slice(0,2000)}`));resolve(stdout);});
    child.stdin.on('error',error=>{if((error as NodeJS.ErrnoException).code!=='EPIPE')fail(error);});
    child.stdin.end(input);
  });
}

async function available(command: string, cwd: string): Promise<string | undefined> {
  let search=path.resolve(cwd);
  for(;;){
    const local=path.join(search,'node_modules','.bin',process.platform==='win32'?`${command}.cmd`:command);
    try { await stat(local); return local; } catch { /* continue at parent */ }
    const parent=path.dirname(search);if(parent===search)break;search=parent;
  }
  try {
    await execFile(process.platform === 'win32' ? 'where.exe' : 'which', [command], { windowsHide:true, timeout:2500 });
    return command;
  } catch { return undefined; }
}

function argsFor(formatter: string, file: string): string[] | undefined {
  const ext = path.extname(file);
  switch (formatter) {
    case 'prettier': return ['--stdin-filepath',file];
    case 'biome': return ['format','--stdin-file-path',file];
    case 'ruff': return ['format','--stdin-filename',file,'-'];
    case 'black': return ['--quiet','-'];
    case 'gofmt': return [];
    case 'rustfmt': return ['--emit','stdout'];
    case 'clang-format': return ['--assume-filename',file];
    case 'shfmt': return ['-ln',ext === '.bash' ? 'bash':'posix'];
    case 'sqlfluff': return ['format','--dialect','ansi','-'];
    case 'taplo': return ['format','-'];
    case 'stylua': return ['-'];
    case 'terraform': return ['fmt','-'];
    case 'zig': return ['fmt','--stdin'];
    default: return undefined;
  }
}

async function formatterFor(file: string, root: string): Promise<{name:string; command:string; args:string[]}|undefined> {
  const detected = detectLanguage(file);
  const requested = detected.language?.formatter;
  if (!requested) return undefined;
  const candidates: Array<[string,string[]]> = [];
  if (requested === 'prettier') candidates.push(['prettier',argsFor('prettier',file)!],['biome',argsFor('biome',file)!]);
  else if (requested === 'ruff') candidates.push(['ruff',argsFor('ruff',file)!],['black',argsFor('black',file)!]);
  else if (requested === 'terraform') candidates.push(['terraform',argsFor('terraform',file)!]);
  else if (requested === 'zig') candidates.push(['zig',argsFor('zig',file)!]);
  else candidates.push([requested,argsFor(requested,file) ?? []]);
  for (const [name,args] of candidates) { const command = await available(name,root); if(command) return {name,command,args}; }
  return undefined;
}

function unifiedDiff(oldText:string,newText:string,file:string):string {
  if(oldText===newText) return '';
  const before=oldText.split(/\r?\n/), after=newText.split(/\r?\n/);
  let start=0; while(start<before.length&&start<after.length&&before[start]===after[start]) start++;
  let endOld=before.length-1,endNew=after.length-1;
  while(endOld>=start&&endNew>=start&&before[endOld]===after[endNew]) { endOld--; endNew--; }
  const from=Math.max(0,start-2), toOld=Math.min(before.length,endOld+3), toNew=Math.min(after.length,endNew+3);
  return `--- a/${file}\n+++ b/${file}\n@@ -${from+1},${toOld-from} +${from+1},${toNew-from} @@\n`+before.slice(from,toOld).map(x=>`-${x}`).join('\n')+'\n'+after.slice(from,toNew).map(x=>`+${x}`).join('\n');
}

export async function formatFile(inputPath:string, options:FormatOptions={}):Promise<Operation> {
  const started=Date.now();
  try {
    const file=path.resolve(inputPath); const info=await lstat(file);
    if(info.isSymbolicLink()||!info.isFile()) return {status:'skipped',file,reason:'Only regular, non-symlink files are supported',elapsedMs:Date.now()-started};
    if(protectedNames.test(path.basename(file))) return {status:'skipped',file,reason:'Protected secret, credential, or lockfile',elapsedMs:Date.now()-started};
    if(info.size>2*1024*1024) return {status:'skipped',file,reason:'File exceeds 2 MiB safety limit',elapsedMs:Date.now()-started};
    const original=await readFile(file); if(original.includes(0)) return {status:'skipped',file,reason:'Binary content detected',elapsedMs:Date.now()-started};
    try { new TextDecoder('utf-8',{fatal:true}).decode(original); } catch { return {status:'skipped',file,reason:'Only valid UTF-8 files are supported',elapsedMs:Date.now()-started}; }
    const bom=original.subarray(0,3).equals(Buffer.from([0xef,0xbb,0xbf]));
    const encoding='utf8'; const text=original.toString(encoding); const body=bom?text.slice(1):text;
    const detected=detectLanguage(file,body);
    if(!detected.language||detected.confidence<.8||detected.ambiguous) return {status:'skipped',file,language:detected.language?.id,reason:`Uncertain language detection: ${detected.reason}`,elapsedMs:Date.now()-started};
    const root=await realpath(path.dirname(file));
    const adapter=await formatterFor(file,root);
    if(!adapter) return {status:'skipped',file,language:detected.language.id,formatter:detected.language.formatter,reason:`Formatter ${detected.language.formatter ?? '(none)'} is unavailable`,elapsedMs:Date.now()-started};
    const output=await run(adapter.command,adapter.args,body,root);
    const confirmation=await run(adapter.command,adapter.args,output,root);
    if(confirmation!==output) return {status:'error',file,language:detected.language.id,formatter:adapter.name,reason:'Formatter output was not idempotent; write cancelled',elapsedMs:Date.now()-started};
    const eol=body.includes('\r\n')?'\r\n':'\n';
    let normalized=output.replace(/\r?\n/g,eol).replace(/(?:\r?\n)*$/,eol);
    if(bom) normalized='\ufeff'+normalized;
    const changed=normalized!==text;
    if(changed&&!options.dryRun) {
      const current=await readFile(file);
      if(hash(current)!==hash(original)) return {status:'error',file,language:detected.language.id,formatter:adapter.name,changed:false,reason:'File changed during formatting; write cancelled',elapsedMs:Date.now()-started};
      if(options.backup) {
        const backupDir=path.join(path.dirname(file),'.polish-backups'); await mkdir(backupDir,{recursive:true});
        const backupPath=path.join(backupDir,`${path.basename(file)}.${Date.now()}.${randomUUID()}.bak`); await writeFile(backupPath,original,{flag:'wx'});
      }
      const temp=`${file}.${randomUUID()}.polish-tmp`;
      try { await writeFile(temp,normalized,{flag:'wx',mode:info.mode}); await rename(temp,file); }
      catch(error) { try { await import('node:fs/promises').then(fs=>fs.unlink(temp)); } catch {} throw error; }
    }
    return {status:'ok',file,language:detected.language.id,formatter:adapter.name,changed,reason:changed&&options.dryRun?'Formatting changes available':undefined,diff:changed?unifiedDiff(text,normalized,path.basename(file)):undefined,elapsedMs:Date.now()-started};
  } catch(error) { return {status:'error',file:path.resolve(inputPath),reason:error instanceof Error?error.message:String(error),elapsedMs:Date.now()-started}; }
}

export async function scanFiles(rootInput:string,exclusions:string[]=[]):Promise<string[]> {
  const root=await realpath(path.resolve(rootInput)); const files:string[]=[]; const excluded=new Set([...ignoredDirs,...exclusions]);
  async function walk(dir:string):Promise<void> {
    const entries=await import('node:fs/promises').then(fs=>fs.readdir(dir,{withFileTypes:true}));
    for(const entry of entries) {
      if(entry.name.startsWith('.')&&entry.name!=='.github') continue;
      if(entry.isDirectory()&&excluded.has(entry.name)) continue;
      const full=path.join(dir,entry.name);
      if(entry.isSymbolicLink()) continue;
      if(entry.isDirectory()) await walk(full);
      else if(entry.isFile()&&!protectedNames.test(entry.name)&&detectLanguage(full).language) files.push(full);
    }
  }
  await walk(root); return files;
}

export async function formatFiles(files:string[],options:FormatOptions={}):Promise<Operation[]> {
  const out:Operation[]=[]; for(const file of files) out.push(await formatFile(file,options)); return out;
}

export async function formatText(source:string, virtualPath:string, cwdInput=process.cwd()):Promise<{status:'ok'|'error'|'unsupported';formatted?:string;language?:string;formatter?:string;reason?:string;elapsedMs:number}> {
  const started=Date.now();
  try {
    if(Buffer.byteLength(source,'utf8')>2*1024*1024) return {status:'error',reason:'Source exceeds 2 MiB safety limit',elapsedMs:Date.now()-started};
    const file=path.resolve(cwdInput,virtualPath); const detected=detectLanguage(file,source);
    if(!detected.language||detected.ambiguous||detected.confidence<.8) return {status:'unsupported',language:detected.language?.id,reason:`Uncertain language detection: ${detected.reason}`,elapsedMs:Date.now()-started};
    const root=await realpath(path.resolve(cwdInput)); const adapter=await formatterFor(file,root);
    if(!adapter) return {status:'unsupported',language:detected.language.id,reason:`Formatter ${detected.language.formatter ?? '(none)'} is unavailable`,elapsedMs:Date.now()-started};
    const formatted=await run(adapter.command,adapter.args,source,root);
    if(await run(adapter.command,adapter.args,formatted,root)!==formatted) return {status:'error',language:detected.language.id,formatter:adapter.name,reason:'Formatter output was not idempotent',elapsedMs:Date.now()-started};
    return {status:'ok',language:detected.language.id,formatter:adapter.name,formatted,elapsedMs:Date.now()-started};
  } catch(error) { return {status:'error',reason:error instanceof Error?error.message:String(error),elapsedMs:Date.now()-started}; }
}

export async function quality(file:string,threshold=120):Promise<{file:string;language?:string;lines:number;longLines:number[];maxLineLength:number;nestingWarnings:number[];confidence:string}> {
  const content=await readFile(file,'utf8'); const lines=content.split(/\r?\n/); let depth=0; const nestingWarnings:number[]=[];
  lines.forEach((line,index)=>{ const opens=(line.match(/[({[]/g)||[]).length, closes=(line.match(/[)}\]]/g)||[]).length; depth=Math.max(0,depth+opens-closes); if(depth>=6) nestingWarnings.push(index+1); });
  const lengths=lines.map((x,i)=>x.length>threshold?i+1:0).filter(Boolean);
  return {file,language:detectLanguage(file,content).language?.id,lines:lines.length,longLines:lengths,maxLineLength:Math.max(0,...lines.map(x=>x.length)),nestingWarnings,confidence:'Line length is deterministic. Bracket nesting is a lexical heuristic and can miscount strings and comments.'};
}

export async function projectRules(rootInput:string):Promise<{root:string;configs:string[];precedence:string[]}> {
  const root=await realpath(path.resolve(rootInput)); const configs:string[]=[];
  for(const name of configNames) try { await stat(path.join(root,name)); configs.push(name); } catch {}
  return {root,configs,precedence:['operation options','project formatter configuration','repository .polish.json','user configuration','language defaults']};
}

export { languages };
