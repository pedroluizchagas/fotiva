# F02 — Clientes

**Fase:** 1 · **Depende de:** F01

## Objetivo

CRUD de clientes do fotógrafo, com busca eficiente por nome (com e sem
acento) e lista de aniversariantes do mês.

## Personas

- **Marcos** — único usuário com acesso.

## User stories

1. Como Marcos, quero cadastrar um cliente com nome, telefone, e-mail.
2. Como Marcos, quero buscar um cliente digitando "joao" e achar "João".
3. Como Marcos, quero ver os aniversariantes do mês para mandar parabéns
   pelo WhatsApp em 1 toque.
4. Como Marcos, quero editar dados do cliente e ver seu histórico de eventos.
5. Como Marcos, quero excluir um cliente (com confirmação).

## Critérios de aceitação

- [ ] Criar Client com nome obrigatório, demais campos opcionais.
- [ ] Busca usa `name_norm` (coluna gerada com `unaccent`) e match `ILIKE`.
- [ ] Listagem paginada (default 50/página).
- [ ] Detalhe do Client mostra eventos vinculados (count + lista).
- [ ] Aniversariantes do mês listados em ordem (hoje primeiro, depois data).
- [ ] Botão WhatsApp pré-preenchido com mensagem de parabéns.
- [ ] Excluir Client não exclui eventos (eventos guardam `client_name`
      denormalizado).
- [ ] Soft delete em `deleted_at` para auditoria.
- [ ] Unique `(user_id, email)` quando email não-nulo (não permite duplicar).
- [ ] RLS bloqueia acesso de outro User.

## Modelo de dados

`clients` (ver `06-data-model.md`).

`name_norm` é coluna gerada (computed) com `unaccent(lower(name))`. Extensão
`unaccent` é habilitada na migration inicial.

## Endpoints

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/clients?search=&page=&limit=` | Lista paginada |
| POST | `/api/clients` | Cria |
| GET | `/api/clients/:id` | Detalhe |
| PATCH | `/api/clients/:id` | Atualiza |
| DELETE | `/api/clients/:id` | Soft delete |
| GET | `/api/clients/birthdays?month=` | Aniversariantes (`month` default = mês atual) |

Server Actions equivalentes: `createClientAction`, `updateClientAction`,
`deleteClientAction`.

### Schemas Zod

```ts
const createClientInput = z.object({
  name: z.string().min(2).max(100),
  phone: z.string().regex(/^[0-9+()\s-]*$/).max(20).optional(),
  email: z.string().email().max(200).optional().or(z.literal('')),
  cpf: z.string().regex(/^[0-9.\-/]*$/).max(20).optional(),
  birthdate: z.string().date().optional(),
  address: z.string().max(200).optional(),
  city: z.string().max(80).optional(),
  state: z.string().length(2).optional(),
  notes: z.string().max(1000).optional(),
});

const updateClientInput = createClientInput.partial();

const listClientsQuery = z.object({
  search: z.string().max(80).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});
```

## Estados e regras

- Soft delete: `deleted_at` populado, removido das listagens padrão.
  Restauração via admin.
- Detalhe de Client deletado retorna 404 para o User.
- Cliente com eventos não-arquivados não pode ser excluído fisicamente;
  apenas soft.

## UX

### Telas
- `/clientes` — lista com busca, paginação, botão "Novo cliente".
- `/clientes/novo` — form.
- `/clientes/[id]` — detalhe com tabs: Dados / Eventos / Pagamentos.
- Bloco "Aniversariantes deste mês" no Dashboard (`/`).

### Padrões UI
- Linhas da lista com avatar gerado por iniciais.
- Telefone clicável abre WhatsApp.
- E-mail clicável abre `mailto:`.
- Exclusão pede confirmação e mostra preview de quantos eventos serão
  desvinculados.

## Edge cases

1. Cliente sem e-mail e sem telefone: ok, é permitido.
2. Aniversário em 29/02 com ano não bissexto: trata como 28/02.
3. Busca com 1 letra: aceita, mas mostra dica "digite mais para refinar".
4. Importação massiva de CSV: **fora de escopo da v1.**

## Métricas

- Total de Clients criados por User.
- % de Clients com phone preenchido (proxy para utilidade do WhatsApp).
- # de cliques no botão "Parabéns no aniversário".

## Fora de escopo

- Tags / segmentação.
- CRM com pipeline visual.
- Importação CSV/vCard.
- Sincronização com contatos do celular.

## Dependências

- F01 (Auth para `user_id`).
