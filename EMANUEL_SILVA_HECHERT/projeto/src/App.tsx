import React from 'react';

type Doce = { id: number; nome: string; sabor: string; preco: number; estoque: number };
type Venda = { id: number; doce_id: number; nome_cliente: string; quantidade: number; valor_total: number; doce_nome: string; doce_sabor: string };
type Resumo = { produtos: number; estoque: number; vendas: number; caixas_vendidas: number; total_vendido: number };
type DoceForm = { nome: string; sabor: string; preco: string; estoque: string };
type VendaForm = { doce_id: string; nome_cliente: string; quantidade: string };
type State = { tab: 'doces' | 'vendas'; doces: Doce[]; vendas: Venda[]; resumo: Resumo; busca: string; doceForm: DoceForm; vendaForm: VendaForm; editDoce: number | null; editVenda: number | null; loading: boolean; busy: boolean; erro: string; sucesso: string };
const blankDoce = (): DoceForm => ({ nome: '', sabor: '', preco: '', estoque: '' });
const blankVenda = (): VendaForm => ({ doce_id: '', nome_cliente: '', quantidade: '' });
const moeda = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const numero = (v: number) => v.toLocaleString('pt-BR');
async function api<T>(path: string, method = 'GET', data?: unknown): Promise<T> {
  const res = await fetch('/api/' + path, { method, headers: data === undefined ? {} : { 'Content-Type': 'application/json' }, body: data === undefined ? undefined : JSON.stringify(data) });
  const result = await res.json();
  if (!res.ok) throw new Error(result.error || 'Não foi possível concluir a operação.');
  return result as T;
}
export default class App extends React.Component<Record<string, never>, State> {
  state: State = { tab: 'doces', doces: [], vendas: [], resumo: { produtos: 0, estoque: 0, vendas: 0, caixas_vendidas: 0, total_vendido: 0 }, busca: '', doceForm: blankDoce(), vendaForm: blankVenda(), editDoce: null, editVenda: null, loading: true, busy: false, erro: '', sucesso: '' };
  componentDidMount() { void this.load(); }
  async load() {
    this.setState({ loading: true });
    try {
      const [doces, vendas, resumo] = await Promise.all([api<Doce[]>('doces'), api<Venda[]>('vendas'), api<Resumo>('resumo')]);
      this.setState({ doces, vendas, resumo });
    } catch (e) { this.setState({ erro: this.message(e) }); }
    finally { this.setState({ loading: false }); }
  }
  message(e: unknown) { return e instanceof Error ? e.message : 'Ocorreu um erro. Tente novamente.'; }
  changeDoce = (field: keyof DoceForm, value: string) => this.setState(s => ({ doceForm: { ...s.doceForm, [field]: value } }));
  changeVenda = (field: keyof VendaForm, value: string) => this.setState(s => ({ vendaForm: { ...s.vendaForm, [field]: value } }));
  setTab = (tab: State['tab']) => this.setState({ tab, busca: '', erro: '', sucesso: '' });
  resetDoce = () => this.setState({ doceForm: blankDoce(), editDoce: null });
  resetVenda = () => this.setState({ vendaForm: blankVenda(), editVenda: null });
  editDoce = (d: Doce) => { this.setState({ tab: 'doces', editDoce: d.id, doceForm: { nome: d.nome, sabor: d.sabor, preco: String(d.preco), estoque: String(d.estoque) }, erro: '', sucesso: '' }); window.scrollTo(0, 0); };
  editVenda = (v: Venda) => { this.setState({ tab: 'vendas', editVenda: v.id, vendaForm: { doce_id: String(v.doce_id), nome_cliente: v.nome_cliente, quantidade: String(v.quantidade) }, erro: '', sucesso: '' }); window.scrollTo(0, 0); };
  async action(fn: () => Promise<unknown>, success: string, after?: () => void) {
    if (this.state.busy) return;
    this.setState({ busy: true, erro: '', sucesso: '' });
    try { await fn(); after?.(); this.setState({ sucesso: success }); await this.load(); }
    catch (e) { this.setState({ erro: this.message(e) }); }
    finally { this.setState({ busy: false }); }
  }
  saveDoce = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const { doceForm: f, editDoce: id } = this.state;
    if (!f.preco.trim() || !f.estoque.trim()) { this.setState({ erro: 'Preencha preço e estoque.' }); return; }
    void this.action(() => api(id === null ? 'doces' : `doces/${id}`, id === null ? 'POST' : 'PUT', { nome: f.nome, sabor: f.sabor, preco: Number(f.preco), estoque: Number(f.estoque) }), id === null ? 'Doce cadastrado com sucesso.' : 'Doce atualizado com sucesso.', this.resetDoce);
  };
  saveVenda = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const { vendaForm: f, editVenda: id } = this.state;
    void this.action(() => api(id === null ? 'vendas' : `vendas/${id}`, id === null ? 'POST' : 'PUT', { doce_id: Number(f.doce_id), nome_cliente: f.nome_cliente, quantidade: Number(f.quantidade) }), id === null ? 'Venda registrada. Estoque atualizado.' : 'Venda atualizada. Estoque recalculado.', this.resetVenda);
  };
  removeDoce = (d: Doce) => { if (window.confirm(`Excluir o doce ${d.nome}?`)) void this.action(() => api(`doces/${d.id}`, 'DELETE'), 'Doce excluído.', () => { if (this.state.editDoce === d.id) this.resetDoce(); }); };
  removeVenda = (v: Venda) => { if (window.confirm('Excluir esta venda e devolver as caixas ao estoque?')) void this.action(() => api(`vendas/${v.id}`, 'DELETE'), 'Venda excluída. Estoque devolvido.', () => { if (this.state.editVenda === v.id) this.resetVenda(); }); };
  render() {
    const s = this.state, d = s.doceForm, v = s.vendaForm;
    const q = s.busca.trim().toLocaleLowerCase('pt-BR');
    const doces = s.doces.filter(x => `${x.nome} ${x.sabor}`.toLocaleLowerCase('pt-BR').includes(q));
    const vendas = s.vendas.filter(x => `${x.doce_nome} ${x.doce_sabor}`.toLocaleLowerCase('pt-BR').includes(q));
    const escolhido = s.doces.find(x => x.id === Number(v.doce_id));
    const anterior = s.vendas.find(x => x.id === s.editVenda);
    const disponivel = escolhido ? escolhido.estoque + (anterior?.doce_id === escolhido.id ? anterior.quantidade : 0) : 0;
    const qtd = Number(v.quantidade);
    const total = escolhido && Number.isInteger(qtd) && qtd > 0 ? (anterior?.doce_id === escolhido.id && anterior.quantidade === qtd ? anterior.valor_total : Math.round(escolhido.preco * 100) * qtd / 100) : 0;
    return <div className="app">
      <header className="top"><div className="top-inner"><div className="brand"><span className="brand-icon" aria-hidden="true">D</span><div><strong>Doce Gestão</strong><small>CONTROLE DE LOJA</small></div></div><span className="tag">Estoque &amp; vendas</span></div></header>
      <main className="wrap">
        <div className="intro"><div><p className="eyebrow">PAINEL DE CONTROLE</p><h1>Vendas de loja de doces e balas</h1><p>Organize seu estoque de caixas e acompanhe cada venda.</p></div><span className="db-label"><span className="dot"/> Banco de dados SQLite</span></div>
        <section className="metrics" aria-label="Resumo da loja">
          <article><span>Produtos cadastrados</span><strong>{numero(s.resumo.produtos)}</strong><small>Tipos de doces</small></article>
          <article><span>Caixas em estoque</span><strong>{numero(s.resumo.estoque)}</strong><small>Disponíveis para venda</small></article>
          <article><span>Caixas vendidas</span><strong>{numero(s.resumo.caixas_vendidas)}</strong><small>{numero(s.resumo.vendas)} vendas registradas</small></article>
          <article className="revenue"><span>Total vendido</span><strong>{moeda(s.resumo.total_vendido)}</strong><small>Valor das vendas registradas</small></article>
        </section>
        <nav className="tabs" aria-label="Seções"><button type="button" className={s.tab === 'doces' ? 'active' : ''} aria-pressed={s.tab === 'doces'} onClick={() => this.setTab('doces')}>01 · Doces e estoque</button><button type="button" className={s.tab === 'vendas' ? 'active' : ''} aria-pressed={s.tab === 'vendas'} onClick={() => this.setTab('vendas')}>02 · Vendas</button></nav>
        {s.erro && <div className="notice error" role="alert">{s.erro}</div>}{s.sucesso && <div className="notice success" role="status">{s.sucesso}</div>}
        {s.loading && <div className="notice" role="status">Consultando banco de dados...</div>}
        {s.tab === 'doces' ? <div className="work-area">
          <section className="panel"><p className="eyebrow">ESTOQUE</p><h2>{s.editDoce === null ? 'Cadastrar doce' : 'Editar doce'}</h2><p className="muted">Informe os dados da caixa de doces.</p>
            <form onSubmit={this.saveDoce}><label>Nome do doce<input required maxLength={120} value={d.nome} onChange={e => this.changeDoce('nome', e.target.value)} placeholder="Ex.: Trufas" /></label><label>Sabor<input required maxLength={120} value={d.sabor} onChange={e => this.changeDoce('sabor', e.target.value)} placeholder="Ex.: Chocolate" /></label><div className="field-row"><label>Preço por caixa (R$)<input required type="number" min="0.01" max="1000000" step="0.01" value={d.preco} onChange={e => this.changeDoce('preco', e.target.value)} placeholder="0,00" /></label><label>Estoque (caixas)<input required type="number" min="0" max="1000000" step="1" value={d.estoque} onChange={e => this.changeDoce('estoque', e.target.value)} placeholder="0" /></label></div><button className="primary" disabled={s.busy} type="submit">{s.editDoce === null ? 'Cadastrar doce' : 'Salvar alterações'}</button>{s.editDoce !== null && <button type="button" className="secondary" onClick={this.resetDoce}>Cancelar edição</button>}</form>
          </section>
          <section className="panel list-panel"><div className="list-header"><div><p className="eyebrow">PRODUTOS</p><h2>Doces cadastrados</h2></div><span className="count">{doces.length} registro(s)</span></div><label className="search">Buscar por nome ou sabor<input type="search" value={s.busca} onChange={e => this.setState({ busca: e.target.value })} placeholder="Pesquisar doce ou sabor..." /></label>
          {doces.length === 0 ? <div className="empty">{q ? 'Nenhum doce encontrado. Tente outro nome ou sabor.' : 'Nenhum doce cadastrado. Utilize o formulário para adicionar seu primeiro produto.'}</div> : <div className="table-scroll"><table><thead><tr><th>Doce / sabor</th><th>Preço</th><th>Estoque</th><th>Ações</th></tr></thead><tbody>{doces.map(x => <tr key={x.id}><td><strong>{x.nome}</strong><small>{x.sabor}</small></td><td>{moeda(x.preco)}</td><td><span className={'stock ' + (x.estoque === 0 ? 'out' : '')}>{x.estoque} caixas</span></td><td><div className="actions"><button disabled={s.busy} onClick={() => this.editDoce(x)} aria-label={`Editar ${x.nome}`}>Editar</button><button disabled={s.busy} className="delete" onClick={() => this.removeDoce(x)} aria-label={`Excluir ${x.nome}`}>Excluir</button></div></td></tr>)}</tbody></table></div>}
          </section>
        </div> : <div className="work-area">
          <section className="panel"><p className="eyebrow">MOVIMENTAÇÃO</p><h2>{s.editVenda === null ? 'Registrar venda' : 'Editar venda'}</h2><p className="muted">O estoque será atualizado automaticamente.</p>
            <form onSubmit={this.saveVenda}><label>Doce<select required value={v.doce_id} onChange={e => this.changeVenda('doce_id', e.target.value)}><option value="">Selecione um doce</option>{s.doces.map(x => <option key={x.id} value={x.id}>{x.nome} — {x.sabor}</option>)}</select></label>{escolhido && <p className="availability">Disponível: {disponivel} caixa(s) · {moeda(escolhido.preco)} por caixa</p>}{!s.doces.length && <p className="availability">Cadastre um doce antes de registrar vendas.</p>}<label>Nome do cliente<input required maxLength={120} value={v.nome_cliente} onChange={e => this.changeVenda('nome_cliente', e.target.value)} placeholder="Ex.: Maria" /></label><label>Quantidade de caixas<input required type="number" min="1" max="1000000" step="1" value={v.quantidade} onChange={e => this.changeVenda('quantidade', e.target.value)} placeholder="1" /></label>{escolhido && qtd > disponivel && <p className="warn">Quantidade acima do estoque disponível.</p>}<div className="total"><span>Valor total automático</span><strong>{moeda(total)}</strong></div><button className="primary" type="submit" disabled={s.busy || !s.doces.length}>{s.editVenda === null ? 'Registrar venda' : 'Salvar alterações'}</button>{s.editVenda !== null && <button type="button" className="secondary" onClick={this.resetVenda}>Cancelar edição</button>}</form>
          </section><section className="panel list-panel"><div className="list-header"><div><p className="eyebrow">HISTÓRICO</p><h2>Vendas registradas</h2></div><span className="count">{vendas.length} registro(s)</span></div><label className="search">Buscar por nome ou sabor do doce<input type="search" value={s.busca} onChange={e => this.setState({ busca: e.target.value })} placeholder="Pesquisar doce ou sabor..." /></label>{vendas.length === 0 ? <div className="empty">{q ? 'Nenhuma venda encontrada. Tente outro nome ou sabor.' : 'Nenhuma venda registrada. Utilize o formulário para realizar a primeira venda.'}</div> : <div className="table-scroll"><table><thead><tr><th>Cliente / doce</th><th>Caixas</th><th>Total</th><th>Ações</th></tr></thead><tbody>{vendas.map(x => <tr key={x.id}><td><strong>{x.nome_cliente}</strong><small>{x.doce_nome} · {x.doce_sabor}</small></td><td>{x.quantidade}</td><td>{moeda(x.valor_total)}</td><td><div className="actions"><button disabled={s.busy} onClick={() => this.editVenda(x)} aria-label={`Editar venda ${x.id}`}>Editar</button><button disabled={s.busy} className="delete" onClick={() => this.removeVenda(x)} aria-label={`Excluir venda ${x.id}`}>Excluir</button></div></td></tr>)}</tbody></table></div>}</section>
        </div>}
        <footer>Doce Gestão · Sistema de estoque e vendas</footer>
      </main>
    </div>;
  }
}
