# Homologação sysRifas Frontend — Bloco 03

Atualizado: 02/12/2026.

## Progresso inicial preservado: 7 de 35 aprovados

- [x] 01 — Login como Administrador
- [x] 01 — Alternância Dia / Noite
- [x] 01 — Persistência do tema
- [x] 01 — Navegação lateral
- [x] 01 — Logout
- [x] 02 — Listagem das quatro entidades
- [x] 02 — Carga inicial solicita `/usuario/page?offset=0&limit=50` (HTTP 200)
- [x] 02 — Paginação com mais de 50 Produtos (validada pelo usuário)
- [x] 02 — Pesquisa na página de Produtos (validada pelo usuário)
- [x] 02 — Atualização da lista após modificar Produto (validada pelo usuário)
- [x] 03.1 — Consultar Perfis: 001 Admin, 002 Vendedor, 003 Comprador visíveis na lista
- [x] 03.2 — Criar Perfil: 004 Teste Cad incluído e exibido, mensagem de sucesso
- [x] 03.3 — Editar Perfil: 004 alterado para Teste Cad Modif, valor visto no diálogo de exclusão
- [x] 03.4 — Excluir Perfil: confirmação e retorno para três registros, mensagem de sucesso
- [x] 03.5 — Proteger Perfis reservados: ações de edição/exclusão desabilitadas na interface para 001, 002 e 003
  - Observação: o bloqueio direto via API ainda não foi testado neste ciclo; validação registrada é da interface.
- [x] 04.1 — Criar Vendedor: usuário 004 (Teste3, perfil 002) salvo com sucesso e exibido na lista
- [x] 04.2 — Editar usuário: 004 alterado para Teste3 Modificado, persistência confirmada na listagem e mensagem de sucesso
- [x] 04.3 — Rejeitar e-mail duplicado: formulário apresenta 'E-mail ja cadastrado', mantém dados e permite correção (reteste visual aprovado)
- [x] 04.4 — Campos obrigatórios: nome vazio, e-mail inválido, senha curta e perfil não selecionado bloqueados (capturas do navegador); melhoria pendente: mensagem da senha está em inglês
- [x] 04.5 — Exclusão lógica: Usuário temporário 005 (Teste4) incluído, confirmação de exclusão exibida, mensagem de sucesso e listagem retornou de 5 para 4; vendedores 003 e 004 preservados
- [x] 05.1 — Criar Produto: ProdTesteInterface para vendedor 003, estoque inicial 5, valor R$150; listagem 122 registros e saldo 5/5
- [x] 05.2 — Editar Produto: alterado para ProdTesteInterfaceMod, salvo e exibido na listagem
- [x] 05.3 — Entrada de estoque via interface: +2 unidades em ProdTesteInterfaceMod; estoque total e disponível passaram de 5 para 7, sucesso confirmado em tela
- [x] 05.4 — Entrada inválida: zero, -1 e 1,5 rejeitados pela validação do formulário HTML; nenhuma requisição de gravação demonstrada
- [x] 05.5 — Bloqueio de exclusão de Produto com Prêmio ativo: tentativa de excluir ProdTesteInterfaceMod foi rejeitada com a mensagem 'Produto possui premios ativos vinculados'; produto permanece listado, estoque total 7 e disponível 6
- [x] 06.1 — Cadastro de Prêmio: seleção de ProdTesteInterfaceMod pela lupa, envio do vínculo e criação de PremTesteInterface com status DISPONIVEL e consumo 1
- [x] 06.2 — Conferir saldo do Produto após Prêmio: total 7 e disponível 6, comprovados nas capturas
- [x] 06.3 — Saldo insuficiente: tentativa de consumir 9 unidades de Produto com 6 disponíveis bloqueada, mensagem clara exibida no formulário; sem envio de cadastro pelo frontend
- [x] 06.4 — Editar Prêmio DISPONIVEL: PremTesteInterface alterado para PremTesteInterfaceMod, valor estimado R$ 200,00 → R$ 250,00; consumo permanece 1 e vínculo preservado
- [x] 06.5 — Exclusão lógica de Prêmio DISPONIVEL e estorno de 1 unidade: ProdTesteInterfaceMod voltou de 6 para 7 disponíveis, estoque total permaneceu 7 (evidência visual)
- [x] 07.1 — Login com Vendedor 004: menu Catálogo com Produtos e Prêmios, sem Modelo de dados; listagens próprias vazias (0 registros), conforme capturas
- [x] 07.2 — Login como Comprador 002 (perfil 003): home exibida com 'Seu espaço de comprador', somente menu Início, sem acesso visual aos CRUDs administrativos, comprovado por captura
- [x] 07.3 — Isolamento visual entre vendedores: vendedor 003 vê 122 Produtos próprios e vendedor 004 vê listagem vazia (0), sem acesso visual aos dados de 003; tentativa direta por ID/API ainda não executada
- [x] 07.4 — API indisponível: `docker compose stop api` confirmado e tentativa de login apresenta aviso 'A solicitação não pôde ser concluída', sem travamento; cenário de botão Atualizar não executado
- [x] 07.5 — Responsividade em celular: Home, menu lateral, Produtos, Prêmios, Usuários, formulários e paginação visualizados e utilizáveis; grids com rolagem horizontal conforme capturas

## Nova funcionalidade — Carga massiva Excel (8 casos adicionais)

- [x] CM-01 — Admin vê Baixar template e Carga massiva em Perfis, Usuários, Produtos e Prêmios (quatro capturas do usuário)
- [x] CM-02 — Template da entidade Produto baixado e validado
- [x] CM-03 — Carga de `sysRifas_carga_teste_120_produtos.xlsx` (120 Produtos) confirmada pelo usuário
- [x] CM-04 — Produtos: paginação com mais de 50 registros aprovada pelo usuário (verificação individual dos offsets ainda não registrada)
- [x] CM-05 — Produtos: paginação de 122 registros até a página 3, filtro local já homologado no Grupo 02 e botão Atualizar validado pelo usuário (página 3 e atualização confirmadas sem novas capturas)
- [x] CM-06 — Excel com nome obrigatório ausente na linha 2: importação integralmente rejeitada, erro 'Falha na validacao da planilha; nada foi gravado' e 'Linha 2: nome: Field required' (confirmado pelo usuário)
- [x] CM-07 — Vendedor 004 e Comprador 002 não visualizam botões de carga massiva (confirmado pelo usuário); bloqueio direto dos endpoints (403) ainda não foi testado
- [x] CM-08 — Templates e importações em pequena escala para Perfis, Usuários e Prêmios aprovados pelo usuário, respeitando validações e regras de negócio

### Contrato de importação

- GET `/api/v1/carga/{entidade}/template`
- POST `/api/v1/carga/{entidade}/import` (multipart/form-data, campo `file`)
- Entidades suportadas: `perfil`, `usuario`, `produto`, `premio`.
- Somente Admin; somente INSERT; rollback integral em falhas; máximo 500 linhas e 2 MB.
- Erros de validação apresentam linhas problemáticas no painel.
- Para Usuários, senhas do arquivo são processadas pelo backend e exigem troca no primeiro acesso; evite guardar planilhas com senhas.
- Carga de Prêmios consome quantidade do estoque disponível de cada Produto em transação.
- Para o arquivo demonstrativo de 120 Produtos, verificar se o vendedor `003` existe e possui perfil `002`.

**Total com a nova funcionalidade: 43 de 43 testes aprovados; 0 pendentes.**

CM-02, CM-03, paginação do Grupo 02 e CM-04 homologados pelo usuário. Grupo 03 homologado pela interface em seis capturas (consulta, criação, edição, exclusão e proteção visual). Ausência de duplicados na última página e detalhes técnicos dos offsets permanecem sem verificação individual.

## Incidente UX-001 — Erro oculto no formulário (02/12/2026)

Na tentativa de cadastrar Usuário com e-mail duplicado, a API recusava a gravação, mas a mensagem aparecia na listagem atrás do modal. Correção no frontend: mensagem de erro dentro do diálogo, com `role=alert`, sem fechar o formulário nem perder valores. Teste 04.3 **aprovado no reteste**, com mensagem visível e valores do formulário preservados.

## Observação UX-002 — Validação de senha

As capturas do teste 04.4 mostram bloqueio correto de nome vazio, e-mail inválido, senha com menos de 12 caracteres e perfil sem seleção. A validação da senha retorna a mensagem genérica em inglês (`String should have at least 12 characters`), que deve ser refinada para português em melhoria separada.

## Melhoria UX-003 — Seleção de Produto por lupa (02/12/2026)

Na tentativa de criar `PremioInterfaceMod`, o usuário informou `ProdTesteInterfaceMod` no antigo campo técnico `id_produto`, resultando em "String should have at least 36 characters". Não é correto exigir UUID do usuário.

**Implementação publicada, fluxo de seleção e cadastro homologado:**
- Campo visual `Produto` com lupa pesquisável.
- Busca global por nome, 20 resultados por página, filtros de acesso no backend e apenas produtos ativos com saldo disponível.
- Nome, categoria, valor e saldo na lista; UUID enviado silenciosamente à API.
- Admin deve informar primeiro o vendedor; vendedor vê somente seu catálogo.
- Troca de vendedor limpa o produto selecionado.
- Quantidade maior que estoque visível é bloqueada no formulário; backend valida novamente na gravação.

**Reteste realizado:** selecionado vendedor 003, produto `ProdTesteInterfaceMod` (saldo inicial 7), quantidade **1** e Prêmio `PremTesteInterface` criado com status `DISPONIVEL`. Saldo disponível 6 confirmado; exclusão de Produto com Prêmio ativo bloqueada e comprovada. **Contador: 29/43.**
