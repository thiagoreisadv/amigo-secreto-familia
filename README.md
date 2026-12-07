# Amigo Secreto da Família

Site estático para o sorteio de amigo secreto. Cada organizador acessa o **mesmo endereço do site** (sem nada extra no final), faz o sorteio, e aí sim o site **gera automaticamente um link exclusivo** pra ele mandar pra sua família/grupo. Cada pessoa que recebe o link escolhe o próprio nome (ou o de quem for responsável) e vê só o seu resultado. Dá pra reabrir e trocar de nome quantas vezes quiser — sem travar.

O sorteio é salvo num banco de dados gratuito (Firebase Realtime Database): quando o organizador sorteia, o resultado já aparece na hora pra quem abrir o link, em qualquer aparelho — sem precisar publicar nada de novo.

Como cada sorteio cria sua própria chave, **o mesmo site aceita vários organizadores independentes** ao mesmo tempo (ex.: um pra cada lado da família) — cada um com seu link, seus participantes e seu resultado, sem um ver o do outro.

## Como funciona o link

- Pra **criar um sorteio novo**: entre no endereço normal do site (sem nada depois da barra) e clique em "Sou organizador". Como ainda não existe senha pra esse link, o site pede pra você **criar uma senha de organizador** na hora (veja "Senha do organizador" abaixo). Depois é só cadastrar os nomes. Ao clicar em **Sortear**, o site mostra uma tela com o link pronto — é só copiar e mandar pra família.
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
3. Se for a primeira vez nesse link, crie uma senha (e confirme). Se já existe senha cadastrada, é só digitar ela pra entrar.
4. Cole a lista de nomes (um por linha, pelo menos 3, sem repetir).
5. Se quiser, clique em "+ Novo grupo" e escolha, na listinha, os nomes que não podem se tirar entre si (ex.: esposo, esposa e filho no mesmo grupo).
6. Clique em **Sortear**.
7. Pronto — aparece o link pronto pra copiar e mandar pra família. A tela não mostra os pares, nem pra você.

## 5. Senha do organizador

Cada link/sorteio tem sua própria senha, criada pelo próprio organizador na primeira vez que acessa aquele link — não existe mais uma senha única fixa pra todo mundo. A senha fica guardada só como hash (texto embaralhado, irreversível) dentro do Firebase, no mesmo lugar do sorteio daquele link; nunca em texto puro e nunca no código do site.

- **Usar depois**: guarde a senha em algum lugar seu (gerenciador de senhas, bloco de notas) — é com ela que você entra de novo mais tarde pra conferir ou refazer aquele sorteio.
- **Esqueceu a senha**: não tem como recuperar (ela não é salva em lugar nenhum legível). A única saída é apagar o cadastro (próxima seção) e criar um sorteio novo, com link novo.
- **Apagar o cadastro de organizador**: dentro da área do organizador (depois de logado), tem um link "Apagar cadastro de organizador" no rodapé da tela. Isso apaga a senha **e** todo o sorteio feito naquele link — ele para de funcionar pra sempre. Use só se tiver certeza.

## 6. Se um link vazar

Troque a senha: apague o cadastro de organizador daquele link (seção acima) e crie um sorteio novo — ele vai gerar uma chave nova, sem ligação com a antiga, e você manda o link novo pra família.

## Observação sobre segurança

O link com a chave (`#k=...`) já funciona como uma camada de proteção: só quem tem o link completo consegue acessar os dados daquele sorteio no banco (o Firebase recusa no nível do banco de dados qualquer tentativa fora da chave exata, não é só uma proteção na tela). Além disso, a área de organizador tem sua própria senha por link, criada por quem organiza — isso impede que alguém que só tem o link da família (pra ver seu amigo secreto) também consiga entrar como organizador e refazer o sorteio. Isso foi combinado como aceitável, já que o uso é entre família, por confiança — não é um sistema de login de verdade com recuperação de senha, múltiplos fatores, etc.
