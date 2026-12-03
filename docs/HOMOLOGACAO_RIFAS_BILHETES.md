# Roteiro de homologação — Rifas e Bilhetes

**Status:** homologação funcional concluída — 24/24 cenários aprovados conforme confirmações do usuário (03/12/2026). As confirmações de RF-09 e RF-16 a RF-24 foram informadas em lote.

## Pré-requisitos

- Backend `luizbiano/sysRifas` na branch `feature/rifas-bilhetes`, com Alembic 0005 aplicada e Docker saudável.
- Frontend `luizbiano/sysRifas_Front` na branch `feature/rifas-bilhetes`, npm install + npm run dev.
- Administrador (perfil 001), Vendedor A (perfil 002), Vendedor B (perfil 002), Comprador A e Comprador B (perfil 003).
- Pelo menos dois Prêmios DISPONIVEIS associados aos respectivos vendedores.
- **Não apagar banco e não executar `docker compose down -v`.** As vendas são apenas manuais nesta etapa; gateway de pagamento e Resultado ficam fora do escopo.

## Sequência de teste

| ID | Teste | Resultado esperado | Situação |
|---|---|---|---|
| RF-01 | Criar Rifa como Vendedor | Status RASCUNHO; prêmio e vendedor corretos; código `R-...` | Aprovado — confirmado pelo usuário |
| RF-02 | Publicar Rifa com 10 bilhetes | Gera números 1..10 sem duplicações; status ATIVA | Aprovado — publicação e geração dos bilhetes confirmadas pelo usuário |
| RF-03 | Tentar publicar novamente | HTTP 409, nenhum novo bilhete | Aprovado — conflito e mensagem 'Rifa ja publicada' confirmados no Swagger |
| RF-04 | Alterar quantidade após publicar | Bloqueado (409) | Aprovado — HTTP 409 e mensagem 'Quantidade de bilhetes imutavel apos publicacao' confirmados no Swagger |
| RF-05 | Alterar preço após publicar, antes da primeira venda | Permitido | Aprovado — PUT HTTP 200; preço atualizado para R$ 1,00, sem primeira venda registrada |
| RF-06 | Escolher vários números na grade e reservar como Comprador | Reserva atômica, duração configurável (15m padrão) | Aprovado — reserva 50be9419 confirmada, com expiração em 03/12/2026 às 16:01:51; quantidade de bilhetes não explicitada na mensagem |
| RF-07 | Dois Compradores tentam reservar o mesmo número | Somente um consegue; outro recebe 409, sem venda dupla | Aprovado — usuário confirmou bloqueio de reserva concorrente |
| RF-08 | Reservar lote contendo número já reservado | O lote inteiro falha, não reserva os demais números | Aprovado — HTTP 409 confirmado e bilhete disponível permaneceu livre, conforme usuário |
| RF-09 | Expirar ou cancelar reserva e atualizar grade | Números voltam a DISPONIVEL; histórico permanece | Aprovado — usuário confirmou também os testes restantes, incluindo conferência do histórico da reserva |
| RF-10 | Vendedor pesquisa Comprador cadastrado e confirma recebimento | Bilhetes tornam-se VENDIDOS com comprador, vendedor e data/hora auditáveis | Aprovado — usuário confirmou venda manual de bilhete reservado com recebimento confirmado |
| RF-11 | Tentar vender número já vendido ou reservado por outro comprador | HTTP 409 | Aprovado — usuário confirmou bloqueio de venda duplicada |
| RF-12 | Alterar preço após primeira venda | Bloqueado (409) | Aprovado — usuário confirmou bloqueio de alteração do preço após primeira venda |
| RF-13 | Verificar indicadores: total, disponíveis, reservados, vendidos, arrecadação | Contagens corretas, somente vendas confirmadas geram arrecadação | Aprovado — usuário confirmou indicadores de total, disponibilidade, reservas, vendas e arrecadação |
| RF-14 | Vender todos os números | Status ENCERRADA; não permite novas reservas ou vendas | Aprovado — usuário confirmou encerramento automático após venda de todos os bilhetes |
| RF-15 | Vencer prazo e tentar reservar/vender | Bloqueio de novas transações (409) | Aprovado — usuário confirmou bloqueio de reservas e vendas após vencimento |
| RF-16 | Prorrogar prazo como Vendedor responsável | Data futura aceita, vendas reabertas, motivo e responsável auditados | Aprovado — usuário confirmou todos os testes restantes da homologação |
| RF-17 | Tentar prorrogar Rifa de outro Vendedor | Não permite acesso (404) | Aprovado — usuário confirmou todos os testes restantes da homologação |
| RF-18 | Tentar excluir Rifa com vendas como Vendedor | Acesso negado (403); rifa continua ativa | Aprovado — usuário confirmou todos os testes restantes da homologação |
| RF-19 | Excluir Rifa com vendas como Admin | Exclusão lógica; vendas e histórico permanecem no DB | Aprovado — usuário confirmou todos os testes restantes da homologação |
| RF-20 | Excluir Rifa sem vendas como Vendedor | Exclusão lógica e Prêmio disponível novamente; reservas pendentes canceladas | Aprovado — usuário confirmou todos os testes restantes da homologação |
| RF-21 | Login Comprador: grade e catálogo; sem botões administrativos | Escolhe números e reserva, mas não cria/edita/exclui rifas | Aprovado — usuário confirmou todos os testes restantes da homologação |
| RF-22 | Comparar Vendedor A/B e acesso direto às APIs por ID | Um vendedor não vê nem modifica dados do outro | Aprovado — usuário confirmou todos os testes restantes da homologação |
| RF-23 | Conferir responsividade no celular | Lista, grade, modais e busca de comprador utilizáveis | Aprovado — usuário confirmou todos os testes restantes da homologação |
| RF-24 | Confirmar que não existe apuração de Resultado nem gateway nesta versão | Nenhum sorteio/recebimento automático é disparado | Aprovado — usuário confirmou todos os testes restantes da homologação |

## Comandos para atualização

**Terminal backend (PowerShell):**

```powershell
cd C:\Projetos\sysRifas\api\src
git fetch origin
git switch feature/rifas-bilhetes
git pull --ff-only
docker compose up -d --build
docker compose run --rm api alembic upgrade head
docker compose up -d --force-recreate api
docker compose ps
docker compose exec api python -m pytest -q
```

Se o Git não encontrar a branch local, use `git switch --track origin/feature/rifas-bilhetes`. Se estiver em `api/src`, e o Git disser que você está dentro do repositório, os comandos acima continuam válidos.

**Terminal frontend (PowerShell):**

```powershell
cd C:\Projetos\sysRifas_Front
git fetch origin
git switch feature/rifas-bilhetes
git pull --ff-only
npm install
npm run dev
```

Se o Git não encontrar a branch local, use `git switch --track origin/feature/rifas-bilhetes`.

Acesse **http://localhost:5173** e Swagger **http://localhost:8000/docs**. Vite encaminha chamadas `/api` à API local.

## Critérios para merge

1. Pipeline backend: testes unitários e corrida real contra PostgreSQL, migração Alembic 0005.
2. Pipeline frontend: TypeScript e build Vite.
3. Homologação RF-01..RF-24: aprovada pelo usuário em 03/12/2026; evidências detalhadas de RF-16..RF-24 não foram enviadas individualmente.
4. Só depois integrar nas respectivas branches `main`.

## Notas

- O token JWT permanece em memória e é perdido no refresh, exigindo novo login.
- A confirmação de recebimento na venda manual representa o registro declaratório do vendedor, não comprovação bancária.
- Dados de compradores de terceiros não aparecem no catálogo público de bilhetes; operações administrativas requerem login autorizado.
- Concorrência transacional precisa ser verificada no PostgreSQL; testes de SQLite não garantem locks `FOR UPDATE`.
