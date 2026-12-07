// ====================== ESTADO ======================
let sorteioData = null; // { pares: { "Nome": "NomeSorteado", ... } }
let dbDisponivel = false;
let avisoExclusaoOrganizador = false;

// A chave de acesso fica na parte do link depois de "#k=" (nunca é enviada
// para nenhum servidor, só o navegador de quem abre o link a conhece).
// Sem ela, o site não tenta ler nem gravar nada no banco de dados — e o
// próprio Firebase recusa qualquer tentativa sem uma chave válida.
// Cada organizador cria a sua própria chave na hora de sortear pela primeira
// vez, o que permite vários sorteios independentes no mesmo site.
function obterChaveDeAcesso() {
  const hash = window.location.hash.replace(/^#/, "");
  const params = new URLSearchParams(hash);
  return params.get("k") || "";
}

let chaveDeAcesso = obterChaveDeAcesso();

try {
  dbDisponivel = !!(
    typeof firebase !== "undefined" &&
    firebase.apps &&
    firebase.apps.length
  );
} catch (e) {
  dbDisponivel = false;
}

function obterRefSorteio(chave) {
  return firebase.database().ref("s/" + chave + "/sorteio");
}

function gerarNovaChave() {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  const alfabeto = "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let chave = "";
  for (let i = 0; i < bytes.length; i++) {
    chave += alfabeto[bytes[i] % alfabeto.length];
  }
  return chave;
}

function linkCompleto(chave) {
  return window.location.origin + window.location.pathname + "#k=" + chave;
}

// ====================== UTIL ======================
async function hashPassword(text) {
  const enc = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", enc);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function showScreen(name) {
  document.querySelectorAll(".screen").forEach((el) => {
    el.classList.toggle("is-active", el.dataset.screen === name);
  });
}

function sortearDerangement(nomes, paresProibidos) {
  // Embaralha garantindo que: ninguém tire o próprio nome, ninguém tire e
  // seja tirado pela mesma pessoa (sorteio cruzado) e nenhum par proibido
  // (ex.: cônjuges) tire um ao outro.
  const MAX_TENTATIVAS = 4000;
  let tentativa;
  let tentativas = 0;
  let valido = false;

  while (!valido && tentativas < MAX_TENTATIVAS) {
    tentativa = [...nomes];
    for (let i = tentativa.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [tentativa[i], tentativa[j]] = [tentativa[j], tentativa[i]];
    }
    tentativas++;

    const pares = {};
    nomes.forEach((nome, i) => (pares[nome] = tentativa[i]));

    valido = true;
    for (const nome of nomes) {
      const tirado = pares[nome];
      if (tirado === nome) { valido = false; break; } // próprio nome
      if (pares[tirado] === nome) { valido = false; break; } // sorteio cruzado
      if (paresProibidos.has(nome + "|" + tirado)) { valido = false; break; } // par proibido
    }
  }

  if (!valido) return null; // não foi possível respeitar todas as restrições

  const pares = {};
  nomes.forEach((nome, i) => (pares[nome] = tentativa[i]));
  return pares;
}

// ====================== GRUPOS (pares proibidos) ======================
// Em vez de digitar os nomes de novo, o organizador cria grupos (ex.: uma
// família) e vai adicionando quantos nomes quiser em cada um, escolhidos de
// uma listinha preenchida automaticamente com os nomes já cadastrados.
// Ninguém dentro de um grupo tira outra pessoa do mesmo grupo.

function nomesDaLista() {
  return document
    .getElementById("input-names")
    .value.split("\n")
    .map((n) => n.trim())
    .filter((n) => n.length > 0);
}

function nomesNoGrupo(grupoEl) {
  return Array.from(grupoEl.querySelectorAll(".chip")).map((c) => c.dataset.nome);
}

function atualizarSelectDoGrupo(grupoEl) {
  const usados = nomesNoGrupo(grupoEl);
  const select = grupoEl.querySelector("select");
  const disponiveis = nomesDaLista().filter((n) => !usados.includes(n));

  select.innerHTML = "";
  const optVazia = document.createElement("option");
  optVazia.value = "";
  optVazia.textContent = disponiveis.length ? "Adicionar nome..." : "Nenhum nome disponível";
  select.appendChild(optVazia);
  disponiveis.forEach((nome) => {
    const opt = document.createElement("option");
    opt.value = nome;
    opt.textContent = nome;
    select.appendChild(opt);
  });
}

function adicionarChipNoGrupo(grupoEl, nome) {
  const chip = document.createElement("span");
  chip.className = "chip";
  chip.dataset.nome = nome;

  const texto = document.createTextNode(nome);
  const remover = document.createElement("button");
  remover.type = "button";
  remover.className = "chip-remove";
  remover.textContent = "×";
  remover.setAttribute("aria-label", "Remover " + nome + " do grupo");
  remover.addEventListener("click", () => {
    chip.remove();
    atualizarSelectDoGrupo(grupoEl);
  });

  chip.appendChild(texto);
  chip.appendChild(remover);
  grupoEl.querySelector(".couple-group-chips").appendChild(chip);
}

function criarGrupo() {
  const grupo = document.createElement("div");
  grupo.className = "couple-group";

  const chips = document.createElement("div");
  chips.className = "couple-group-chips";

  const addRow = document.createElement("div");
  addRow.className = "couple-group-add";

  const select = document.createElement("select");
  select.addEventListener("change", () => {
    if (!select.value) return;
    adicionarChipNoGrupo(grupo, select.value);
    atualizarSelectDoGrupo(grupo);
  });

  const removerGrupo = document.createElement("button");
  removerGrupo.type = "button";
  removerGrupo.className = "couple-remove-group";
  removerGrupo.textContent = "Remover grupo";
  removerGrupo.addEventListener("click", () => grupo.remove());

  addRow.appendChild(select);
  addRow.appendChild(removerGrupo);
  grupo.appendChild(chips);
  grupo.appendChild(addRow);
  document.getElementById("couples-list").appendChild(grupo);

  atualizarSelectDoGrupo(grupo);
}

function atualizarSelectsDeCasais() {
  // Quando a lista de nomes muda: remove dos grupos quem não está mais
  // cadastrado e atualiza as opções disponíveis em cada select.
  const nomesValidos = nomesDaLista();
  document.querySelectorAll("#couples-list .couple-group").forEach((grupo) => {
    grupo.querySelectorAll(".chip").forEach((chip) => {
      if (!nomesValidos.includes(chip.dataset.nome)) chip.remove();
    });
    atualizarSelectDoGrupo(grupo);
  });
}

function limparCasais() {
  document.getElementById("couples-list").innerHTML = "";
}

function obterParesProibidos() {
  const proibidos = new Set();
  document.querySelectorAll("#couples-list .couple-group").forEach((grupo) => {
    const nomes = nomesNoGrupo(grupo);
    for (let i = 0; i < nomes.length; i++) {
      for (let j = i + 1; j < nomes.length; j++) {
        proibidos.add(nomes[i] + "|" + nomes[j]);
        proibidos.add(nomes[j] + "|" + nomes[i]);
      }
    }
  });
  return { proibidos, avisos: [] };
}

document.getElementById("btn-add-couple").addEventListener("click", () => {
  criarGrupo();
});

document.getElementById("input-names").addEventListener("input", atualizarSelectsDeCasais);

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms)),
  ]);
}

async function carregarDados() {
  sorteioData = null;
  if (!dbDisponivel || !chaveDeAcesso) return;
  try {
    const snap = await withTimeout(obterRefSorteio(chaveDeAcesso).once("value"), 8000);
    const val = snap.val();
    if (val && val.pares && Object.keys(val.pares).length) {
      sorteioData = val;
    }
  } catch (e) {
    sorteioData = null;
  }
}

function popularSelect() {
  const select = document.getElementById("input-name");
  const empty = document.getElementById("select-empty");
  const loading = document.getElementById("select-loading");
  const form = document.getElementById("form-select");
  loading.classList.add("hidden");

  select.innerHTML = '<option value="" disabled selected>Selecione...</option>';

  if (!chaveDeAcesso) {
    empty.textContent = avisoExclusaoOrganizador
      ? "Cadastro de organizador apagado. Esse link não funciona mais — clique em \"Sou organizador\" pra criar um sorteio novo."
      : "Nenhum sorteio aberto por aqui ainda. Peça ao organizador o link do sorteio, ou clique em \"Sou organizador\" pra criar um novo.";
    avisoExclusaoOrganizador = false;
    empty.classList.remove("hidden");
    form.classList.add("hidden");
    return;
  }

  if (!dbDisponivel) {
    empty.textContent =
      "A configuração do banco de dados ainda não foi concluída. Veja o README.md (firebase-config.js).";
    empty.classList.remove("hidden");
    form.classList.add("hidden");
    return;
  }

  const nomes = sorteioData && sorteioData.pares ? Object.keys(sorteioData.pares) : [];
  if (!nomes.length) {
    empty.textContent =
      "O sorteio ainda não foi feito. Peça ao organizador pra cadastrar os nomes e sortear.";
    empty.classList.remove("hidden");
    form.classList.add("hidden");
    return;
  }
  empty.classList.add("hidden");
  form.classList.remove("hidden");
  nomes
    .sort((a, b) => a.localeCompare(b, "pt-BR"))
    .forEach((nome) => {
      const opt = document.createElement("option");
      opt.value = nome;
      opt.textContent = nome;
      select.appendChild(opt);
    });
}

// ====================== EVENTOS: seleção / revelação ======================

document.getElementById("form-select").addEventListener("submit", (e) => {
  e.preventDefault();
  const nome = document.getElementById("input-name").value;
  if (!nome || !sorteioData || !sorteioData.pares[nome]) return;

  document.getElementById("reveal-who").textContent = nome;
  document.getElementById("reveal-name").textContent = sorteioData.pares[nome];
  showScreen("reveal");
});

document.getElementById("btn-back").addEventListener("click", async () => {
  document.getElementById("input-name").value = "";
  document.getElementById("select-loading").classList.remove("hidden");
  await carregarDados();
  popularSelect();
  showScreen("select");
});

// ====================== EVENTOS: organizador ======================
// Cada link (chave) tem sua própria senha de organizador, guardada só como
// hash no banco de dados (nunca em texto puro). Na primeira vez que alguém
// clica em "Sou organizador" num link sem senha ainda, o site pede pra criar
// uma; depois disso, pede login com essa senha.

async function mostrarTelaDeAcessoOrganizador() {
  if (!dbDisponivel) {
    document.getElementById("admin-register-error").textContent =
      "O banco de dados não está configurado. Veja o README.md (firebase-config.js).";
    document.getElementById("admin-register-error").classList.remove("hidden");
    showScreen("admin-register");
    return;
  }

  let temSenha = false;
  if (chaveDeAcesso) {
    try {
      const snap = await withTimeout(
        firebase.database().ref("s/" + chaveDeAcesso + "/senha").once("value"),
        8000
      );
      temSenha = !!snap.val();
    } catch (e) {
      temSenha = false;
    }
  }

  if (temSenha) {
    document.getElementById("input-password").value = "";
    document.getElementById("admin-login-error").classList.add("hidden");
    showScreen("admin-login");
  } else {
    document.getElementById("input-register-password").value = "";
    document.getElementById("input-register-password-confirm").value = "";
    document.getElementById("admin-register-error").classList.add("hidden");
    showScreen("admin-register");
  }
}

document.getElementById("btn-open-admin").addEventListener("click", () => {
  mostrarTelaDeAcessoOrganizador();
});

document.getElementById("btn-admin-cancel").addEventListener("click", () => {
  showScreen("select");
});

document.getElementById("btn-admin-register-cancel").addEventListener("click", () => {
  showScreen("select");
});

document.getElementById("form-admin-login").addEventListener("submit", async (e) => {
  e.preventDefault();
  const errorEl = document.getElementById("admin-login-error");
  const senha = document.getElementById("input-password").value;
  const submitBtn = e.target.querySelector('button[type="submit"]');
  submitBtn.disabled = true;
  submitBtn.textContent = "Entrando...";

  try {
    const hash = await hashPassword(senha);
    const snap = await withTimeout(
      firebase.database().ref("s/" + chaveDeAcesso + "/senha").once("value"),
      8000
    );
    const hashSalvo = snap.val();
    if (hashSalvo && hash === hashSalvo) {
      document.getElementById("input-names").value = "";
      limparCasais();
      document.getElementById("admin-error").classList.add("hidden");
      document.getElementById("admin-delete-confirm").classList.add("hidden");
      showScreen("admin");
    } else {
      errorEl.textContent = "Senha incorreta.";
      errorEl.classList.remove("hidden");
    }
  } catch (err) {
    errorEl.textContent = "Não foi possível verificar a senha. Confira sua conexão.";
    errorEl.classList.remove("hidden");
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Entrar";
  }
});

document.getElementById("form-admin-register").addEventListener("submit", async (e) => {
  e.preventDefault();
  const errorEl = document.getElementById("admin-register-error");
  const senha = document.getElementById("input-register-password").value;
  const confirmar = document.getElementById("input-register-password-confirm").value;

  if (senha.length < 4) {
    errorEl.textContent = "Use uma senha com pelo menos 4 caracteres.";
    errorEl.classList.remove("hidden");
    return;
  }
  if (senha !== confirmar) {
    errorEl.textContent = "As senhas não coincidem.";
    errorEl.classList.remove("hidden");
    return;
  }
  if (!dbDisponivel) {
    errorEl.textContent =
      "O banco de dados não está configurado. Veja o README.md (firebase-config.js).";
    errorEl.classList.remove("hidden");
    return;
  }
  errorEl.classList.add("hidden");

  const submitBtn = e.target.querySelector('button[type="submit"]');
  submitBtn.disabled = true;
  submitBtn.textContent = "Cadastrando...";

  try {
    const chave = chaveDeAcesso || gerarNovaChave();
    const hash = await hashPassword(senha);
    await withTimeout(
      firebase.database().ref("s/" + chave + "/senha").set(hash),
      8000
    );
    chaveDeAcesso = chave;
    window.location.hash = "k=" + chave;
    document.getElementById("input-names").value = "";
    limparCasais();
    document.getElementById("admin-error").classList.add("hidden");
    document.getElementById("admin-delete-confirm").classList.add("hidden");
    showScreen("admin");
  } catch (err) {
    errorEl.textContent =
      "Não foi possível cadastrar. Confira sua conexão e a configuração do Firebase.";
    errorEl.classList.remove("hidden");
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Cadastrar e continuar";
  }
});

document.getElementById("btn-admin-logout").addEventListener("click", () => {
  showScreen("select");
});

document.getElementById("btn-admin-delete").addEventListener("click", () => {
  document.getElementById("admin-delete-confirm").classList.remove("hidden");
});

document.getElementById("btn-admin-delete-cancel").addEventListener("click", () => {
  document.getElementById("admin-delete-confirm").classList.add("hidden");
});

document.getElementById("btn-admin-delete-confirm").addEventListener("click", async () => {
  const btn = document.getElementById("btn-admin-delete-confirm");
  btn.disabled = true;
  btn.textContent = "Apagando...";
  try {
    await withTimeout(firebase.database().ref("s/" + chaveDeAcesso).remove(), 8000);
  } catch (e) {
    // Mesmo se der erro de conexão, segue em frente pra não travar o organizador na tela.
  }
  chaveDeAcesso = "";
  window.location.hash = "";
  avisoExclusaoOrganizador = true;
  document.getElementById("admin-delete-confirm").classList.add("hidden");
  btn.disabled = false;
  btn.textContent = "Sim, apagar tudo";
  await carregarDados();
  popularSelect();
  showScreen("select");
});

document.getElementById("btn-admin-done-exit").addEventListener("click", async () => {
  document.getElementById("select-loading").classList.remove("hidden");
  await carregarDados();
  popularSelect();
  showScreen("select");
});

document.getElementById("form-admin").addEventListener("submit", async (e) => {
  e.preventDefault();
  const errorEl = document.getElementById("admin-error");

  if (!dbDisponivel) {
    errorEl.textContent =
      "O banco de dados não está configurado. Veja o README.md (firebase-config.js).";
    errorEl.classList.remove("hidden");
    return;
  }

  const raw = document.getElementById("input-names").value;
  const nomes = raw
    .split("\n")
    .map((n) => n.trim())
    .filter((n) => n.length > 0);

  const unicos = new Set(nomes);
  if (nomes.length < 3) {
    errorEl.textContent = "Cadastre pelo menos 3 participantes.";
    errorEl.classList.remove("hidden");
    return;
  }
  if (unicos.size !== nomes.length) {
    errorEl.textContent = "Há nomes repetidos — use um nome diferente pra cada participante.";
    errorEl.classList.remove("hidden");
    return;
  }

  const { proibidos, avisos } = obterParesProibidos();
  if (avisos.length) {
    errorEl.textContent = avisos.join(" ");
    errorEl.classList.remove("hidden");
    return;
  }
  errorEl.classList.add("hidden");

  const submitBtn = e.target.querySelector('button[type="submit"]');
  submitBtn.disabled = true;
  submitBtn.textContent = "Sorteando...";

  try {
    const pares = sortearDerangement(nomes, proibidos);
    if (!pares) {
      errorEl.textContent =
        "Não foi possível sortear respeitando todas as restrições de casais. Tente remover alguma restrição ou cadastre mais participantes.";
      errorEl.classList.remove("hidden");
      return;
    }

    // Cada organizador tem sua própria chave: se ainda não existir uma
    // (primeiro sorteio deste evento), cria uma nova agora.
    const chave = chaveDeAcesso || gerarNovaChave();

    const novoSorteio = { pares, criadoEm: new Date().toISOString() };
    await withTimeout(obterRefSorteio(chave).set(novoSorteio), 8000);

    chaveDeAcesso = chave;
    window.location.hash = "k=" + chave;
    sorteioData = novoSorteio;

    document.getElementById("admin-done-link").value = linkCompleto(chave);
    showScreen("admin-done");
  } catch (err) {
    errorEl.textContent =
      "Não foi possível salvar o sorteio. Confira sua conexão e a configuração do Firebase.";
    errorEl.classList.remove("hidden");
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Sortear";
  }
});

document.getElementById("btn-admin-copy-link").addEventListener("click", async () => {
  const input = document.getElementById("admin-done-link");
  const btn = document.getElementById("btn-admin-copy-link");
  try {
    await navigator.clipboard.writeText(input.value);
  } catch (e) {
    input.select();
    document.execCommand("copy");
  }
  const textoOriginal = btn.textContent;
  btn.textContent = "Copiado!";
  setTimeout(() => (btn.textContent = textoOriginal), 1800);
});

// ====================== INICIALIZAÇÃO ======================

(async function init() {
  await carregarDados();
  popularSelect();
  showScreen("select");
})();
