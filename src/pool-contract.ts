/**
 * Uniswap V3 Pool Contract Interaction Module
 * 
 * Features:
 * - Create pool contract instances
 * - Get basic pool metadata (liquidity, price, tick, etc.)
 * - Interact with Uniswap V3 pool contracts
 * - Handle contract call errors and exceptions
 */

import { ethers } from 'ethers'
import { getRpcUrl } from './config'

// Uniswap V3 Pool ABI (simplified version, containing the functions we need)
const POOL_ABI = [
  'function liquidity() external view returns (uint128)',
  'function slot0() external view returns (uint160 sqrtPriceX96, int24 tick, uint16 observationIndex, uint16 observationCardinality, uint16 observationCardinalityNext, uint8 feeProtocol, bool unlocked)',
  'function ticks(int24 tick) external view returns (uint128 liquidityGross, int128 liquidityNet, uint256 feeGrowthOutside0X128, uint256 feeGrowthOutside1X128, int56 tickCumulativeOutside, uint160 secondsPerLiquidityOutsideX128, uint32 secondsOutside, bool initialized)',
  'function tickBitmap(int16 wordPosition) external view returns (uint256)',
  'function fee() external view returns (uint24)',
  'function token0() external view returns (address)',
  'function token1() external view returns (address)',
  'function tickSpacing() external view returns (int24)',
]

// Pool metadata interface
export interface PoolMetadata {
  liquidity: string
  sqrtPriceX96: string
  tick: number
  observationIndex: number
  observationCardinality: number
  observationCardinalityNext: number
  feeProtocol: number
  unlocked: boolean
  fee: number
  token0: string
  token1: string
  tickSpacing: number
  token0Decimals: number
  token1Decimals: number
}

/**
 * Create pool contract instance
 * @param poolAddress Pool address
 * @returns Pool contract instance
 */
export function createPoolContract(poolAddress: string): ethers.Contract {
  const provider = new ethers.providers.JsonRpcProvider(getRpcUrl())
  return new ethers.Contract(poolAddress, POOL_ABI, provider)
}

/**
 * Get token decimals
 * @param tokenAddress Token address
 * @param provider RPC provider
 * @returns Token decimals
 */
async function getTokenDecimals(tokenAddress: string, provider: ethers.providers.Provider): Promise<number> {
  try {
    // ERC20 token's decimals() function
    const tokenContract = new ethers.Contract(tokenAddress, [
      'function decimals() external view returns (uint8)'
    ], provider)
    
    const decimals = await tokenContract.decimals()
    return decimals
  } catch (error) {
    console.warn(`Failed to get token ${tokenAddress} decimals, using default value 18:`, error)
    return 18 // Default decimals
  }
}

/**
 * Get basic pool metadata
 * @param poolContract Pool contract instance
 * @returns Pool metadata
 */
export async function getPoolMetadata(poolContract: ethers.Contract): Promise<PoolMetadata> {
  try {
    // Get all required data in parallel
    const [
      liquidity,
      slot0,
      fee,
      token0,
      token1,
      tickSpacing
    ] = await Promise.all([
      poolContract.liquidity(),
      poolContract.slot0(),
      poolContract.fee(),
      poolContract.token0(),
      poolContract.token1(),
      poolContract.tickSpacing()
    ])

    // Get token decimals
    const provider = poolContract.provider
    const [token0Decimals, token1Decimals] = await Promise.all([
      getTokenDecimals(token0, provider),
      getTokenDecimals(token1, provider)
    ])

    return {
      liquidity: liquidity.toString(),
      sqrtPriceX96: slot0.sqrtPriceX96.toString(),
      tick: slot0.tick,
      observationIndex: slot0.observationIndex,
      observationCardinality: slot0.observationCardinality,
      observationCardinalityNext: slot0.observationCardinalityNext,
      feeProtocol: slot0.feeProtocol,
      unlocked: slot0.unlocked,
      fee: fee,
      token0: token0,
      token1: token1,
      tickSpacing: tickSpacing,
      token0Decimals: token0Decimals,
      token1Decimals: token1Decimals
    }
  } catch (error) {
    throw new Error(`Failed to get pool metadata: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}

/**
 * Get pool liquidity information
 * @param poolContract Pool contract instance
 * @returns Liquidity information
 */
export async function getPoolLiquidity(poolContract: ethers.Contract): Promise<string> {
  try {
    const liquidity = await poolContract.liquidity()
    return liquidity.toString()
  } catch (error) {
    throw new Error(`Failed to get pool liquidity: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}

/**
 * Get pool slot0 data
 * @param poolContract Pool contract instance
 * @returns slot0 data
 */
export async function getPoolSlot0(poolContract: ethers.Contract): Promise<{
  sqrtPriceX96: string
  tick: number
  observationIndex: number
  observationCardinality: number
  observationCardinalityNext: number
  feeProtocol: number
  unlocked: boolean
}> {
  try {
    const slot0 = await poolContract.slot0()
    return {
      sqrtPriceX96: slot0.sqrtPriceX96.toString(),
      tick: slot0.tick,
      observationIndex: slot0.observationIndex,
      observationCardinality: slot0.observationCardinality,
      observationCardinalityNext: slot0.observationCardinalityNext,
      feeProtocol: slot0.feeProtocol,
      unlocked: slot0.unlocked
    }
  } catch (error) {
    throw new Error(`Failed to get pool slot0 data: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}
