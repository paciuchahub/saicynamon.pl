/*
  SAICYNAMON.PL — frontend
  UZUPEŁNIJ API_BASE adresem wdrożonego backendu.
  Nie wpisuj tu haseł administratora ani sekretów API.
*/
const API_BASE = "https://TWOJ-WORKER.workers.dev";
let pendingNick = "";
let toastTimer;

const $ = (id) => document.getElementById(id);
const showToast = (message) => {
  const el = $("toast"); el.textContent = message; el.classList.remove("hidden");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.add("hidden"), 4200);
};
const api = async (path, options = {}) => {
  if (API_BASE.includes("TWOJ-WORKER")) throw new Error("Najpierw skonfiguruj adres API w pliku script.js.");
  const response = await fetch(API_BASE + path, {
    method: options.method || "GET",
    credentials: "include",
    headers: {"Content-Type":"application/json", ...(options.headers || {})},
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Wystąpił błąd połączenia.");
  return data;
};
const run = async (fn) => { try { await fn(); } catch (e) { showToast(e.message || "Coś poszło nie tak."); } };

async function refreshAccount() {
  const data = await api("/api/me");
  $("balance").innerHTML = `${Number(data.coins).toLocaleString("pl-PL")} <small>SC</small>`;
  $("accountStatus").textContent = "Konto połączone z serwerem.";
  $("loggedNick").textContent = data.nick;
  $("loginPanel").classList.add("hidden");
  $("logoutBtn").classList.remove("hidden");
}
$("year").textContent = new Date().getFullYear();

$("startLoginForm").addEventListener("submit", e => {
  e.preventDefault(); pendingNick = $("playerNick").value.trim();
  run(async () => {
    await api("/api/login/start", {method:"POST", body:{nick:pendingNick}});
    $("verifyForm").classList.remove("hidden");
    showToast("Kod wysłany do Ciebie w grze. Wpisz go poniżej.");
  });
});
$("verifyForm").addEventListener("submit", e => {
  e.preventDefault();
  run(async () => {
    await api("/api/login/verify", {method:"POST", body:{nick:pendingNick, code:$("loginCode").value.trim()}});
    await refreshAccount(); showToast("Zalogowano pomyślnie.");
  });
});
document.querySelectorAll(".buy-btn").forEach(btn => btn.addEventListener("click", () => run(async () => {
  if (!confirm(`Kupić rangę ${btn.dataset.rank.toUpperCase()}?`)) return;
  await api("/api/shop/buy", {method:"POST", body:{rank:btn.dataset.rank}});
  await refreshAccount(); showToast("Zakup przyjęty! Ranga zostanie nadana przez serwer.");
})));
$("logoutBtn").addEventListener("click", () => run(async () => {
  await api("/api/logout", {method:"POST"}); location.reload();
}));
$("adminOpen").addEventListener("click", () => $("adminModal").classList.remove("hidden"));
$("adminClose").addEventListener("click", () => $("adminModal").classList.add("hidden"));
$("adminModal").addEventListener("click", e => { if(e.target === $("adminModal")) $("adminModal").classList.add("hidden"); });
$("adminLoginForm").addEventListener("submit", e => {
  e.preventDefault();
  run(async () => {
    await api("/api/admin/login", {method:"POST", body:{username:$("adminUser").value, password:$("adminPass").value}});
    $("adminLoginForm").classList.add("hidden"); $("adminTools").classList.remove("hidden");
    showToast("Zalogowano do panelu administratora.");
  });
});
$("grantForm").addEventListener("submit", e => {
  e.preventDefault();
  run(async () => {
    await api("/api/admin/grant", {method:"POST", body:{nick:$("grantNick").value.trim(), amount:Number($("grantAmount").value), reason:$("grantReason").value.trim()}});
    $("grantForm").reset(); showToast("Zlecono doładowanie konta.");
  });
});
$("adminLogout").addEventListener("click", () => run(async () => {
  await api("/api/admin/logout", {method:"POST"});
  $("adminTools").classList.add("hidden"); $("adminLoginForm").classList.remove("hidden");
  $("adminPass").value = ""; showToast("Wylogowano administratora.");
}));
