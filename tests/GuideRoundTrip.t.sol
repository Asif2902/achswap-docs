// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {Address} from "@1inch/solidity-utils/contracts/libraries/AddressLib.sol";
import {IOrderMixin} from "../src/vendor/1inch/interfaces/IOrderMixin.sol";
import {TakerTraits} from "../src/vendor/1inch/libraries/TakerTraitsLib.sol";
import {LimitOrderTestHelper} from "./helpers/LimitOrderTestHelper.sol";

interface GuideFee {
    function decreaseFee(uint16 fee) external;
    function protocolFee1e5() external view returns (uint16);
}

contract GuideToken is ERC20 {
    constructor() ERC20("Local fixture", "FIX") {}
    function decimals() public pure override returns (uint8) { return 6; }
    function mint(address to, uint256 amount) external { _mint(to, amount); }
}

contract GuideRoundTrip is LimitOrderTestHelper {
    address constant LOP = 0x00000000889E547Cee4774354dF428D4eD9C2aeB;
    address constant FEE = 0x00000000c937a3d8ae5260F563C043f336612407;
    address constant SAFE = 0x0dbd33291b0bc85e75465d0d7F261b4cF758BCf0;
    address constant PROPOSER = 0x5820cdcEE868F395eB26fA9b00123f4b7530DC11;
    address constant USDC = 0x3600000000000000000000000000000000000000;
    address constant EURC = 0xbEf5f6d51CB62b58e6A8f77868681825C6fe21c1;

    function setUp() public {
        // Local EVM only. Preserve the signed chain, addresses, salt and signature.
        vm.chainId(5042);
        vm.warp(vm.unixTime() / 1000);
        address weth = makeAddr("unused WETH");
        deployCodeTo("AchLimitOrderProtocol.sol:AchLimitOrderProtocol", abi.encode(weth, SAFE), LOP);
        deployCodeTo("AchFeeTakerV2.sol:AchFeeTakerV2", abi.encode(LOP, address(0), weth, SAFE, PROPOSER, uint16(10)), FEE);
        deployCodeTo("GuideRoundTrip.t.sol:GuideToken", USDC);
        deployCodeTo("GuideRoundTrip.t.sol:GuideToken", EURC);
    }

    function test_DocumentationOrderSettles() public {
        _settle(1_000_000, 930_093, 930_000, 93);
    }

    function test_DocumentationOrderPartialFillRoundsPerFill() public {
        _settle(500_000, 465_047, 465_001, 46);
    }

    function test_ReducedFeeAfterGovernanceChange() public {
        vm.prank(PROPOSER);
        GuideFee(FEE).decreaseFee(5);
        _settle(1_000_000, 930_047, 930_001, 46);
    }

    function _settle(uint256 amount, uint256 gross, uint256 net, uint256 fee) private {
        (IOrderMixin.Order memory order, bytes memory extension, bytes32 r, bytes32 vs) =
            abi.decode(vm.envBytes(GuideFee(FEE).protocolFee1e5() == 5 ? "GUIDE_REDUCED" : "GUIDE_FIXTURE"), (IOrderMixin.Order, bytes, bytes32, bytes32));
        address maker = address(uint160(Address.unwrap(order.maker)));
        assertEq(Address.unwrap(order.receiver), uint160(FEE));
        assertEq(order.makingAmount, 1_000_000);
        assertEq(order.takingAmount, 930_000);
        assertEq(extension, _buildAchFeeExtension(FEE, SAFE, GuideFee(FEE).protocolFee1e5(), hex"00", ""));
        GuideToken input = GuideToken(USDC);
        GuideToken output = GuideToken(EURC);
        address taker = makeAddr("public filler");
        input.mint(maker, 1_000_000);
        output.mint(taker, gross);
        bytes32 orderHash = IOrderMixin(LOP).hashOrder(order);
        assertEq(IOrderMixin(LOP).rawRemainingInvalidatorForOrder(maker, orderHash), 0);
        vm.prank(maker);
        input.approve(LOP, 1_000_000);
        (TakerTraits traits, bytes memory args) = _buildPublicTakerArgs(true, extension);
        vm.startPrank(taker);
        output.approve(LOP, gross);
        (uint256 sold, uint256 paid,) = IOrderMixin(LOP).fillOrderArgs(order, r, vs, amount, traits, args);
        vm.stopPrank();
        assertEq(sold, amount);
        assertEq(paid, gross);
        assertEq(~IOrderMixin(LOP).rawRemainingInvalidatorForOrder(maker, orderHash), order.makingAmount - sold);
        assertEq(output.balanceOf(taker), 0);
        assertEq(input.balanceOf(taker), sold);
        assertEq(output.balanceOf(maker), net);
        assertEq(output.balanceOf(SAFE), fee);
        assertEq(output.balanceOf(FEE), 0);
    }
}
