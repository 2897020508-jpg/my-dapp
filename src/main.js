import { ethers } from "ethers";
import "./style.css";

const CONTRACT_ADDRESS = "0x1aDC3E050f0DB9c261A84058902d11d50DD0AD3A";
const ABI = [
  "function count() view returns (uint256)",
  "function increment()",
];

const SEPOLIA_CHAIN_ID = "0xaa36a7"; // 11155111
const SEPOLIA_RPC = "https://ethereum-sepolia-rpc.publicnode.com";

const addressEl = document.querySelector("#address");
const countEl = document.querySelector("#count");

// 只读合约：不连接钱包也能读
const readContract = new ethers.Contract(
  CONTRACT_ADDRESS,
  ABI,
  new ethers.JsonRpcProvider(SEPOLIA_RPC)
);

// 可写合约：连接钱包后才有 signer
let writeContract = null;

async function connectWallet() {
  if (typeof window.ethereum === "undefined") {
    addressEl.textContent = "没找到钱包，请安装 MetaMask！";
    return;
  }

  const chainId = await window.ethereum.request({ method: "eth_chainId" });

  if (chainId !== SEPOLIA_CHAIN_ID) {
    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: SEPOLIA_CHAIN_ID }],
      });
    } catch (e) {
      addressEl.textContent = "请手动把 MetaMask 切换到 Sepolia";
      return;
    }
  }

  await window.ethereum.request({ method: "eth_requestAccounts" });

  const provider = new ethers.BrowserProvider(window.ethereum);
  const signer = await provider.getSigner(); // v6 这里是 async
  const address = await signer.getAddress();

  addressEl.textContent = "已连接: " + address;
  writeContract = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);
}

async function readCount() {
  try {
    const n = await readContract.count();
    countEl.textContent = "当前 count = " + n.toString();
  } catch (e) {
    countEl.textContent = "读取失败：" + e.message;
  }
}

async function increment() {
  if (!writeContract) {
    alert("请先点「连接钱包」");
    return;
  }

  try {
    const tx = await writeContract.increment();
    countEl.textContent = "交易已发送，等待确认...";
    await tx.wait();
    await readCount();
  } catch (e) {
    countEl.textContent = "交易失败：" + e.message;
  }
}

document.querySelector("#connect-btn").addEventListener("click", connectWallet);
document.querySelector("#read-btn").addEventListener("click", readCount);
document.querySelector("#increment-btn").addEventListener("click", increment);

// 页面打开时先读一次
readCount();
