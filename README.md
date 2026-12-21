# Amigolate — sorteador de amigo chocolate

Site com caixa de bombons, login individual (nome + senha) e roleta escondida.
Cada pessoa só consegue ver quem ela tirou, com a própria senha. Nem o organizador vê o resultado dos outros.

## O que tem aqui

- `public/index.html`: o site (caixa de bombons, login, roleta).
- `api/`: as funções da Vercel (entrar, sortear etc.).
- `lib/store.js`: onde os dados ficam guardados (Supabase ou Upstash Redis, grátis pela Vercel).

Não precisa rodar build. A Vercel instala sozinha o único pacote usado (`postgres`).

## Como colocar no ar na Vercel

1. **Suba a pasta para o GitHub** (um repositório novo com estes arquivos).
   Se preferir sem GitHub: instale a Vercel CLI (`npm i -g vercel`) e rode `vercel` dentro da pasta.
2. **Importe na Vercel:** em vercel.com → *Add New… → Project*, escolha o repositório.
   Em *Framework Preset* deixe **Other**. Não mexa em build nem output. Clique em *Deploy*.
3. **Banco de dados (grátis), use UM destes:**
   - **Supabase:** na aba **Storage** do projeto, conecte o **Supabase**. A Vercel cria sozinha a variável `POSTGRES_URL`.
     A tabela `amigolate_kv` é criada sozinha na primeira vez que alguém abrir o site, sem precisar rodar SQL.
   - **Upstash for Redis:** na aba **Storage**, conecte o **Upstash for Redis**. A Vercel cria `KV_REST_API_URL` e `KV_REST_API_TOKEN`.
4. **Senha do organizador:** em *Settings → Environment Variables*, crie
   `ADMIN_PASSWORD` com a senha do organizador.
   A senha fica só na Vercel, não aparece no código do site.
5. **Faça um novo deploy:** aba *Deployments* → nos três pontinhos do último → *Redeploy*.
   (As variáveis só passam a valer depois disso.)

## Como usar

- **Organizador:** clique em *Entrar*, coloque `gui` no nome e a senha do `ADMIN_PASSWORD`.
  Você entra na caixa como **Guilherme** (participa do sorteio normalmente) e o painel do organizador aparece embaixo da caixa.
- **Turma:** mande o link do site. Cada um clica em *Entrar*, coloca o nome e inventa uma senha. O bombom aparece na caixa.
- **Sortear:** só o organizador vê o botão. Ao sortear, a roleta abre na tela de cada um (ou quando a pessoa entrar).
  A roleta se esconde antes de parar, e o nome só aparece enquanto a pessoa segura o botão "Segure para espiar".
- **Painel:** excluir alguém (×, clique duas vezes), refazer o sorteio, reabrir inscrições.

## Para mudar data ou valor

Em `public/index.html`, procure `30/12` e `R$ 50` (aparecem no topo da página e na linha `const TROCA='30/12',VALOR='R$ 50';`).

## Segurança, em poucas palavras

- Cada participante gera uma chave no próprio navegador, trancada com a senha dele.
- No sorteio, o servidor tranca o nome sorteado com a chave de quem tirou e **não guarda os pares** em lugar nenhum.
- A lista pública só mostra nomes e quem já girou.
- Se alguém esquecer a senha depois do sorteio, não dá para recuperar: exclua a pessoa, reabra as inscrições para ela entrar de novo e refaça o sorteio.
