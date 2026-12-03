# sysRifas Frontend

Frontend independente em React + TypeScript + Vite.

## Ambiente local

Requer Node.js 22.12+ e backend FastAPI em http://localhost:8000.

```powershell
git clone https://github.com/luizbiano/sysRifas_Front.git
cd sysRifas_Front
npm install
npm run dev
```

Abra http://localhost:5173. O proxy do Vite redireciona /api para http://localhost:8000 (configuravel por API_PROXY_TARGET).

### Funcionalidades da primeira entrega

- Login real com JWT, /auth/me e troca de senha inicial.
- Layout responsivo com menu lateral, home propositalmente reservada.
- Menu "Modelo de dados" visivel apenas ao Admin (perfil 001).
- CRUDs de Perfil, Usuario, Produto e Premio com formularios reutilizaveis.
- Grid com pagina inicial de 50 registros, controles de paginacao e totalizador.
- Integra API /api/v1/{entidade}/page no backend feature/produtos-premios.
- Alteracoes e exclusoes com confirmacao, erros explicitos e recarga apos gravar.
- Cadastro de Premio usa seletor pesquisavel de Produto (lupa), com o UUID enviado silenciosamente ao backend e baixa de estoque exclusiva da API.

**Importante:** atualize o backend para a ultima feature/produtos-premios para obter endpoints paginados antes de testar a listagem. Nao conectamos ao PostgreSQL diretamente: todas as operacoes passam pela API e suas permissoes. A lista de tabelas do menu e uma whitelist explicita, nao um explorador SQL arbitrario.

Identidade visual **Cash Arena** baseada nos arquivos de referencia HTML e CSS recebidos:
- **Tema Noite** (padrao): fundo preto/grafite #111411, paineis #1b221c, verde eletrico #84e635 e amarelo #f5e900.
- **Tema Dia**: fundo branco/claro com paineis brancos, detalhes verdes e amarelo arena.
- Alternancia Dia/Noite disponivel no login, no painel e na tela de troca de senha inicial.
- Preferencia salva apenas no armazenamento local do navegador (`sysrifas-theme`). O JWT continua somente na memoria da aplicacao.
- Estetica de HUD operacional: titulos em caixa alta, tabelas compactas, recortes diagonais em botoes e cores semanticas para estados.
- A folha `src/cash-arena.css` concentra os tokens e as substituicoes visuais. `src/styles.css` preserva a estrutura responsiva das telas.

O token e mantido apenas na memoria do navegador, sem localStorage. Um refresh exige novo login. Nao exponha tokens em capturas de tela.

### Limites atuais

- A pesquisa dos grids de administracao filtra somente a pagina aberta; a **lupa de Produto no Premio** faz busca global paginada no banco via endpoint /produto/lookup (20 por pagina, permissao por vendedor, somente saldo positivo).
- Home aguardando definicao de indicadores.
- CRUDs Perfil e Usuario seguem as restricoes das APIs atuais; alguns perfis do sistema sao reservados.
- A lupa do Premio exige vendedor valido para busca administrativa e bloqueia quantidade superior ao saldo mostrado, sem substituir a validacao transacional da API.
- Rifas e Bilhetes implementados na branch feature/rifas-bilhetes; gateway de pagamento e Resultado continuam fora do escopo.
- Homologacao da nova etapa em Rifas e Bilhetes pendente: consulte docs/HOMOLOGACAO_RIFAS_BILHETES.md.


### Carga massiva Excel (Bloco 03)

Todas as tabelas em **Modelo de dados** (Admin) possuem os botoes:
1. **Baixar template** — `GET /api/v1/carga/{entidade}/template`, com as colunas exatas da entidade.
2. **Carga massiva** — escolhe arquivo `.xlsx` e confirma a inclusao via `POST /api/v1/carga/{entidade}/import`.

A API valida todas as linhas antes do commit. Se ocorrer erro, nenhuma linha e
gravada. Maximo de 500 linhas por arquivo e 2 MB. A carga e somente INSERT.
Produto precisa de um `id_vendedor` ativo (perfil 002); estoque inicial
atualiza estoque total e disponivel. Carga de Premio tambem desconta estoque.
Somente Administrador acessa os endpoints de importacao.

Para homologar a paginacao, usar o arquivo demonstrativo
`sysRifas_carga_teste_120_produtos.xlsx` disponibilizado nesta conversa.
Confirmar que `id_vendedor=003` e o Vendedor desejado no ambiente.

O progresso de homologacao esta em `docs/HOMOLOGACAO_BLOCO_03.md`.

### Seletor de Produto (lupa) no cadastro de Prêmios

- Novo endpoint backend: `GET /api/v1/produto/lookup?search=fone&offset=0&limit=20&id_vendedor=003`.
- A API lista somente produtos ativos com `estoque_disponivel > 0`, aplicando filtros de permissão **no servidor**.
- O usuário vê nome, categoria, valor e saldo; o `id_produto` (UUID) não é exibido no formulário, mas segue no JSON ao criar o Prêmio.
- Admin informa `id_vendedor` antes de abrir a lupa; Vendedor pesquisa apenas seus produtos.
- Ao trocar de vendedor, a seleção anterior é limpa. Quantidade superior ao saldo mostrado é bloqueada no frontend; transação no backend permanece a garantia contra concorrência.
- Homologação da lupa ainda pendente; não marca novos testes aprovados no checklist.

## Rifas e Bilhetes — branch feature/rifas-bilhetes

Navegação **Rifas e bilhetes** para Admin, Vendedor e Comprador. Vendedor/Admin cria rascunho, vincula Premio disponível, publica campanha, edita parâmetros permitidos, prorroga prazo e confirma venda manual para Comprador selecionado. Comprador vê campanhas e seleciona/tem reserva em lote de números. O backend garante atomicidade, expiração e autorização; a interface apenas apresenta estados. **Resultado e pagamento online não existem nesta versão.**

### Atualização local

```powershell
git fetch origin
git switch feature/rifas-bilhetes
git pull --ff-only
npm install
npm run dev
```

Se a branch não existir localmente, use `git switch --track origin/feature/rifas-bilhetes`. Requer backend na branch homônima com Alembic `0005_rifas_bilhetes` aplicada. Acesse `http://localhost:5173`.

**Roteiro completo de homologação:** [docs/HOMOLOGACAO_RIFAS_BILHETES.md](docs/HOMOLOGACAO_RIFAS_BILHETES.md).
