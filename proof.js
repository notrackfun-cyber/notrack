(() => {
  const panel = document.querySelector(".proof");
  const sign = panel.querySelector("#sign"),
    change = panel.querySelector("#change");
  const message = panel.querySelector("#sample"),
    result = panel.querySelector("#result");
  const receipt = panel.querySelector("#receipt");
  const algorithm = { name: "ECDSA", hash: "SHA-256" };
  const encode = () => new TextEncoder().encode(message.textContent);
  let publicKey,
    signature,
    altered = false;
  async function run(fresh) {
    sign.disabled = change.disabled = true;
    panel.dataset.state = "working";
    result.textContent = "Checking signature…";
    try {
      if (fresh) {
        altered = false;
        message.textContent = "NOTRACK / 01";
        receipt.open = false;
        const keys = await crypto.subtle.generateKey(
          { name: "ECDSA", namedCurve: "P-256" },
          false,
          ["sign", "verify"],
        );
        publicKey = keys.publicKey;
        signature = await crypto.subtle.sign(
          algorithm,
          keys.privateKey,
          encode(),
        );
        panel.querySelector("#bytes").textContent = Array.from(
          new Uint8Array(signature),
          (v) => v.toString(16).padStart(2, "0"),
        ).join("");
      } else {
        altered = !altered;
        message.textContent = altered ? "NOTRACK / 02" : "NOTRACK / 01";
      }
      const valid = await crypto.subtle.verify(
        algorithm,
        publicKey,
        signature,
        encode(),
      );
      panel.dataset.state = valid ? "valid" : "invalid";
      result.textContent = valid
        ? "Signature verified in this browser"
        : "Signature mismatch · Message changed";
      receipt.hidden = false;
      sign.textContent = "Sign again ↗";
      change.textContent = altered ? "Restore message" : "Change message";
      change.disabled = false;
      if (!paused) pulse();
    } catch {
      panel.dataset.state = "error";
      receipt.hidden = true;
      result.textContent = "Verification unavailable in this browser.";
    } finally {
      sign.disabled = false;
    }
  }
  sign.onclick = () => run(true);
  change.onclick = () => run(false);
})();
