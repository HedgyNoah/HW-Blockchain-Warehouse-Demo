// scripts/deploy.js

const hre = require('hardhat');

async function main() {
  // Lấy tài khoản (ví) sẽ deploy
  const [deployer] = await hre.ethers.getSigners();

  console.log('Đang deploy contract với tài khoản:', deployer.address);

  // Lấy Contract Factory
  const Warehouse = await hre.ethers.getContractFactory('Warehouse');

  // Gửi giao dịch deploy
  const warehouse = await Warehouse.deploy();

  // Chờ cho đến khi contract được deploy hoàn tất
  await warehouse.waitForDeployment();

  const contractAddress = await warehouse.getAddress();

  console.log('Warehouse deployed to:', contractAddress);
}

// Xử lý lỗi
main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
