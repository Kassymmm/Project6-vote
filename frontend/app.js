const { BrowserProvider, Contract, formatEther, decodeBytes32String } = ethers;
const CONTRACT_ADDRESS = "0xcE7ff130c6Ab5C8406f6838CE6d60712A36BC73B";

const ABI = [
  "function chairperson() view returns (address)",
  "function voters(address) view returns (uint256 weight, bool voted, address delegate, uint256 vote)",
  "function proposals(uint256) view returns (bytes32 name, uint256 voteCount)",
  "function giveRightToVote(address voter)",
  "function delegate(address to)",
  "function vote(uint256 proposal)",
  "function winningProposal() view returns (uint256)",
  "function winnerName() view returns (bytes32)"
];

const statusEl = document.getElementById("status");
const accountEl = document.getElementById("account");
const contractAddressEl = document.getElementById("contractAddress");
const chairpersonEl = document.getElementById("chairperson");
const winnerEl = document.getElementById("winner");
const weightEl = document.getElementById("weight");
const votedEl = document.getElementById("voted");
const delegateEl = document.getElementById("delegate");
const proposalsEl = document.getElementById("proposals");

const connectBtn = document.getElementById("connectBtn");
const switchBtn = document.getElementById("switchBtn");
const refreshBtn = document.getElementById("refreshBtn");
const grantBtn = document.getElementById("grantBtn");
const delegateBtn = document.getElementById("delegateBtn");

const grantAddressInput = document.getElementById("grantAddress");
const delegateAddressInput = document.getElementById("delegateAddress");

const config = window.APP_CONFIG;
let provider;
let signer;
let contract;
let account;

function setStatus(message) {
  statusEl.textContent = message;
}

function shortAddress(address) {
  if (!address || address === ethers.ZeroAddress) return "—";
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

function decodeName(value) {
  try {
    return decodeBytes32String(value);
  } catch {
    return value;
  }
}

async function ensureMetaMask() {
  if (!window.ethereum) {
    throw new Error("MetaMask не найден. Установите расширение и обновите страницу.");
  }
}

async function switchToBscTestnet() {
  await ensureMetaMask();

  try {
    await window.ethereum.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: config.chain.chainIdHex }],
    });
  } catch (error) {
    if (error.code === 4902) {
      await window.ethereum.request({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId: config.chain.chainIdHex,
            chainName: config.chain.chainName,
            rpcUrls: config.chain.rpcUrls,
            blockExplorerUrls: config.chain.blockExplorerUrls,
            nativeCurrency: config.chain.nativeCurrency,
          },
        ],
      });
    } else {
      throw error;
    }
  }
}

async function connectWallet() {
  await ensureMetaMask();
  await switchToBscTestnet();

  provider = new BrowserProvider(window.ethereum);
  await provider.send("eth_requestAccounts", []);
  signer = await provider.getSigner();
  account = await signer.getAddress();
  contract = new Contract(config.contractAddress, ABI, signer);

  accountEl.textContent = `${account}`;
  contractAddressEl.textContent = config.contractAddress;

  setStatus("Кошелёк подключён. Данные загружаются...");
  await refreshData();
}

async function refreshData() {
  if (!config.contractAddress || config.contractAddress.includes("PASTE_CONTRACT_ADDRESS_HERE")) {
    setStatus("Сначала вставьте адрес контракта в frontend/config.js");
    return;
  }

  await ensureMetaMask();

  provider = provider || new BrowserProvider(window.ethereum);
  const reader = contract || new Contract(config.contractAddress, ABI, provider);

  contractAddressEl.textContent = config.contractAddress;

  const chairperson = await reader.chairperson();
  chairpersonEl.textContent = `${chairperson}${account && chairperson.toLowerCase() === account.toLowerCase() ? " (вы)" : ""}`;

  try {
    const winnerRaw = await reader.winnerName();
    winnerEl.textContent = decodeName(winnerRaw);
  } catch {
    winnerEl.textContent = "—";
  }

  if (account) {
    const voter = await reader.voters(account);
    weightEl.textContent = voter[0].toString();
    votedEl.textContent = voter[1] ? "Да" : "Нет";
    delegateEl.textContent = voter[2] === ethers.ZeroAddress ? "—" : voter[2];
  }

  proposalsEl.innerHTML = "";

  for (let i = 0; i < config.proposals.length; i++) {
    const proposal = await reader.proposals(i);
    const proposalName = decodeName(proposal[0]);
    const votes = proposal[1].toString();

    const item = document.createElement("div");
    item.className = "proposal-item";
    item.innerHTML = `
      <div>
        <div class="proposal-title">${i}. ${proposalName}</div>
        <div class="small">Голосов: ${votes}</div>
      </div>
      <button data-index="${i}">Голосовать</button>
    `;

    item.querySelector("button").addEventListener("click", async () => {
      await voteForProposal(i);
    });

    proposalsEl.appendChild(item);
  }

  setStatus("Данные успешно обновлены.");
}

async function voteForProposal(index) {
  if (!contract) {
    await connectWallet();
  }

  try {
    setStatus(`Отправка транзакции голосования за вариант #${index}...`);
    const tx = await contract.vote(index);
    await tx.wait();
    setStatus(`Голос засчитан. Tx hash: ${tx.hash}`);
    await refreshData();
  } catch (error) {
    setStatus(`Ошибка голосования: ${error.reason || error.message}`);
  }
}

async function grantRightToVote() {
  if (!contract) {
    await connectWallet();
  }

  const voterAddress = grantAddressInput.value.trim();
  if (!voterAddress) {
    setStatus("Введите адрес участника.");
    return;
  }

  try {
    setStatus(`Выдача права голоса адресу ${voterAddress}...`);
    const tx = await contract.giveRightToVote(voterAddress);
    await tx.wait();
    setStatus(`Право голоса выдано. Tx hash: ${tx.hash}`);
    grantAddressInput.value = "";
    await refreshData();
  } catch (error) {
    setStatus(`Ошибка выдачи права голоса: ${error.reason || error.message}`);
  }
}

async function delegateVote() {
  if (!contract) {
    await connectWallet();
  }

  const delegateAddress = delegateAddressInput.value.trim();
  if (!delegateAddress) {
    setStatus("Введите адрес делегата.");
    return;
  }

  try {
    setStatus(`Делегирование голоса адресу ${delegateAddress}...`);
    const tx = await contract.delegate(delegateAddress);
    await tx.wait();
    setStatus(`Голос делегирован. Tx hash: ${tx.hash}`);
    delegateAddressInput.value = "";
    await refreshData();
  } catch (error) {
    setStatus(`Ошибка делегирования: ${error.reason || error.message}`);
  }
}

connectBtn.addEventListener("click", connectWallet);
switchBtn.addEventListener("click", async () => {
  try {
    await switchToBscTestnet();
    setStatus("Сеть переключена на BSC Testnet.");
  } catch (error) {
    setStatus(`Ошибка переключения сети: ${error.reason || error.message}`);
  }
});
refreshBtn.addEventListener("click", async () => {
  try {
    await refreshData();
  } catch (error) {
    setStatus(`Ошибка обновления: ${error.reason || error.message}`);
  }
});
grantBtn.addEventListener("click", grantRightToVote);
delegateBtn.addEventListener("click", delegateVote);

window.addEventListener("load", async () => {
  contractAddressEl.textContent = config.contractAddress;

  if (window.ethereum) {
    window.ethereum.on("accountsChanged", async () => {
      provider = new BrowserProvider(window.ethereum);
      const accounts = await provider.send("eth_accounts", []);
      if (accounts.length > 0) {
        signer = await provider.getSigner();
        account = accounts[0];
        contract = new Contract(config.contractAddress, ABI, signer);
        accountEl.textContent = account;
      } else {
        account = null;
        signer = null;
        contract = null;
        accountEl.textContent = "Не подключён";
      }
      await refreshData();
    });

    window.ethereum.on("chainChanged", async () => {
      provider = new BrowserProvider(window.ethereum);
      if (account) {
        signer = await provider.getSigner();
        contract = new Contract(config.contractAddress, ABI, signer);
      }
      await refreshData();
    });
  }

  try {
    await refreshData();
  } catch (error) {
    setStatus(`Ошибка при загрузке страницы: ${error.reason || error.message}`);
  }
});
