README: Hệ thống Quản lý Kho hàng Blockchain

Đây là dự án bài tập lớn môn Lập trình Blockchain, mô phỏng hệ thống quản lý kho hàng (nhập/xuất) sử dụng ReactJS, Node.js, IPFS và Smart Contract (chạy trên Hardhat Node).

Kiến trúc hệ thống

ReactJS (Frontend): Giao diện người dùng (http://localhost:3000).

Node.js (Backend): API Server (http://localhost:3001) làm cầu nối.

IPFS Node: Lưu trữ file/metadata (http://127.0.0.1:5001).

Hardhat Node: Blockchain giả lập local (http://127.0.0.1:8545).

Yêu cầu Cài đặt (Prerequisites)

Node.js: Phiên bản 18.x hoặc 20.x (LTS).

MetaMask: Cài đặt extension trên trình duyệt.

IPFS Desktop: Tải và cài đặt (hoặc IPFS CLI).

Hardhat CLI: npm install -g hardhat

Hướng dẫn Cài đặt (Chi tiết)

Hãy làm theo các bước sau đúng thứ tự.

Phần 1: Cài đặt Smart Contract (Thư mục contract)

Tạo thư mục dự án và cài đặt Hardhat:

mkdir contract
cd contract
npm init -y

# Cài Hardhat, toolbox (plugin) và dotenv

npm install --save-dev hardhat@"^2.22.6" @nomicfoundation/hardhat-toolbox@"^5.0.0" dotenv

# Khởi tạo dự án Hardhat

npx hardhat

Khi được hỏi, chọn Create a JavaScript project và chấp nhận các lựa chọn mặc định.

Thêm Contract:

Đi đến thư mục contracts/ mới được tạo.

Xóa file Lock.sol mẫu.

Tạo file Warehouse.sol và dán code Smart Contract (file Warehouse.sol) vào đó.

Compile Contract (Biên dịch):

Rất quan trọng: Bước này tạo ra thư mục artifacts chứa ABI.

npx hardhat compile

Nếu thành công, bạn sẽ thấy Compiled 1 Solidity file successfully.

Cấu hình Hardhat:

Tạo file .env trong thư mục contract (dán nội dung file .env cho contract).

Mở file hardhat.config.js, xóa nội dung mẫu và dán code cấu hình sau:

require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

/\*_ @type import('hardhat/config').HardhatUserConfig _/
module.exports = {
solidity: "0.8.9", // Phải khớp với phiên bản trong contract
networks: {
// Cấu hình mạng local
localhost: {
url: "[http://127.0.0.1:8545](http://127.0.0.1:8545)", // Địa chỉ mặc định của Hardhat Node
chainId: 31337,
accounts:
process.env.LOCAL_PRIVATE_KEY !== undefined ? [process.env.LOCAL_PRIVATE_KEY] : [],
},
},
};

Thêm Script Deploy:

Đi đến thư mục scripts/.

Xóa file deploy.js (hoặc lock.js) mẫu.

Tạo file deploy.js mới và dán code deploy (file scripts/deploy.js) vào đó.

Phần 2: Cài đặt Backend (Thư mục backend)

Tạo thư mục dự án và cài đặt thư viện:

cd .. # Quay lại thư mục gốc Blockchain-Warehouse
mkdir backend
cd backend
npm init -y

# Cài Express, Ethers, IPFS, Multer, Dotenv, Cors

npm install express ethers ipfs-http-client multer dotenv cors

Thêm Code Server:

Tạo file server.js và dán code Backend (file server.js) vào đó.

Tạo thư mục uploads/ (để multer hoạt động):

mkdir uploads

Cấu hình ABI (RẤT QUAN TRỌNG):

Bây giờ thư mục artifacts đã tồn tại từ Phần 1, Bước 3.

Mở file: contract/artifacts/contracts/Warehouse.sol/Warehouse.json.

Tìm một key (khóa) tên là "abi": [...].

Copy toàn bộ nội dung của mảng [...] (bao gồm cả dấu [ và ]).

Mở file backend/server.js, tìm dòng const CONTRACT_ABI = [...].

Xóa [...] cũ và dán mảng abi bạn vừa copy vào.

Cấu hình Biến môi trường (.env):

Tạo file .env trong thư mục backend:

# URL của Hardhat Node

ETHEREUM_NODE_URL="[http://127.0.0.1:8545](http://127.0.0.1:8545)"

# Private key của ví sẽ ký giao dịch (Lấy từ terminal "npx hardhat node" ở bước chạy)

# Đây là Account #1, khác với Account #0 dùng để deploy

SIGNER_PRIVATE_KEY="0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d"

# ĐỂ TRỐNG DÒNG NÀY. Chúng ta sẽ điền ở Phần 4.

CONTRACT_ADDRESS=""

Phần 3: Cài đặt Frontend (Thư mục frontend)

Tạo dự án React:

cd .. # Quay lại thư mục gốc Blockchain-Warehouse
npx create-react-app frontend
cd frontend

# Cài axios để gọi API

npm install axios

Thêm Code React:

Đi đến thư mục src/.

Thay thế nội dung file App.js bằng code React (file App.jsx).

Đổi tên file App.js thành App.jsx (nếu cần).

Phần 4: Khởi chạy Dự án (Running Local)

Bạn cần chạy 5 Terminal (PowerShell) theo đúng thứ tự này.

Terminal 1: Chạy IPFS Node

Mở ứng dụng IPFS Desktop và đảm bảo nó "Running".

(Hoặc, nếu dùng CLI):

ipfs daemon

Giữ terminal này (hoặc app) chạy.

Terminal 2: Chạy Blockchain (Hardhat Node)

Đi đến thư mục contract:

cd contract
npx hardhat node

Terminal này sẽ khởi động blockchain tại http://127.0.0.1:8545.

Nó sẽ hiển thị 20 tài khoản mẫu và Private Key.

Giữ terminal này chạy.

Terminal 3: Deploy Contract (Lấy địa chỉ)

Mở một terminal mới, đi đến thư mục contract:

cd contract
npx hardhat run scripts/deploy.js --network localhost

Nó sẽ in ra: Warehouse deployed to: 0x...

HÀNH ĐỘNG: Copy địa chỉ 0x... này. Mở file backend/.env và dán vào CONTRACT_ADDRESS="0x...".

Bạn có thể đóng terminal này sau khi deploy thành công.

Terminal 4: Chạy Backend Server

Đi đến thư mục backend:

cd backend
node server.js

Nếu thành công, bạn sẽ thấy log: Server Node.js đang chạy tại http://localhost:3001 và Đã kết nối ví... và Hợp đồng tại 0x....

Giữ terminal này chạy.

Terminal 5: Chạy Frontend (React App)

Đi đến thư mục frontend:

cd frontend
npm start

Trình duyệt của bạn sẽ tự động mở http://localhost:3000.

Phần 5: Cấu hình MetaMask và Sử dụng

Mở MetaMask trên trình duyệt.

Nhấn vào tên mạng (ví dụ: "Ethereum Mainnet").

Chọn "Add Network" -> "Add a network manually".

Network Name: Hardhat Local

New RPC URL: http://127.0.0.1:8545

Chain ID: 31337

Currency Symbol: ETH

Lưu lại. MetaMask của bạn bây giờ đã kết nối với blockchain Hardhat.

Import tài khoản:

Quay lại Terminal 2 (Hardhat Node).

Copy "Private Key" của một tài khoản (ví dụ: Account #2 hoặc Account #3).

Trong MetaMask, nhấn vào icon "vòng tròn" -> "Import account".

Dán Private Key vào và nhấn "Import".

Bạn đã sẵn sàng! Truy cập http://localhost:3000 và thử nhập/xuất hàng.
