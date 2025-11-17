// SPDX-License-Identifier: MIT
pragma solidity ^0.8.9;

/**
 * @title Warehouse
 * @dev Hợp đồng thông minh để theo dõi việc nhập và xuất hàng trong kho.
 * Dữ liệu chi tiết được lưu trên IPFS, hợp đồng này chỉ lưu hash IPFS.
 */
contract Warehouse {

    // Trạng thái của một mặt hàng
    enum ItemState {
        InStock, // Trong kho
        Shipped  // Đã xuất
    }

    // Cấu trúc của một mặt hàng
    struct Item {
        uint256 id;
        string name;         // Tên mặt hàng
        string ipfsHash;     // Hash trỏ đến metadata (JSON) trên IPFS
        ItemState state;     // Trạng thái (Trong kho, Đã xuất)
        uint256 timestamp;   // Thời điểm nhập kho
        address addedBy;     // Địa chỉ ví đã thêm
    }

    // Biến đếm tự tăng cho ID của item
    uint256 public itemCount;

    // Ánh xạ từ ID sang thông tin Item
    mapping(uint256 => Item) public items;

    // Sự kiện được phát ra khi nhập hàng
    event ItemAdded(
        uint256 id,
        string name,
        string ipfsHash,
        uint256 timestamp
    );

    // Sự kiện được phát ra khi xuất hàng
    event ItemShipped(
        uint256 id,
        uint256 timestamp
    );

    /**
     * @dev Nhập một mặt hàng mới vào kho.
     * @param _name Tên của mặt hàng.
     * @param _ipfsHash Hash của file metadata trên IPFS.
     */
    function addItem(string memory _name, string memory _ipfsHash) public {
        require(bytes(_name).length > 0, "Name cannot be empty");
        require(bytes(_ipfsHash).length > 0, "IPFS hash cannot be empty");

        itemCount++;
        uint256 newId = itemCount;

        items[newId] = Item({
            id: newId,
            name: _name,
            ipfsHash: _ipfsHash,
            state: ItemState.InStock,
            timestamp: block.timestamp,
            addedBy: msg.sender
        });

        // Phát sự kiện
        emit ItemAdded(newId, _name, _ipfsHash, block.timestamp);
    }

    /**
     * @dev Xuất một mặt hàng (cập nhật trạng thái).
     * @param _id ID của mặt hàng cần xuất.
     */
    function shipItem(uint256 _id) public {
        require(_id > 0 && _id <= itemCount, "Item does not exist");
        
        Item storage item = items[_id];
        require(item.state == ItemState.InStock, "Item is not in stock");

        // Cập nhật trạng thái
        item.state = ItemState.Shipped;

        // Phát sự kiện
        emit ItemShipped(_id, block.timestamp);
    }

    /**
     * @dev Lấy thông tin chi tiết của một mặt hàng.
     * @param _id ID của mặt hàng.
     */
    function getItem(uint256 _id) public view returns (
        uint256 id,
        string memory name,
        string memory ipfsHash,
        ItemState state,
        uint256 timestamp,
        address addedBy
    ) {
        require(_id > 0 && _id <= itemCount, "Item does not exist");
        Item storage item = items[_id];
        return (
            item.id,
            item.name,
            item.ipfsHash,
            item.state,
            item.timestamp,
            item.addedBy
        );
    }
}