import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const children = ['server/index.mjs', 'node_modules/vite/bin/vite.js'].map(file => spawn(process.execPath,[file],{cwd:root,stdio:'inherit'}));
let stopped=false;
function stop(code=0){if(stopped)return;stopped=true;for(const child of children)child.kill();process.exitCode=code;}
for(const child of children){child.on('error',e=>{console.error(e);stop(1);});child.on('exit',code=>stop(code??0));}
process.on('SIGINT',()=>stop());process.on('SIGTERM',()=>stop());
