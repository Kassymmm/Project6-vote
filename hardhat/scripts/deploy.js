const hre = require("hardhat");
const { ethers } = hre;
require("dotenv").config();

function getProposalNames() {
  const raw = process.env.PROPOSALS || "Alice,Bob,Charlie";
  const proposals = raw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  if (proposals.length === 0) {
    throw new Error("Set PROPOSALS in .env, for example: PROPOSALS=Alice,Bob,Charlie");
  }

  return proposals;
}

async function main() {
  const proposalNames = getProposalNames();
  const encodedNames = proposalNames.map((name) => ethers.encodeBytes32String(name));

  console.log("Deploying Ballot with proposals:", proposalNames.join(", "));

  const Ballot = await ethers.getContractFactory("Ballot");
  const ballot = await Ballot.deploy(encodedNames);
  await ballot.waitForDeployment();

  const address = await ballot.getAddress();

  console.log("Ballot deployed to:", address);
  console.log("Chairperson:", (await ethers.getSigners())[0].address);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
