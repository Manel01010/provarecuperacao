# Doce Gestão - Vendas de Loja de Doces e Balas

Projeto-base preparado com assistência de IA para estudo, revisão e implementação autoral. Confira as regras da sua avaliação antes de utilizar o material como entrega.

## Executar no VS Code (Windows)

1. Extraia o ZIP em uma pasta normal. Abra a pasta `projeto` no VS Code (Arquivo > Abrir Pasta).
2. Abra Terminal > Novo Terminal. Confira a versão: `node -v` (Node.js 22.13 ou superior; recomenda-se 22 LTS) e `npm -v`.
3. Execute `npm install`. É necessário acesso ao registro npm para instalar as dependências do React e Vite.
4. Execute `npm run dev`. O comando inicia a API e o Vite juntos. Mantenha o terminal aberto.
5. Abra http://127.0.0.1:5173 no navegador. A API usa a porta 3001. Se as portas estiverem ocupadas, feche os processos que as utilizam.
6. Para encerrar, use Ctrl+C. O banco permanece salvo em `data/loja.sqlite`.

O banco SQLite é criado automaticamente na primeira execução, usando `server/schema.sql` (cópia de `../banco_dados/criar.sql`). O servidor usa o módulo nativo `node:sqlite`, que pode mostrar aviso experimental no Node 22. Não é necessário instalar SQLite ou Express separadamente. Não apague a pasta `data` se quiser manter seus registros.

## Comandos adicionais

- `npm test`: testes reais da API e do banco com um banco temporário; não apaga seus dados. Pode rodar antes de npm install, pois usa apenas recursos do Node.
- `npm run build`: verifica a tipagem do frontend e gera a pasta `dist`.
- `npm start`: serve o frontend compilado e a API pela porta 3001; execute o build antes.

Se `npm install` falhar com E403/EAI_AGAIN, confira a rede e o registro configurado (`npm config get registry`). Em rede escolar, peça orientação ao professor ou administrador; não altere políticas de rede sem autorização.

## Como funciona

- `src/App.tsx`: componentes React, formulários, listagens, filtros e painel de resumo.
- `src/styles.css`: interface responsiva, verde jade, cartões arredondados e sombras leves.
- `server/index.mjs`: API HTTP, validação, consultas SQL parametrizadas, transações de vendas.
- `server/schema.sql`: tabelas doces e vendas_doces, relacionadas por chave estrangeira.
- `tests/api.test.mjs`: teste automatizado integrado de CRUD, regras de estoque e persistência.

O backend usa JavaScript ESM, enquanto o frontend é React + Vite + TypeScript. A proposta exige TypeScript na interface, mas não especifica linguagem/framework para o backend. O estoque representa caixas e o preço é por caixa. O total vendido aparece tanto em dinheiro quanto em quantidade. A edição de venda devolve temporariamente a quantidade antiga e desconta a nova dentro de uma transação; se falhar, nada é alterado. A exclusão devolve caixas. Um doce com vendas vinculadas não pode ser apagado até que elas sejam excluídas ou transferidas. Uma edição apenas do cliente preserva o valor histórico; alterações de produto/quantidade recalculam pelo preço atual. Essas decisões não foram explicitadas na proposta.

## Roteiro de verificação manual

1. Comece com banco vazio e confirme as mensagens de lista vazia.
2. Cadastre Trufas, sabor Chocolate, R$ 12,50, 10 caixas. Cadastre um segundo doce.
3. Busque por nome, sabor e um termo inexistente; confira os resultados.
4. Edite um doce, confira a lista e tente apagar um produto sem vendas.
5. Na aba Vendas, tente vender 11 caixas de Trufas. Deve bloquear sem modificar o estoque.
6. Registre 3 caixas; o total deve ser R$ 37,50 e o estoque deve ficar em 7 caixas.
7. Edite essa venda para 4 caixas; o total deve ficar R$ 50,00 e estoque 6 caixas (se o preço não tiver sido alterado).
8. Atualize a página e reinicie o servidor; confira se a venda e o estoque continuam registrados.
9. Exclua a venda; o estoque deve voltar a 10 caixas e o resumo diminuir.
10. Confira a aparência em uma janela estreita. Execute `npm run build`.

## Git e documentação — etapas de sua responsabilidade

A prova exige ao menos 3 commits por etapa evidenciando autoria própria. Este pacote NÃO contém commits inventados nem prints de autoria. Revise as regras do professor sobre uso de IA. Desenvolva e registre suas próprias contribuições reais, com Git, em etapas, a partir de seu trabalho. O arquivo `.gitignore` já está presente. Use `git init` se ainda não existir repositório, `git status` para conferir alterações, `git add` para selecionar arquivos da etapa, `git commit -m "mensagem descritiva da etapa"` para registrar seu trabalho, e `git log --oneline` para mostrar o histórico. Não crie commits fictícios só para simular desenvolvimento.

Abra `../documentacao/Documento_do_Projeto.pdf`: é uma documentação inicial, ainda sem as evidências obrigatórias. Após testar no seu computador, complete o PDF com prints reais do sistema (cadastro/lista, vendas, bloqueio de estoque, etc.) e do seu `git log`. Preserve o histórico real, inclusive a pasta `.git` se o professor solicitar ou precisar verificar o repositório. A proposta original está em `../proposta_individual/`.

## Antes de enviar

- A execução com Vite e o build ainda precisam ser confirmados localmente: o ambiente de criação não conseguiu acessar o npm.
- As capturas de tela e o Git autoral estão pendentes; não entregue este pacote como se estivesse completo.
- Remova `node_modules` da cópia destinada à entrega; não remova seu histórico Git. Não é obrigatório incluir `dist` segundo a proposta.
- O ZIP final deve se chamar `EMANUEL_SILVA_HECHERT.zip`, contendo apenas as quatro pastas solicitadas. O SQL de criação já está na pasta `banco_dados`.
