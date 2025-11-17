/*
 * LƯU Ý QUAN TRỌNG:
 * Đây là file server.js MẪU. Bạn cần phải:
 * 1. Cài đặt các thư viện: npm install express ethers ipfs-http-client multer dotenv
 * 2. Chạy một IPFS daemon (node) trên máy của bạn (ví dụ: `ipfs daemon`).
 * 3. Chạy một Hardhat Node (ví dụ: `npx hardhat node`)
 * 4. Tạo file `.env` để lưu các biến môi trường.
 * 5. Triển khai Smart Contract (Warehouse.sol) lên mạng Hardhat local và lấy địa chỉ + ABI của nó.
 */

require('dotenv').config();
const express = require('express');
const multer = require('multer');
const { create } = require('ipfs-http-client');
const { ethers } = require('ethers');
const fs = require('fs');
const cors = require('cors');

// --- Cấu hình ---
const PORT = process.env.PORT || 3001;
// Lấy từ file .env
const ETHEREUM_NODE_URL = process.env.ETHEREUM_NODE_URL;
const SIGNER_PRIVATE_KEY = process.env.SIGNER_PRIVATE_KEY;
const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS;

const CONTRACT_ABI = [
  {
    anonymous: false,
    inputs: [
      {
        indexed: false,
        internalType: 'uint256',
        name: 'id',
        type: 'uint256',
      },
      {
        indexed: false,
        internalType: 'string',
        name: 'name',
        type: 'string',
      },
      {
        indexed: false,
        internalType: 'string',
        name: 'ipfsHash',
        type: 'string',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'timestamp',
        type: 'uint256',
      },
    ],
    name: 'ItemAdded',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: false,
        internalType: 'uint256',
        name: 'id',
        type: 'uint256',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'timestamp',
        type: 'uint256',
      },
    ],
    name: 'ItemShipped',
    type: 'event',
  },
  {
    inputs: [
      {
        internalType: 'string',
        name: '_name',
        type: 'string',
      },
      {
        internalType: 'string',
        name: '_ipfsHash',
        type: 'string',
      },
    ],
    name: 'addItem',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      {
        internalType: 'uint256',
        name: '_id',
        type: 'uint256',
      },
    ],
    name: 'getItem',
    outputs: [
      {
        internalType: 'uint256',
        name: 'id',
        type: 'uint256',
      },
      {
        internalType: 'string',
        name: 'name',
        type: 'string',
      },
      {
        internalType: 'string',
        name: 'ipfsHash',
        type: 'string',
      },
      {
        internalType: 'enum Warehouse.ItemState',
        name: 'state',
        type: 'uint8',
      },
      {
        internalType: 'uint256',
        name: 'timestamp',
        type: 'uint256',
      },
      {
        internalType: 'address',
        name: 'addedBy',
        type: 'address',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'itemCount',
    outputs: [
      {
        internalType: 'uint256',
        name: '',
        type: 'uint256',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        internalType: 'uint256',
        name: '',
        type: 'uint256',
      },
    ],
    name: 'items',
    outputs: [
      {
        internalType: 'uint256',
        name: 'id',
        type: 'uint256',
      },
      {
        internalType: 'string',
        name: 'name',
        type: 'string',
      },
      {
        internalType: 'string',
        name: 'ipfsHash',
        type: 'string',
      },
      {
        internalType: 'enum Warehouse.ItemState',
        name: 'state',
        type: 'uint8',
      },
      {
        internalType: 'uint256',
        name: 'timestamp',
        type: 'uint256',
      },
      {
        internalType: 'address',
        name: 'addedBy',
        type: 'address',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        internalType: 'uint256',
        name: '_id',
        type: 'uint256',
      },
    ],
    name: 'shipItem',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
];

// Kiểm tra cấu hình
if (
  !ETHEREUM_NODE_URL ||
  !SIGNER_PRIVATE_KEY ||
  !CONTRACT_ADDRESS ||
  CONTRACT_ABI.length < 3
) {
  console.error(
    'Lỗi: Vui lòng cấu hình đầy đủ ETHEREUM_NODE_URL, SIGNER_PRIVATE_KEY, CONTRACT_ADDRESS và CONTRACT_ABI.'
  );
  console.warn(
    'Nếu bạn CHƯA DEPLOY, CONTRACT_ADDRESS có thể trống, nhưng hãy điền nó sau khi deploy.'
  );
  // process.exit(1); // Bỏ comment khi chạy thật
}

// Khởi tạo
const app = express();
app.use(cors()); // Cho phép React gọi
app.use(express.json());
const upload = multer({ dest: 'uploads/' });

// Kết nối IPFS (Đảm bảo IPFS daemon đang chạy tại địa chỉ này)
let ipfs;
try {
  ipfs = create({ host: '127.0.0.1', port: 5001, protocol: 'http' });
  console.log('Đã kết nối IPFS Client...');
} catch (error) {
  console.error("Lỗi: Không thể kết nối IPFS. Bạn đã chạy 'ipfs daemon' chưa?");
}

// Kết nối Blockchain
const provider = new ethers.JsonRpcProvider(ETHEREUM_NODE_URL);
const wallet = new ethers.Wallet(SIGNER_PRIVATE_KEY, provider);
const warehouseContract = new ethers.Contract(
  CONTRACT_ADDRESS,
  CONTRACT_ABI,
  wallet
);
console.log(
  `Đã kết nối ví ${wallet.address} và Hợp đồng tại ${CONTRACT_ADDRESS} trên mạng local`
);

// --- Định nghĩa API ---

/**
 * API: Lấy tất cả hàng hóa
 */
app.get('/api/items', async (req, res) => {
  try {
    console.log('[API] Nhận yêu cầu lấy danh sách hàng...');
    const countBigInt = await warehouseContract.itemCount();
    const count = Number(countBigInt);

    const items = [];
    for (let i = 1; i <= count; i++) {
      const item = await warehouseContract.items(i);
      items.push({
        id: Number(item.id),
        name: item.name,
        ipfsHash: item.ipfsHash,
        state: Number(item.state), // 0 = InStock, 1 = Shipped
        timestamp: Number(item.timestamp),
        addedBy: item.addedBy,
      });
    }

    console.log(`[API] Trả về ${items.length} mặt hàng.`);
    res.status(200).json(items);
  } catch (error) {
    console.error('Lỗi khi lấy danh sách hàng:', error.message);
    res.status(500).json({ error: 'Lỗi máy chủ nội bộ.' });
  }
});

/**
 * API: Nhập kho (Thêm hàng mới)
 * Nhận (multipart/form-data): name, description, file
 */
app.post('/api/add-item', upload.single('file'), async (req, res) => {
  try {
    const { name, description } = req.body;
    const file = req.file;

    if (!name || !file) {
      return res.status(400).json({ error: 'Thiếu tên hàng hoặc file.' });
    }

    console.log(`[API] Nhận yêu cầu thêm hàng: ${name}`);

    // 1. Tạo metadata JSON
    const metadata = {
      name: name,
      description: description || '',
      fileName: file.originalname,
      mimeType: file.mimetype,
    };

    // 2. Upload metadata JSON lên IPFS
    console.log('Đang tải metadata lên IPFS...');
    const { cid } = await ipfs.add(JSON.stringify(metadata));
    const ipfsHash = cid.toString();
    console.log(`Tải lên IPFS thành công. Hash: ${ipfsHash}`);

    // Xóa file tạm
    fs.unlinkSync(file.path);

    // 3. Gửi giao dịch lên Blockchain
    console.log(`Đang gọi hàm 'addItem' trên Smart Contract...`);
    const tx = await warehouseContract.addItem(name, ipfsHash);

    // Chờ giao dịch được xác thực (1 block)
    const receipt = await tx.wait(1);

    console.log(`Giao dịch thành công! Hash: ${tx.hash}`);

    // 4. Lấy ID của item mới từ Event Log
    let newItem = null;

    const itemAddedEvent = receipt.logs
      .map((log) => {
        try {
          return warehouseContract.interface.parseLog(log);
        } catch (e) {
          return null;
        }
      })
      .find((event) => event?.name === 'ItemAdded');

    if (itemAddedEvent) {
      const newId = itemAddedEvent.args.id;
      const item = await warehouseContract.items(newId);
      newItem = {
        id: Number(item.id),
        name: item.name,
        ipfsHash: item.ipfsHash,
        state: Number(item.state),
        timestamp: Number(item.timestamp),
        addedBy: item.addedBy,
      };
      console.log('Đã tạo item mới với ID:', newId.toString());
    }

    res.status(201).json({
      message: 'Nhập hàng thành công!',
      ipfsHash: ipfsHash,
      txHash: tx.hash,
      newItem: newItem, // Trả về item mới để frontend cập nhật
    });
  } catch (error) {
    console.error('Lỗi khi thêm hàng:', error.message);
    if (req.file) {
      // Dọn dẹp file nếu có lỗi
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ error: 'Lỗi máy chủ nội bộ.' });
  }
});

/**
 * API: Xuất kho
 * Nhận (params): id
 */
app.post('/api/ship-item/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const itemId = parseInt(id);

    if (isNaN(itemId) || itemId <= 0) {
      return res.status(400).json({ error: 'ID hàng không hợp lệ.' });
    }

    console.log(`[API] Nhận yêu cầu xuất hàng ID: ${itemId}`);

    // 1. Gửi giao dịch lên Blockchain
    console.log(`Đang gọi hàm 'shipItem' trên Smart Contract...`);
    const tx = await warehouseContract.shipItem(itemId);

    // Chờ giao dịch được xác thực
    await tx.wait(1);

    console.log(`Giao dịch thành công! Hash: ${tx.hash}`);

    res.status(200).json({
      message: `Xuất kho hàng ID ${itemId} thành công!`,
      txHash: tx.hash,
    });
  } catch (error) {
    console.error(`Lỗi khi xuất hàng ID ${req.params.id}:`, error.message);
    // Kiểm tra lỗi từ Smart Contract (ví dụ: hàng đã xuất)
    if (error.data || (error.message && error.message.includes('revert'))) {
      return res.status(400).json({
        error: 'Lỗi từ Smart Contract: Hàng không tồn tại hoặc đã được xuất.',
      });
    }
    res.status(500).json({ error: 'Lỗi máy chủ nội bộ.' });
  }
});

// Khởi chạy server
app.listen(PORT, () => {
  console.log(`Server Node.js đang chạy tại http://localhost:${PORT}`);
});
