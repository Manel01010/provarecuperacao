import { DatabaseSync } from 'node:sqlite';
import { createServer } from 'node:http';
import { mkdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { dirname, resolve, extname, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const base = fileURLToPath(new URL('../', import.meta.url));
class InputError extends Error { constructor(message,status=400){super(message);this.status=status;} }
const fail=(message,status)=>{throw new InputError(message,status);};
const text=(v,label)=>{if(typeof v!=='string'||!v.trim()||v.trim().length>120)fail(`${label}: informe de 1 a 120 caracteres.`);return v.trim();};
const integer=(v,label,min=0)=>{if(typeof v!=='number'||!Number.isSafeInteger(v)||v<min||v>1000000)fail(`${label}: informe um número inteiro entre ${min} e 1.000.000.`);return v;};
const price=v=>{if(typeof v!=='number'||!Number.isFinite(v)||v<=0||v>1000000||Math.abs(v*100-Math.round(v*100))>0.00001)fail('Preço: informe um valor positivo com até duas casas decimais.');return v;};
const money=(p,q)=>Math.round(p*100)*q/100;
export function createApp(dbPath=resolve(base,'data','loja.sqlite')){
  if(dbPath!==':memory:')mkdirSync(dirname(dbPath),{recursive:true});
  const db=new DatabaseSync(dbPath);db.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'));db.exec('PRAGMA busy_timeout = 5000');
  const get=(sql,...p)=>db.prepare(sql).get(...p), all=(sql,...p)=>db.prepare(sql).all(...p), run=(sql,...p)=>db.prepare(sql).run(...p);
  const doce=id=>get('SELECT * FROM doces WHERE id=?',id)||fail('Doce não encontrado.',404);
  const venda=id=>get('SELECT * FROM vendas_doces WHERE id=?',id)||fail('Venda não encontrada.',404);
  const tx=fn=>{db.exec('BEGIN IMMEDIATE');try{const result=fn();db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}};
  const produto=b=>[text(b.nome,'Nome'),text(b.sabor,'Sabor'),price(b.preco),integer(b.estoque,'Estoque')];
  const camposVenda=b=>[integer(b.doce_id,'Doce',1),text(b.nome_cliente,'Cliente'),integer(b.quantidade,'Quantidade',1)];
  const vendasSql='SELECT v.*, d.nome AS doce_nome, d.sabor AS doce_sabor FROM vendas_doces v JOIN doces d ON d.id=v.doce_id';
  const json=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
  const body=async req=>{let s='';for await(const chunk of req){s+=chunk;if(s.length>100000)fail('Pedido muito grande.',413);}try{const data=JSON.parse(s);if(!data||typeof data!=='object'||Array.isArray(data))throw Error();return data;}catch{fail('JSON inválido.');}};
  const server=createServer(async(req,res)=>{
    try{
      const url=new URL(req.url??'/', 'http://localhost');const path=url.pathname;const method=req.method;
      if(path==='/api/health'&&method==='GET')return json(res,200,{ok:true});
      if(path==='/api/doces'&&method==='GET'){
        const q=(url.searchParams.get('busca')??'').trim().toLocaleLowerCase('pt-BR');const rows=all('SELECT * FROM doces ORDER BY id DESC');return json(res,200,rows.filter(d=>!q||`${d.nome} ${d.sabor}`.toLocaleLowerCase('pt-BR').includes(q)));
      }
      if(path==='/api/vendas'&&method==='GET')return json(res,200,all(vendasSql+' ORDER BY v.id DESC'));
      if(path==='/api/resumo'&&method==='GET')return json(res,200,{...get('SELECT count(*) AS produtos, coalesce(sum(estoque),0) AS estoque FROM doces'),...get('SELECT count(*) AS vendas, coalesce(sum(quantidade),0) AS caixas_vendidas, round(coalesce(sum(valor_total),0),2) AS total_vendido FROM vendas_doces')});
      if(path==='/api/doces'&&method==='POST'){const b=await body(req);const r=run('INSERT INTO doces(nome,sabor,preco,estoque) VALUES (?,?,?,?)',...produto(b));return json(res,201,doce(Number(r.lastInsertRowid)));}
      const dm=path.match(/^\/api\/doces\/(\d+)$/);
      if(dm){const id=Number(dm[1]);doce(id);if(method==='PUT'){const b=await body(req);run('UPDATE doces SET nome=?,sabor=?,preco=?,estoque=? WHERE id=?',...produto(b),id);return json(res,200,doce(id));}if(method==='DELETE'){if(get('SELECT id FROM vendas_doces WHERE doce_id=? LIMIT 1',id))fail('Este doce possui vendas. Exclua ou altere as vendas vinculadas antes de excluir o doce.',409);run('DELETE FROM doces WHERE id=?',id);return json(res,200,{ok:true});}}
      if(path==='/api/vendas'&&method==='POST'){const b=await body(req);const result=tx(()=>{const [id,cliente,q]=camposVenda(b);const d=doce(id);if(q>d.estoque)fail(`Estoque insuficiente: apenas ${d.estoque} caixa(s) disponível(is).`,409);const r=run('INSERT INTO vendas_doces(doce_id,nome_cliente,quantidade,valor_total) VALUES (?,?,?,?)',id,cliente,q,money(d.preco,q));run('UPDATE doces SET estoque=estoque-? WHERE id=?',q,id);return venda(Number(r.lastInsertRowid));});return json(res,201,result);}
      const vm=path.match(/^\/api\/vendas\/(\d+)$/);
      if(vm){const id=Number(vm[1]);if(method==='PUT'){const b=await body(req);const result=tx(()=>{const old=venda(id);const [newId,cliente,q]=camposVenda(b);run('UPDATE doces SET estoque=estoque+? WHERE id=?',old.quantidade,old.doce_id);const d=doce(newId);if(q>d.estoque)fail(`Estoque insuficiente: apenas ${d.estoque} caixa(s) disponível(is).`,409);const total=newId===old.doce_id&&q===old.quantidade?old.valor_total:money(d.preco,q);run('UPDATE doces SET estoque=estoque-? WHERE id=?',q,newId);run('UPDATE vendas_doces SET doce_id=?,nome_cliente=?,quantidade=?,valor_total=? WHERE id=?',newId,cliente,q,total,id);return venda(id);});return json(res,200,result);}if(method==='DELETE'){tx(()=>{const old=venda(id);run('UPDATE doces SET estoque=estoque+? WHERE id=?',old.quantidade,old.doce_id);run('DELETE FROM vendas_doces WHERE id=?',id);});return json(res,200,{ok:true});}}
      if(path.startsWith('/api'))return json(res,404,{error:'Rota não encontrada.'});
      const dist=resolve(base,'dist');const target=resolve(dist,'.'+decodeURIComponent(path));if(target!==dist&&!target.startsWith(dist+sep))return json(res,403,{error:'Acesso negado.'});const file=existsSync(target)&&statSync(target).isFile()?target:resolve(dist,'index.html');if(!existsSync(file))return json(res,404,{error:'Frontend ainda não compilado. Use npm run dev ou npm run build.'});const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png'};res.writeHead(200,{'Content-Type':types[extname(file)]??'application/octet-stream'});res.end(readFileSync(file));
    }catch(e){if(!(e instanceof InputError))console.error(e);if(!res.headersSent)json(res,e instanceof InputError?e.status:500,{error:e instanceof InputError?e.message:'Erro interno. Verifique o servidor.'});else res.end();}
  });
  server.on('close',()=>db.close());return server;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){const server=createApp(process.env.DB_PATH);const port=Number(process.env.PORT??3001);server.listen(port,'127.0.0.1',()=>console.log(`API SQLite disponível em http://127.0.0.1:${port}`));}
