import { ethers } from "ethers";
import "./style.css";

const CONTRACT_ADDRESS = "0x1aDC3E050f0DB9c261A84058902d11d50DD0AD3A";
const ABI = [
  "function count() view returns (uint256)",
  "function increment()",
];

const SEPOLIA_CHAIN_ID = "0xaa36a7"; // 11155111
const SEPOLIA_RPC = "https://ethereum-sepolia-rpc.publicnode.com";
const ETHERSCAN_TX = "https://sepolia.etherscan.io/tx/";

const addressEl = document.querySelector("#address");
const countEl = document.querySelector("#count");
const statusEl = document.querySelector("#status");
const txInfoEl = document.querySelector("#tx-info");
const connectBtn = document.querySelector("#connect-btn");
const readBtn = document.querySelector("#read-btn");
const incrementBtn = document.querySelector("#increment-btn");

// 只读合约：不连接钱包也能读
const readContract = new ethers.Contract(
  CONTRACT_ADDRESS,
  ABI,
  new ethers.JsonRpcProvider(SEPOLIA_RPC)
);

// 可写合约：连接钱包后才有 signer
let writeContract = null;

function setStatus(text) {
  statusEl.textContent = text;
}

function showTxLink(hash) {
  txInfoEl.innerHTML =
    `交易哈希：<a href="${ETHERSCAN_TX}${hash}" target="_blank" rel="noopener">${hash}</a>`;
}

async function connectWallet() {
  if (typeof window.ethereum === "undefined") {
    addressEl.textContent = "没找到钱包，请安装 MetaMask！";
    return;
  }

  try {
    const chainId = await window.ethereum.request({ method: "eth_chainId" });

    if (chainId !== SEPOLIA_CHAIN_ID) {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: SEPOLIA_CHAIN_ID }],
      });
    }

    await window.ethereum.request({ method: "eth_requestAccounts" });

    const provider = new ethers.BrowserProvider(window.ethereum);
    const signer = await provider.getSigner();
    const address = await signer.getAddress();

    addressEl.textContent = "已连接: " + address;
    writeContract = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);
    setStatus("钱包已连接 ✅");
  } catch (e) {
    if (e.code === 4001) {
      setStatus("你取消了连接");
    } else {
      setStatus("连接失败：" + (e.shortMessage || e.message));
    }
  }
}

async function readCount() {
  try {
    const n = await readContract.count();
    countEl.textContent = "当前 count = " + n.toString();
  } catch (e) {
    countEl.textContent = "读取失败：" + (e.shortMessage || e.message);
  }
}

async function increment() {
  if (!writeContract) {
    alert("请先点「连接钱包」");
    return;
  }

  incrementBtn.disabled = true;
  txInfoEl.textContent = "";
  setStatus("请在 MetaMask 中确认交易...");

  try {
    const tx = await writeContract.increment();

    setStatus("交易已发送，等待上链...");
    showTxLink(tx.hash);

    await tx.wait();

    setStatus("交易已确认 ✅");
    await readCount();
  } catch (e) {
    if (e.code === "ACTION_REJECTED" || e.code === 4001) {
      setStatus("你取消了交易");
    } else if (e.code === "INSUFFICIENT_FUNDS") {
      setStatus("余额不足，无法支付 Gas");
    } else {
      setStatus("交易失败：" + (e.shortMessage || e.message));
    }
  } finally {
    incrementBtn.disabled = false;
  }
}

connectBtn.addEventListener("click", connectWallet);
readBtn.addEventListener("click", readCount);
incrementBtn.addEventListener("click", increment);

// 页面打开时先读一次
readCount();
