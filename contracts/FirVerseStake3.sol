// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "@openzeppelin/contracts/access/Ownable2Step.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

contract FirVerseStake3 is Ownable2Step, ReentrancyGuard {
    using SafeERC20 for IERC20;

    IERC20 public immutable firToken;

    uint256 public stakeStartTime;
    uint256 public stakeEndTime;

    struct StakeInfo {
        uint256 stakedAmount;
        uint256 canUnstakeAmount;
        uint256 unstakedAmount;
    }

    mapping(address => StakeInfo) public stakes;

    event UpdateCanUnstakeAmount(address indexed user, uint256 amount);
    event Staked(address indexed user, uint256 amount);
    event Unstake(address indexed user, uint256 amount);

    event OwnerWithdraw(address indexed owner, uint256 amount);

    constructor(address firToken_, uint256 stakeStartTime_, uint256 stakeEndTime_) {
        firToken = IERC20(firToken_);

        stakeStartTime = stakeStartTime_;
        stakeEndTime = stakeEndTime_;
    }

    function updateStakeTime(uint256 stakeStartTime_, uint256 stakeEndTime_) external onlyOwner {
        stakeStartTime = stakeStartTime_;
        stakeEndTime = stakeEndTime_;
    }

    function batchUpdateCanUnstakeAmount(address[] calldata userArr, uint256[] calldata amountArr) external onlyOwner {
        uint256 length = userArr.length;

        require(userArr.length == length && amountArr.length == length, "Array length mismatch");

        for (uint256 i = 0; i < length; i++) {
            _updateCanUnstakeAmount(userArr[i], amountArr[i]);
        }
    }

    function updateCanUnstakeAmount(address user, uint256 amount) external onlyOwner {
        _updateCanUnstakeAmount(user, amount);
    }

    function _updateCanUnstakeAmount(address _user, uint256 _amount) internal {
        StakeInfo storage s = stakes[_user];
        s.canUnstakeAmount = _amount;

        emit UpdateCanUnstakeAmount(_user, _amount);
    }

    function ownerWithdraw(uint256 amount) external onlyOwner {
        firToken.safeTransfer(owner(), amount);

        emit OwnerWithdraw(owner(), amount);
    }

    function stake(uint256 amount) external nonReentrant {
        _stake(msg.sender, amount);
    }

    function _stake(address user, uint256 amount) internal {
        require(block.timestamp >= stakeStartTime && block.timestamp <= stakeEndTime, "Not in the staking period");
        StakeInfo memory s = stakes[user];

        s.stakedAmount = s.stakedAmount + amount;
        stakes[user] = s;

        firToken.safeTransferFrom(user, address(this), amount);

        emit Staked(user, amount);
    }

    function unstake() external nonReentrant {
        _unstake(msg.sender);
    }

    function _unstake(address user) internal {
        require(block.timestamp >= stakeEndTime, "Not in the unstake period");

        StakeInfo memory s = stakes[user];

        uint256 unstakeAmount = s.canUnstakeAmount - s.unstakedAmount;
        if (unstakeAmount > s.stakedAmount) {
            unstakeAmount = s.stakedAmount - s.unstakedAmount;
        }

        require(unstakeAmount > 0, "No unstake amount");

        firToken.safeTransfer(user, unstakeAmount);

        s.unstakedAmount += unstakeAmount;
        stakes[user] = s;

        emit Unstake(user, unstakeAmount);
    }
}
