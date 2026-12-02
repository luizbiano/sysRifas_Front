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
- Cadastro de Premio usa id_produto e quantidade, com baixa de estoque exclusiva do backend.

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

- Pesquisa filtra somente os 50 registros da pagina aberta; busca global fica para endpoint backend futuro.
- Home aguardando definicao de indicadores.
- CRUDs Perfil e Usuario seguem as restricoes das APIs atuais; alguns perfis do sistema sao reservados.
- O modulo Rifa/Bilhete e sua visao de comprador serao implementados em outro bloco.
- Testes E2E e homologacao no navegador ainda pendentes.
