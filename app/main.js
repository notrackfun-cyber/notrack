import { biometric } from "./visual.js";
const $ = (q) => document.querySelector(q),
  start = $("#start"),
  info = $("#info"),
  boot = $("#boot");
const bio = biometric($("#print"));
bio.start();
let config,
  account,
  session,
  timer,
  dispose,
  busy = false,
  version = 0;
async function api(name, body = {}) {
  const response = await fetch("/api/" + name, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (data.usd) $("#balance").textContent = data.usd;
  if (!response.ok) throw new Error(data.error || "Access denied.");
  return data;
}
async function end(message) {
  version++;
  clearTimeout(timer);
  dispose?.();
  dispose = null;
  $("#os").hidden = true;
  boot.hidden = false;
  const old = session;
  session = null;
  account = null;
  config = null;
  selectProvider(null);
  disconnect.hidden = true;
  delete start.dataset.sign;
  start.disabled = true;
  $("#wallet").textContent = "Disconnected";
  $("#balance").textContent = "—";
  $("progress").value = 0;
  $("#phase").textContent = "Wallet verification";
  info.textContent = message;
  start.innerHTML = "Connect MetaMask <span>↗</span>";
  const restore = old
    ? bio.dissolve(old.address.slice(0, 8) + "…" + old.address.slice(-6))
    : null;
  await Promise.all([
    api("logout").catch(() => {}),
    new Promise((r) => setTimeout(r, old ? 1150 : 0)),
  ]);
  restore?.();
  start.disabled = false;
}
async function check() {
  const accounts = await provider.request({ method: "eth_accounts" });
  const chain = await provider.request({ method: "eth_chainId" });
  if (
    !account ||
    accounts[0]?.toLowerCase() !== account.toLowerCase() ||
    Number(chain) !== config.chain
  )
    throw new Error("Wallet or chain changed.");
}
async function refresh() {
  if (!session) return;
  const prev = session;
  try {
    await check();
    const result = await api("status");
    if (session !== prev) return;
    if (result.address.toLowerCase() !== account.toLowerCase())
      throw new Error();
    Object.assign(session, result);
    $("#tokens").textContent = session.usd;
    timer = setTimeout(refresh, 60000);
  } catch {
    if (session === prev)
      end("Verification expired or unavailable. Reconnect your wallet.");
  }
}
let provider, metamask;
const disconnect = $("#disconnect");
// Use the named extension announcement, never the default injected wallet.
window.addEventListener("eip6963:announceProvider", ({ detail }) => {
  if (
    detail?.info?.rdns === "io.metamask" &&
    typeof detail.provider?.request === "function"
  ) {
    metamask = detail.provider;
  }
});
function discover() {
  window.dispatchEvent(new Event("eip6963:requestProvider"));
}
discover();
const changed = () => {
  if (account) end("Wallet changed. Connect again.");
};
function selectProvider(next) {
  for (const name of ["accountsChanged", "chainChanged", "disconnect"]) {
    provider?.removeListener?.(name, changed);
    next?.on?.(name, changed);
  }
  provider = next;
}
disconnect.onclick = () => end("Wallet disconnected from this session.");
async function eligibility() {
  config = await api("config");
  if (!config.ready) {
    info.textContent =
      "Wallet connected. Entry is locked until the NOTRACK contract and USD price feed are configured.";
    return false;
  }
  if (
    Number(await provider.request({ method: "eth_chainId" })) !== config.chain
  ) {
    info.textContent =
      "Switch your wallet to chain " + config.chain + " and reconnect.";
    return false;
  }
  return true;
}
start.onclick = connect;
async function connect() {
  if (busy) return;
  busy = true;
  start.disabled = true;
  const attempt = version;
  try {
    if (!account) {
      discover();
      if (!metamask)
        throw new Error(
          "Install or enable the MetaMask browser extension, then try again.",
        );
      selectProvider(metamask);
      info.textContent = "Approve the connection in MetaMask.";
      const [address] = await provider.request({
        method: "eth_requestAccounts",
      });
      if (!/^0x[0-9a-f]{40}$/i.test(address))
        throw new Error("No valid wallet account selected.");
      if (attempt !== version) return;
      account = address;
      disconnect.hidden = false;
      $("#wallet").textContent = address.slice(0, 6) + "…" + address.slice(-4);
      $("progress").value = 50;
      $("#phase").textContent = "02 / 02 · Wallet connected";
      start.innerHTML = "Verify holdings <span>→</span>";
    }
    if (!config?.ready || start.dataset.sign !== "yes") {
      if (!(await eligibility()) || attempt !== version) return;
      info.textContent =
        "Sign the one-time login message. No payment or token approval.";
      start.dataset.sign = "yes";
      start.innerHTML = "Sign and enter <span>→</span>";
      return;
    }
    await check();
    const { nonce, message } = await api("challenge", {
      address: account,
      chain: config.chain,
    });
    const hex =
      "0x" +
      Array.from(new TextEncoder().encode(message), (v) =>
        v.toString(16).padStart(2, "0"),
      ).join("");
    const signature = await provider.request({
      method: "personal_sign",
      params: [hex, account],
    });
    if (attempt !== version) return;
    info.textContent = "Checking NOTRACK balance and USD price…";
    const result = await api("verify", { nonce, signature });
    await check();
    if (
      attempt !== version ||
      account.toLowerCase() !== result.address.toLowerCase()
    )
      throw new Error("Wallet changed.");
    const { mount } = await import("./workspace.js");
    if (attempt !== version) return;
    session = result;
    dispose = mount(session, config, () =>
      end("Session ended. Connect MetaMask to return."),
    );
    $("progress").value = 100;
    bio.stop();
    boot.hidden = true;
    $("#os").hidden = false;
    timer = setTimeout(refresh, 60000);
  } catch (e) {
    if (version === attempt)
      info.textContent =
        e.code === 4001
          ? "Wallet request declined."
          : e.code === -32002
            ? "A request is pending. Open your wallet extension to continue."
            : e.message || "Wallet connection cancelled.";
  } finally {
    busy = false;
    if (attempt === version) start.disabled = false;
  }
}
window.addEventListener("pageshow", (e) => {
  if (e.persisted && session) end("Sign in again.");
});
document.addEventListener("visibilitychange", () => {
  if (session && !document.hidden) {
    clearTimeout(timer);
    refresh();
  }
});
