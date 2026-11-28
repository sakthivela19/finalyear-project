// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title CitizenIdentityRegistry
 * @dev Smart Contract for privacy-preserving citizen identity anchoring and verification.
 * NO personally identifiable information (PII), raw Aadhaar, or plaintext passwords are stored on chain.
 * Only cryptographic commitments (Keccak256 hashes) and registration metadata are anchored.
 */
contract CitizenIdentityRegistry {
    address public immutable owner;

    struct IdentityRecord {
        bytes32 usernameHash;          // keccak256(lowercase_username)
        bytes32 credentialCommitment;  // keccak256(username + passwordHash + salt)
        bytes32 aadhaarProofHash;      // keccak256(aadhaarReference + uidaiConsentToken)
        string citizenId;              // Non-PII application identifier (e.g. CIT-xxxx)
        uint256 registeredAt;          // Block timestamp
        uint256 blockNumber;           // Block height
        bool isAadhaarVerified;        // UIDAI Sandbox verification flag
        bool isActive;
    }

    // Mapping from usernameHash to IdentityRecord
    mapping(bytes32 => IdentityRecord) private registry;
    // Array of registered citizen username hashes for audit enumeration
    bytes32[] private registeredIdentities;

    event CitizenRegistered(
        bytes32 indexed usernameHash,
        string citizenId,
        bytes32 credentialCommitment,
        uint256 timestamp,
        uint256 blockNumber
    );

    event CitizenLoginVerified(
        bytes32 indexed usernameHash,
        string citizenId,
        uint256 verifiedAt
    );

    modifier onlyOwner() {
        require(msg.sender == owner, "Only registry authority can perform this action");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    /**
     * @notice Anchor a newly registered citizen's cryptographic commitment to the blockchain
     */
    function registerCitizen(
        bytes32 _usernameHash,
        bytes32 _credentialCommitment,
        bytes32 _aadhaarProofHash,
        string calldata _citizenId,
        bool _isAadhaarVerified
    ) external returns (bool success) {
        require(_usernameHash != bytes32(0), "Invalid username hash");
        require(_credentialCommitment != bytes32(0), "Invalid credential commitment");
        require(!registry[_usernameHash].isActive, "Citizen identity already exists on-chain");

        IdentityRecord memory record = IdentityRecord({
            usernameHash: _usernameHash,
            credentialCommitment: _credentialCommitment,
            aadhaarProofHash: _aadhaarProofHash,
            citizenId: _citizenId,
            registeredAt: block.timestamp,
            blockNumber: block.number,
            isAadhaarVerified: _isAadhaarVerified,
            isActive: true
        });

        registry[_usernameHash] = record;
        registeredIdentities.push(_usernameHash);

        emit CitizenRegistered(
            _usernameHash,
            _citizenId,
            _credentialCommitment,
            block.timestamp,
            block.number
        );

        return true;
    }

    /**
     * @notice Verify citizen login credentials against the immutable smart contract record
     */
    function verifyCitizenLogin(
        bytes32 _usernameHash,
        bytes32 _providedCommitment
    ) external returns (bool isValid, string memory citizenId, uint256 registeredAt) {
        IdentityRecord memory record = registry[_usernameHash];

        if (!record.isActive) {
            return (false, "", 0);
        }

        if (record.credentialCommitment == _providedCommitment) {
            emit CitizenLoginVerified(_usernameHash, record.citizenId, block.timestamp);
            return (true, record.citizenId, record.registeredAt);
        }

        return (false, "", 0);
    }

    /**
     * @notice Get on-chain audit proof for a citizen
     */
    function getIdentityAudit(bytes32 _usernameHash)
        external
        view
        returns (
            string memory citizenId,
            bytes32 credentialCommitment,
            bytes32 aadhaarProofHash,
            uint256 registeredAt,
            uint256 blockNumber,
            bool isAadhaarVerified
        )
    {
        IdentityRecord memory record = registry[_usernameHash];
        require(record.isActive, "Identity commitment not found on-chain");

        return (
            record.citizenId,
            record.credentialCommitment,
            record.aadhaarProofHash,
            record.registeredAt,
            record.blockNumber,
            record.isAadhaarVerified
        );
    }

    /**
     * @notice Total registered identities count
     */
    function getTotalRegisteredCitizens() external view returns (uint256) {
        return registeredIdentities.length;
    }
}
