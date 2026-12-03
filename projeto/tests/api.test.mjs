import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { createApp } from '../server/index.mjs';
async function start(path){const s=createApp(path);s.listen(0,'127.0.0.1');await once(s,'listening');const base=`http://127.0.0.1:${s.address().port}/api/`;return {s,call:async(p,m='GET',b)=>{const r=await fetch(base+p,{method:m,headers:{'Content-Type':'application/json'},body:b===undefined?undefined:JSON.stringify(b)});return {status:r.status,data:await r.json()};}};}
async function close(s){await new Promise((resolve,reject)=>s.close(e=>e?reject(e):resolve()));}
test('CRUD, FK, busca, cálculos, rollback, edição, exclusão e persistência SQLite',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'doces-test-'));let app;const path=join(dir,'loja.sqlite');
 try{app=await start(path);let {call}=app;const a={nome:'Trufa',sabor:'Chocolate',preco:12.5,estoque:10};const b={nome:'Bala',sabor:'Morango',preco:4.75,estoque:5};
 assert.deepEqual((await call('doces')).data,[]);assert.equal((await call('doces','POST',{...a,estoque:-1})).status,400);assert.equal((await call('doces','POST',{...a,preco:1.234})).status,400);
 let r=await call('doces','POST',a);assert.equal(r.status,201);const id=r.data.id;r=await call('doces','POST',b);const id2=r.data.id;
 assert.equal((await call('doces?busca=CHOCOLATE')).data[0].id,id);assert.equal((await call('doces?busca=abacaxi')).data.length,0);assert.equal((await call(`doces/${id}`,'PUT',{...a,nome:'Trufa especial'})).data.nome,'Trufa especial');
 const venda={doce_id:id,nome_cliente:'Cliente teste',quantidade:3};assert.equal((await call('vendas','POST',{...venda,quantidade:11})).status,409);assert.equal((await call('vendas','POST',{...venda,quantidade:0})).status,400);assert.equal((await call('vendas','POST',{...venda,doce_id:9999})).status,404);
 r=await call('vendas','POST',venda);assert.equal(r.status,201);assert.equal(r.data.valor_total,37.5);const vid=r.data.id;const estoque=async i=>(await call('doces')).data.find(x=>x.id===i).estoque;assert.equal(await estoque(id),7);assert.equal((await call('resumo')).data.total_vendido,37.5);
 assert.equal((await call(`doces/${id}`,'DELETE')).status,409);assert.equal((await call(`vendas/${vid}`,'PUT',{...venda,quantidade:11})).status,409);assert.equal(await estoque(id),7);
 assert.equal((await call(`vendas/${vid}`,'PUT',{...venda,quantidade:4})).data.valor_total,50);assert.equal(await estoque(id),6);
 assert.equal((await call(`vendas/${vid}`,'PUT',{...venda,doce_id:id2,quantidade:2})).data.valor_total,9.5);assert.equal(await estoque(id),10);assert.equal(await estoque(id2),3);
 await close(app.s);app=await start(path);call=app.call;assert.equal((await call('vendas')).data[0].valor_total,9.5);assert.equal(await estoque(id2),3);
 assert.equal((await call(`vendas/${vid}`,'DELETE')).status,200);assert.equal(await estoque(id2),5);assert.equal((await call(`doces/${id2}`,'DELETE')).status,200);assert.equal((await call('resumo')).data.total_vendido,0);assert.equal((await call('vendas')).data.length,0);
 }finally{if(app?.s.listening)await close(app.s);rmSync(dir,{recursive:true,force:true});}
});
