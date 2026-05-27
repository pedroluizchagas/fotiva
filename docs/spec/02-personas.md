# Personas

Três personas reais guiam decisões. Quando houver dúvida sobre uma feature,
verificar se ela serve **Marcos** (persona primária). Carla e o Cliente Final
são secundários.

---

## Marcos — Fotógrafo solo, 28-42 anos (persona primária)

**Quem é**
- Fotógrafo de casamento e ensaio.
- 40–80 eventos por ano, ticket médio R$ 2.000–R$ 5.000.
- Mora em cidade média (Uberlândia, Joinville, Caxias do Sul) ou capital.
- Atende com o celular, edita no notebook.
- Receita anual entre R$ 80k e R$ 240k.

**O que ele usa hoje**
- Google Calendar para agenda.
- Planilha Google Sheets para financeiro.
- WhatsApp para conversar com cliente.
- Pixieset ou WeTransfer para entregar fotos.
- Contrato em PDF que copiou de um colega.

**Dores reais (validar nas entrevistas)**
- Esquece de cobrar parcela. Cliente também "esquece".
- Cliente demora 2 semanas para selecionar fotos no Pixieset porque a interface
  está em inglês.
- Não sabe quanto realmente lucrou no mês. A planilha está sempre desatualizada.
- Perde tempo gerando contrato manual a cada novo casamento.

**Critério dele para pagar**
- "Em um sábado, eu economizo 3 horas administrativas."
- "Eu não perco mais R$ 500 por mês de cliente que esqueceu de pagar."
- "Meu cliente final vê algo bonito, com meu logo, em português."

**Como ele compra**
- Indicação de outro fotógrafo (canal #1).
- Instagram (vê post de outro fotógrafo usando).
- Google buscando "sistema para fotógrafo brasileiro".

**Como ele cancela**
- Se em 30 dias ele não usou de verdade.
- Se um bug nas parcelas confunde o cliente final dele.
- Se o cartão dele recusar e a cobrança falhar mais de uma vez.

---

## Carla — Estúdio pequeno com assistente, 30-45 anos (persona secundária)

**Quem é**
- Casal ou dupla de fotógrafos, ou fotógrafo + assistente administrativo.
- 100–200 eventos por ano. Faturamento R$ 240k–R$ 600k.
- Quer separar "Carla gerencia clientes" de "João fotografa".

**Por que ainda não é primária na v1**
- v1 não tem multi-usuário por conta. Carla compartilha login com João.
- Adicionar multi-usuário cedo demais infla escopo e atrasa Marcos.
- Decisão: Carla é atendida com workaround (login compartilhado) até a Fase 7
  (pós-GA), quando entra o plano Agência.

**O que ela precisa que Marcos não precisa**
- Atribuição de evento a um fotógrafo específico.
- Comissão por evento.
- Histórico de quem alterou o quê.

Tudo isso fica para depois.

---

## Cliente Final — Pessoa que contratou o fotógrafo

**Quem é**
- Noiva, mãe de criança, formando, gestante, empresa contratante.
- Idade muito variada (22-60), nem sempre digital.
- Vai entrar no Fotiva 2-3 vezes na vida: ver galeria, escolher fotos,
  baixar.

**O que ela precisa**
1. Link que funciona no celular dela sem instalar nada.
2. Senha simples (não exigir letra maiúscula nem caractere especial).
3. Ver fotos com qualidade boa (não pixelizadas, mas com marca d'água).
4. Selecionar suas favoritas com 1 toque.
5. Falar com o fotógrafo (botão WhatsApp grande).
6. Baixar (se o fotógrafo liberou).

**O que ela NÃO precisa**
- Conta no Fotiva.
- App instalado.
- Saber o que é Pixieset.
- Saber que existe Fotiva. Para ela, é "o sistema do meu fotógrafo".

**Princípio:** a página de galeria do cliente final deve passar despercebida
como "ferramenta". Branding do fotógrafo é o que aparece — o nosso logo fica
discreto no rodapé.

---

## Anti-persona — Fotógrafo amador / hobbyist

Quem fez 3 ensaios pagos no ano. Ele:

- Não vai pagar R$ 29/mês de assinatura.
- Vai usar o trial, criar 2 eventos, sumir.
- Vai abrir ticket pedindo features grátis.
- Vai dar nota baixa na review se cobrarmos.

**Decisão:** não otimizamos onboarding, marketing nem feature set para ele.
Trial 14 dias e ele filtra sozinho.

---

## Anti-persona — Agência grande (10+ fotógrafos)

Estúdios grandes que precisam de RBAC complexo, faturamento corporativo,
SSO, multi-marca. Eles:

- Pagariam bem.
- Exigiriam features que atrapalham a UX do Marcos.
- Comprariam em ciclo de 6 meses.

**Decisão:** não buscamos eles. Se aparecerem, vão na fila e podem virar plano
Enterprise depois de 1.000 MAUs Marcos.
