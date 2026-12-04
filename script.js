// ====================== CONFIGURAÇÃO ======================
// Senha padrão do organizador: "familia2025"
// Para trocar a senha, abra esta página, aperte F12 → Console, rode:
//   await hashPassword("sua-nova-senha")
// Copie o texto gerado e cole no lugar do valor abaixo.
const ADMIN_PASSWORD_HASH =
  "de52549176f4fd70eba83dee74855b310e1ac653d712562c4a0fe51200b8dff1";

// ====================== ESTADO ======================
let sorteioData = null; // { pares: { "Nome": "NomeSorteado", ... } }
let dbRef = null;
let dbDisponivel = false;

// A chave de acesso fica na parte do link depois de "#k=" (nunca é enviada
// para nenhum servidor, só o navegador de quem abre o link a conhece).
// Sem ela, o site não tenta ler nem gravar nada no banco de dados — e o
// próprio Firebase recusa qualquer tentativa com a chave errada.
function obterChaveDeAcesso() {
  const hash = window.location.hash.replace(/^#/, "");
  const params = new URLSearchParams(hash);
  return params.get("k") || "";
}

const chaveDeAcesso = obterChaveDeAcesso();

try {
  if (
    chaveDeAcesso &&
    typeof firebase !== "undefined" &&
    firebase.apps &&
    firebase.apps.length
  ) {
    dbRef = firebase.database().ref("s/" + chaveDeAcesso + "/sorteio");
    dbDisponivel = true;
  }
} catch (e) {
  dbDisponivel = false;
}

// ====================== UTIL ======================
async function hashPassword(text) {
  const enc = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", enc);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
window.hashPassword = hashPassword; // utilitário exposto para gerar nova senha no console

function showScreen(name) {
  document.querySelectorAll(".screen").forEach((el) => {
    el.classList.toggle("is-active", el.dataset.screen === name);
  });
}

function sortearDerangement(nomes) {
  // Embaralha garantindo que ninguém tire o próprio nome.
  let tentativa;
  let tentativas = 0;
  do {
    tentativa = [...nomes];
    for (let i = tentativa.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [tentativa[i], tentativa[j]] = [tentativa[j], tentativa[i]];
    }
    tentativas++;
  } while (
    tentativa.some((n, i) => n === nomes[i]) &&
    tentativas < 500
  );
  const pares = {};
  nomes.forEach((nome, i) => (pares[nome] = tentativa[i]));
  return pares;
}

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms)),
  ]);
}

async function carregarDados() {
  sorteioData = null;
  if (!dbDisponivel) return;
  try {
    const snap = await withTimeout(dbRef.once("value"), 8000);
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
    empty.textContent =
      "Este link está incompleto. Peça ao organizador o link certo do sorteio.";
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

document.getElementById("btn-open-admin").addEventListener("click", () => {
  document.getElementById("input-password").value = "";
  document.getElementById("admin-login-error").classList.add("hidden");
  showScreen("admin-login");
});

document.getElementById("btn-admin-cancel").addEventListener("click", () => {
  showScreen("select");
});

document.getElementById("form-admin-login").addEventListener("submit", async (e) => {
  e.preventDefault();
  const senha = document.getElementById("input-password").value;
  const hash = await hashPassword(senha);
  if (hash === ADMIN_PASSWORD_HASH) {
    document.getElementById("input-names").value = "";
    document.getElementById("admin-error").classList.add("hidden");
    showScreen("admin");
  } else {
    document.getElementById("admin-login-error").classList.remove("hidden");
  }
});

document.getElementById("btn-admin-logout").addEventListener("click", () => {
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

  if (!chaveDeAcesso) {
    errorEl.textContent =
      "Este link está incompleto. Abra a página pelo link completo do sorteio (com #k=... no final) antes de sortear.";
    errorEl.classList.remove("hidden");
    return;
  }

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
  errorEl.classList.add("hidden");

  const submitBtn = e.target.querySelector('button[type="submit"]');
  submitBtn.disabled = true;
  submitBtn.textContent = "Sorteando...";

  try {
    const pares = sortearDerangement(nomes);
    const novoSorteio = { pares, criadoEm: new Date().toISOString() };
    await withTimeout(dbRef.set(novoSorteio), 8000);
    sorteioData = novoSorteio;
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

// ====================== INICIALIZAÇÃO ======================

(async function init() {
  await carregarDados();
  popularSelect();
  showScreen("select");
})();
