# Amigo Secreto da Família

Site estático para o sorteio de amigo secreto. Cada organizador acessa o **mesmo endereço do site** (sem nada extra no final), faz o sorteio, e aí sim o site **gera automaticamente um link exclusivo** pra ele mandar pra sua família/grupo. Cada pessoa que recebe o link escolhe o próprio nome (ou o de quem for responsável) e vê só o seu resultado. Dá pra reabrir e trocar de nome quantas vezes quiser — sem travar.

O sorteio é salvo num banco de dados gratuito (Firebase Realtime Database): quando o organizador sorteia, o resultado já aparece na hora pra quem abrir o link, em qualquer aparelho — sem precisar publicar nada de novo.

Como cada sorteio cria sua própria chave, **o mesmo site aceita vários organizadores independentes** ao mesmo tempo (ex.: um pra cada lado da família) — cada um com seu link, seus participantes e seu resultado, sem um ver o do outro.

## Como funciona o link

- Pra **criar um sorteio novo**: entre no endereço normal do site (sem nada depois da barra), clique em "Sou organizador", digite a senha e cadastre os nomes. Ao clicar em **Sortear**, o site mostra uma tela com o link pronto — é só copiar e mandar pra família.
- Pra **participar** de um sorteio já feito: abra o link que o organizador mandou (termina em `#k=...`).
- Quem abrir só `https://seu-usuario.github.io/seu-repositorio/`, sem ter feito nenhum sorteio ainda, só vê a mensagem de que não há sorteio aberto — e não existe nenhuma chave fixa escondida em lugar nenhum: cada chave só existe depois que alguém sorteia, e o próprio Firebase recusa qualquer tentativa de acessar uma chave inexistente ou adivinhada.

## Restrições do sorteio

Além de garantir que ninguém tira o próprio nome, o sorteio automaticamente:

- **Nunca deixa duas pessoas tirarem uma à outra** (se Fulano tira Beltrano, Beltrano não pode tirar Fulano de volta).
- Permite criar **grupos de pessoas que não podem se tirar entre si** (campo opcional na tela de cadastro). Cada grupo pode ter quantos nomes quiser — por exemplo, esposo, esposa e filho no mesmo grupo — e ninguém ali tira outra pessoa do mesmo grupo. Os nomes são escolhidos numa listinha (preenchida a partir da lista de nomes), sem precisar digitar de novo.

Se as restrições forem demais pro número de participantes, o site avisa e pede pra ajustar.

## 1. Já está configurado

O projeto Firebase (`amigo-secreto-familia`) e o banco de dados já foram criados e configurados:

- `firebase-config.js` já tem as chaves públicas do projeto (isso é normal e esperado para apps Firebase — essas chaves não são secretas).
- As regras do banco de dados permitem ler/gravar apenas dentro da chave específica de cada sorteio (cada chave é um texto aleatório grande, só existe depois que alguém sorteia, e ninguém consegue listar ou adivinhar as chaves de outros sorteios).

Você só precisa publicar os arquivos no GitHub Pages (próximo passo).

## 2. Publicar no GitHub Pages

```powershell
git init
git add .
git commit -m "Amigo secreto da familia"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/SEU-REPOSITORIO.git
git push -u origin main
```

No GitHub: **Settings → Pages → Branch: main → pasta raiz (/)** e salve. Em alguns minutos o site fica em `https://SEU-USUARIO.github.io/SEU-REPOSITORIO/`.

Esse é o endereço que qualquer organizador acessa pra **criar** um sorteio novo. O link pra mandar pra cada família é gerado automaticamente depois do sorteio (veja "Como funciona o link" acima).

## 3. Testar no seu computador

```powershell
cd amigo-secreto
python -m http.server 8099
```

Abra `http://localhost:8099/`, clique em "Sou organizador" e faça um sorteio de teste pra conferir se o link é gerado e se, ao abri-lo e selecionar um nome, o resultado aparece.

## 4. Fazer o sorteio (como organizador)

1. Abra o endereço normal do site.
2. Clique em **"Sou organizador"**.
3. Senha padrão: `familia2025` (veja abaixo como trocar).
4. Cole a lista de nomes (um por linha, pelo menos 3, sem repetir).
5. Se quiser, clique em "+ Novo grupo" e escolha, na listinha, os nomes que não podem se tirar entre si (ex.: esposo, esposa e filho no mesmo grupo).
6. Clique em **Sortear**.
7. Pronto — aparece o link pronto pra copiar e mandar pra família. A tela não mostra os pares, nem pra você.

## 5. Trocar a senha do organizador

Abra `index.html` no navegador, aperte **F12 → Console**, e rode:

```js
await hashPassword("sua-nova-senha")
```

Copie o texto gerado (64 caracteres) e cole no arquivo `script.js`, no lugar do valor de `ADMIN_PASSWORD_HASH`.

## 6. Se um link vazar

Como cada sorteio tem sua própria chave, não dá pra "revogar" só uma: a solução é refazer o sorteio (entrando pelo link antigo e clicando em Sortear de novo gera um novo resultado na mesma chave) ou, se preferir recomeçar do zero com link novo, acessar o site pelo endereço normal (sem `#k=...`) e criar um sorteio novo — ele vai gerar outra chave, sem ligação com a antiga.

## Observação sobre segurança

Isso não é um sistema de login de verdade — é um link com uma "senha" embutida nele. Quem tiver o link completo acessa; quem não tiver, não acessa (o Firebase recusa no nível do banco de dados qualquer leitura/escrita fora da chave exata do link, não é só uma proteção na tela). A senha do organizador protege só a *tela* de cadastro de nomes, separadamente. Isso foi combinado como aceitável, já que o uso é entre família, por confiança.
