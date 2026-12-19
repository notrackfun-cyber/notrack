const section = document.querySelector("#tokenomics");
const copy = section.querySelector("#copy-ca");
const chart = section.querySelector("#chart");
const status = section.querySelector("#ca-status");
const {contract, chart: url} = section.dataset;

if (/^0x[0-9a-f]{40}$/i.test(contract) && BigInt(contract) !== 0n) {
  copy.disabled = false;
  status.textContent = contract;
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(contract);
      status.textContent = "Copied · " + contract;
    } catch {
      status.textContent = "Copy manually · " + contract;
    }
  };
}
if (URL.canParse(url) && new URL(url).protocol === "https:") {
  chart.disabled = false;
  chart.onclick = () => window.open(url,"_blank","noopener,noreferrer");
  if (copy.disabled) status.textContent = "Contract address pending";
}
