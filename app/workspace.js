export function mount(session, config, logout) {
  const $ = (q) => document.querySelector(q),
    os = $("#os"),
    view = $("#view");
  const links = new Set(),
    logs = [],
    tabs = [];
  let active,
    notes = "";
  const pages = ["Overview", "Bookmarks", "Notes", "Activity"];
  const button = (text, action) => {
    const b = document.createElement("button");
    b.textContent = text;
    b.onclick = action;
    return b;
  };
  function add(parent, tag, text) {
    const el = document.createElement(tag);
    el.textContent = text;
    parent.append(el);
    return el;
  }
  function open() {
    tabs.push({ stack: ["Overview"], i: 0 });
    active = tabs.length - 1;
    render();
  }
  function visit(page) {
    const tab = tabs[active];
    if (tab.stack[tab.i] !== page) tab.stack.splice(++tab.i, Infinity, page);
    render();
  }
  function render() {
    const tab = tabs[active],
      page = tab.stack[tab.i];
    $("#tabs").replaceChildren();
    tabs.forEach((t, i) => {
      const el = add($("#tabs"), "div", "");
      if (i === active) el.className = "on";
      el.append(
        button(t.stack[t.i], () => {
          active = i;
          render();
        }),
        button("×", () => {
          tabs.splice(i, 1);
          if (active >= tabs.length || active > i) active--;
          if (!tabs.length) open();
          else render();
        }),
      );
    });
    $("#tabs .on").scrollIntoView({ block: "nearest", inline: "nearest" });
    $("#back").disabled = !tab.i;
    $("#forward").disabled = tab.i === tab.stack.length - 1;
    os.classList.remove("menu", "panel");
    view.replaceChildren();
    add(view, "small", "NOTRACK / MEMBER WORKSPACE");
    add(view, "h2", page).className = "nt-display";
    if (page === "Overview") {
      add(view, "p", "Wallet verified · Chain " + config.chain);
      for (const [label, value] of Object.entries({
        Account: session.address,
        "NOTRACK balance": session.balance,
        "USD value at verification": session.usd,
        "Token contract": config.token,
        "USD feed": config.feed,
        "Price updated": new Date(session.updated * 1000).toLocaleString(),
      })) {
        add(view, "small", label);
        add(view, "p", value);
      }
    } else if (page === "Notes") {
      const area = add(view, "textarea", "");
      area.value = notes;
      area.placeholder = "Session notes · cleared on exit";
      area.oninput = () => (notes = area.value);
    } else if (page === "Bookmarks") {
      add(
        view,
        "p",
        "Enter an HTTPS address above to save it for this session. Links open directly in your regular browser.",
      );
      links.forEach((url) => {
        const el = add(view, "p", ""),
          a = add(el, "a", url);
        a.href = url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        el.append(
          button("Remove", () => {
            links.delete(url);
            render();
          }),
        );
      });
    } else logs.forEach((log) => add(view, "p", log));
  }
  $("nav").replaceChildren(
    ...pages.map((page) => button(page, () => visit(page))),
  );
  $("#new").onclick = open;
  $("#back").onclick = () => {
    tabs[active].i--;
    render();
  };
  $("#forward").onclick = () => {
    tabs[active].i++;
    render();
  };
  $("#panel").onclick = () => {
    os.classList.remove("menu");
    os.classList.toggle("panel");
  };
  $("#menuApp").onclick = () => {
    os.classList.remove("panel");
    os.classList.toggle("menu");
  };
  $("#bar").onsubmit = (e) => {
    e.preventDefault();
    const input = $("#url");
    try {
      const url = new URL(input.value);
      if (url.protocol !== "https:" || url.username || url.password)
        throw Error();
      links.add(url.href);
      logs.unshift(new Date().toLocaleTimeString() + " · Bookmark added");
      input.value = "";
      visit("Bookmarks");
    } catch {
      input.setCustomValidity("Enter an HTTPS address without credentials.");
      input.reportValidity();
    }
  };
  $("#url").oninput = (e) => e.target.setCustomValidity("");
  $("#sid").textContent =
    session.address.slice(0, 8) + "…" + session.address.slice(-6);
  $("#tokens").textContent = session.usd;
  $("#exit").onclick = () => $("dialog").showModal();
  $("#cancel").onclick = () => $("dialog").close();
  $("#confirm").onclick = logout;
  const clock = () => {
    $("aside time").textContent =
      Math.max(0, Math.ceil(session.expires - Date.now() / 1000)) + "s";
    if (Date.now() / 1000 >= session.expires) logout();
  };
  const interval = setInterval(clock, 1000);
  logs.push(new Date().toLocaleTimeString() + " · Wallet verified");
  open();
  clock();
  return () => {
    clearInterval(interval);
    $("dialog").close();
    os.className = "";
    $("#bar").onsubmit = null;
    $("#url").value = "";
    $("#url").setCustomValidity("");
    for (const b of os.querySelectorAll("button")) b.onclick = null;
    for (const el of [view, $("nav"), $("#tabs"), $("#sid"), $("#tokens")])
      el.replaceChildren();
    notes = "";
    links.clear();
    logs.length = tabs.length = 0;
  };
}
