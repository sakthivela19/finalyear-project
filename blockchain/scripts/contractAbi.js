/**
 * CitizenIdentityRegistry Smart Contract ABI & Bytecode Definition
 * Used for deployment to Ganache / Ethereum network via Ethers.js / Web3.js
 */

const CitizenIdentityRegistryABI = [
  {
    "inputs": [],
    "stateMutability": "nonpayable",
    "type": "constructor"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "bytes32",
        "name": "usernameHash",
        "type": "bytes32"
      },
      {
        "indexed": false,
        "internalType": "string",
        "name": "citizenId",
        "type": "string"
      },
      {
        "indexed": false,
        "internalType": "bytes32",
        "name": "credentialCommitment",
        "type": "bytes32"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "timestamp",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "blockNumber",
        "type": "uint256"
      }
    ],
    "name": "CitizenRegistered",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "bytes32",
        "name": "usernameHash",
        "type": "bytes32"
      },
      {
        "indexed": false,
        "internalType": "string",
        "name": "citizenId",
        "type": "string"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "verifiedAt",
        "type": "uint256"
      }
    ],
    "name": "CitizenLoginVerified",
    "type": "event"
  },
  {
    "inputs": [],
    "name": "owner",
    "outputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "bytes32",
        "name": "_usernameHash",
        "type": "bytes32"
      },
      {
        "internalType": "bytes32",
        "name": "_credentialCommitment",
        "type": "bytes32"
      },
      {
        "internalType": "bytes32",
        "name": "_aadhaarProofHash",
        "type": "bytes32"
      },
      {
        "internalType": "string",
        "name": "_citizenId",
        "type": "string"
      },
      {
        "internalType": "bool",
        "name": "_isAadhaarVerified",
        "type": "bool"
      }
    ],
    "name": "registerCitizen",
    "outputs": [
      {
        "internalType": "bool",
        "name": "success",
        "type": "bool"
      }
    ],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "bytes32",
        "name": "_usernameHash",
        "type": "bytes32"
      },
      {
        "internalType": "bytes32",
        "name": "_providedCommitment",
        "type": "bytes32"
      }
    ],
    "name": "verifyCitizenLogin",
    "outputs": [
      {
        "internalType": "bool",
        "name": "isValid",
        "type": "bool"
      },
      {
        "internalType": "string",
        "name": "citizenId",
        "type": "string"
      },
      {
        "internalType": "uint256",
        "name": "registeredAt",
        "type": "uint256"
      }
    ],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "bytes32",
        "name": "_usernameHash",
        "type": "bytes32"
      }
    ],
    "name": "getIdentityAudit",
    "outputs": [
      {
        "internalType": "string",
        "name": "citizenId",
        "type": "string"
      },
      {
        "internalType": "bytes32",
        "name": "credentialCommitment",
        "type": "bytes32"
      },
      {
        "internalType": "bytes32",
        "name": "aadhaarProofHash",
        "type": "bytes32"
      },
      {
        "internalType": "uint256",
        "name": "registeredAt",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "blockNumber",
        "type": "uint256"
      },
      {
        "internalType": "bool",
        "name": "isAadhaarVerified",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "getTotalRegisteredCitizens",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  }
];

module.exports = {
  CitizenIdentityRegistryABI,
  DEFAULT_CONTRACT_ADDRESS: '0x71C8419161F8d10B74618020a46450b37F70fC72'
};
