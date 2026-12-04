# Amigo Secreto da Família

Site estático para o sorteio de amigo secreto. Um único link pra todo mundo: cada pessoa escolhe o próprio nome (ou o de quem for responsável) e vê só o seu resultado. Dá pra reabrir e trocar de nome quantas vezes quiser — sem travar.

O sorteio é salvo num banco de dados gratuito (Firebase Realtime Database): quando o organizador sorteia, o resultado já aparece na hora pra quem abrir o link, em qualquer aparelho — sem precisar publicar nada de novo.

## O link é a chave

O site só funciona para quem tem o **link completo**, terminando em `#k=...`. Sem essa parte, a página não mostra nada — e mesmo tentando acessar o banco de dados diretamente, o próprio Firebase recusa (a regra de segurança exige essa chave). Então:

- **Mande sempre o link completo**, com o `#k=...` no final, pra família.
- Quem abrir só `https://seu-usuario.github.io/seu-repositorio/` (sem a chave) não vê nada.

**Importante:** a chave de acesso de verdade **não fica neste arquivo nem em nenhum arquivo deste repositório** — como este projeto é público no GitHub, qualquer coisa escrita aqui pode ser vista por qualquer pessoa. A chave foi te passada separadamente (na conversa onde este site foi criado). Guarde-a num lugar seu (bloco de notas, gerenciador de senhas) e monte o link assim:

```
https://SEU-USUARIO.github.io/SEU-REPOSITORIO/#k=SUA-CHAVE-DE-ACESSO
```

(Troque `SEU-USUARIO` e `SEU-REPOSITORIO` pelo endereço real depois de publicar — veja a seção 2 — e `SUA-CHAVE-DE-ACESSO` pela chave que você recebeu.)

## 1. Já está configurado

O projeto Firebase (`amigo-secreto-familia`) e o banco de dados já foram criados e configurados:

- `firebase-config.js` já tem as chaves públicas do projeto (isso é normal e esperado para apps Firebase — essas chaves não são secretas).
- As regras do banco de dados já exigem a chave de acesso secreta pra ler ou escrever (essa chave fica só nas regras do Firebase, nunca no código).

Você só precisa publicar os arquivos no GitHub Pages (próximo passo). Se um dia quiser trocar a chave de acesso (por exemplo, se o link vazar), veja a seção "Trocar a chave de acesso" no fim deste arquivo.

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

O link que você manda pra família é esse endereço **+ `#k=SUA-CHAVE-DE-ACESSO`** no final (veja "O link é a chave" acima).

## 3. Testar no seu computador

```powershell
cd amigo-secreto
python -m http.server 8099
```

Abra `http://localhost:8099/#k=SUA-CHAVE-DE-ACESSO`. Faça um sorteio de teste e confira se, ao selecionar um nome, o resultado aparece.

## 4. Fazer o sorteio (como organizador)

1. Abra o link completo (com `#k=...`).
2. Clique em **"Sou organizador"**.
3. Senha padrão: `familia2025` (veja abaixo como trocar).
4. Cole a lista de nomes (um por linha, pelo menos 3, sem repetir) e clique em **Sortear**.
5. Pronto — o resultado já fica disponível na hora pra quem abrir o link. A tela não mostra os pares, nem pra você.

> Nota: durante o desenvolvimento foi feito um sorteio de teste (Ana, Bruno, Carla, Diego, Eva) pra validar que tudo funciona. Ele será **substituído automaticamente** assim que você fizer o sorteio de verdade.

## 5. Trocar a senha do organizador

Abra `index.html` no navegador, aperte **F12 → Console**, e rode:

```js
await hashPassword("sua-nova-senha")
```

Copie o texto gerado (64 caracteres) e cole no arquivo `script.js`, no lugar do valor de `ADMIN_PASSWORD_HASH`.

## 6. Trocar a chave de acesso (opcional)

Se o link vazar ou você quiser uma chave nova:

1. No [Firebase Console](https://console.firebase.google.com/project/amigo-secreto-familia-7f07a/database/amigo-secreto-familia-7f07a-default-rtdb/rules), troque a chave atual (nos dois lugares, em `.read` e `.write`) por uma nova, em **Regras**, e publique.
2. Avise a família do novo link (com a nova chave depois do `#k=`).

## Observação sobre segurança

Isso não é um sistema de login de verdade — é um link com uma "senha" embutida nele. Quem tiver o link completo acessa; quem não tiver, não acessa (o Firebase recusa no nível do banco de dados, não só na tela). A senha do organizador protege só a *tela* de cadastro de nomes, separadamente. Isso foi combinado como aceitável, já que o uso é entre família, por confiança.
