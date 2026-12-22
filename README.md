# Amigolate · 2.1

Sorteio de amigo secreto com caixa de bombons, giro individual e resultado privado. A troca está marcada para 30/12 e o presente é de R$ 50.

## Envio pelo GitHub

1. Extraia o ZIP. Na pasta principal do projeto do site, coloque as pastas `public`, `api`, `lib` e `tests`, junto com `package.json` e este README. Preserve as pastas e não aninhe os arquivos em outra pasta. O HTML de demonstração não faz parte do site.
2. Confira o repositório e o projeto Vercel antes de confirmar o envio. Um push em uma branch conectada pode levar a uma publicação automática. Uma rotina de compilação Android não faz a publicação deste site. Use a aplicação como um projeto Node com funções e arquivos estáticos, sem comando de build personalizado.
3. Use o mesmo banco e a mesma variável `ADMIN_PASSWORD` da instalação anterior. Não envie senhas, URLs do banco ou arquivos de ambiente ao GitHub. Para testar uma versão isolada, use um banco separado do ambiente real.
4. Ao trocar a versão, peça aos participantes para atualizar a página. A versão 1 aguardava o fim da animação para registrar o giro. A versão 2 só inicia a animação após a confirmação da reserva.

## Banco de dados

- Supabase ou Postgres usa `POSTGRES_URL` ou `DATABASE_URL`. A conexão precisa permitir a criação da tabela `amigolate_kv` caso ela ainda não exista.
- Upstash Redis usa `KV_REST_API_URL` e `KV_REST_API_TOKEN` ou as variáveis equivalentes `UPSTASH_REDIS_REST_*`. A conexão precisa permitir EVAL.
- A instalação preserva as chaves `amg:cfg`, `amg:players` e `amg:sealed` e o formato de login da versão 1. A primeira mudança adiciona uma revisão à configuração. Não limpe o banco. Evite manter duas versões gravando na mesma base.
- A memória é usada somente em desenvolvimento local. Em produção é necessário um banco persistente.

## Roleta em 3D

O navegador desenha a roleta localmente. Mantenha na pasta `public` os arquivos da cena e da trilha. Todo giro confirmado exibe a animação completa, mesmo com a redução de movimento ativada no aparelho. O participante pode silenciar a trilha.

## Uso

- Cada participante entra com seu nome e senha. Na primeira entrada durante as inscrições, a conta e as chaves são criadas. Guarde a senha. Ela é necessária para abrir o resultado.
- O organizador pode usar a área do organizador ou entrar como `gui` com a senha de administração. Mantivemos o cadastro de Guilherme quando o organizador entra durante as inscrições. O sorteio exige três participantes ou mais.
- Cada nome tem um giro por rodada. O organizador gera os pares, e a roleta é apenas a apresentação. Ela não exibe quem foi sorteado. Para ver o nome, segure o botão ou mantenha pressionada a tecla Enter ou Espaço. O nome volta a ficar oculto ao soltar.
- Um giro registrado continua valendo se a aba fechar ou a conexão cair. Entre de novo e use **Consultar resultado** para rever o mesmo nome sem repetir a animação.
- **Refazer sorteio** inicia outra rodada para todos e substitui os resultados. **Reabrir inscrições** cancela a rodada e permite alterar a lista, sem liberar giros até o novo sorteio. Só o organizador pode confirmar essas ações.
- O aplicativo controla giros por cadastro. Antes do sorteio, o organizador deve conferir se há nomes repetidos ou pessoas cadastradas com dois nomes diferentes.

## Manutenção e testes

Edite a data e o valor em `public/index.html` e na explicação em `public/app.js`. Os arquivos de arte estão em `public`. Não altere o algoritmo de identificação nem as chaves para manter os cadastros.

Execute `npm test` ou `node --test tests/giro.test.js` com Node 18 ou superior. O teste usa uma base temporária em memória e verifica concorrência, autenticação, unicidade dos destinatários, consulta, bloqueio de rodadas antigas e nova rodada.
