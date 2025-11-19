/**
 * Uniswap V3 Pool Address Calculation Module
 * 
 * Features:
 * - Calculate pool address based on token pair and fee tier
 * - Use Uniswap V3's CREATE2 deterministic address algorithm
 * - Support pool address calculation on different chains
 */

import { Token } from '@uniswap/sdk-core'
import { Pool } from '@uniswap/v3-sdk'
import { FeeAmount } from './constants'

/**
 * Calculate the deployment address of Uniswap V3 pool
 * @param token0 First token
 * @param token1 Second token
 * @param fee Fee tier
 * @returns Pool address
 */
export function computePoolAddress(
  token0: Token,
  token1: Token,
  fee: FeeAmount
): string {
  return Pool.getAddress(token0, token1, fee)
}

/**
 * Validate if pool address is valid
 * @param address Pool address
 * @returns Whether it's a valid Ethereum address
 */
export function isValidPoolAddress(address: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(address)
}

/**
 * Get factory address for the pool
 * @param chainId Chain ID
 * @returns Factory address
 */
export function getFactoryAddress(chainId: number): string {
  // Uniswap V3 Factory addresses
  const FACTORY_ADDRESSES: Record<number, string> = {
    1: '0x1F98431c8aD98523631AE4a59f267346ea31F984', // Mainnet
    3: '0x1F98431c8aD98523631AE4a59f267346ea31F984', // Ropsten
    4: '0x1F98431c8aD98523631AE4a59f267346ea31F984', // Rinkeby
    5: '0x1F98431c8aD98523631AE4a59f267346ea31F984', // Goerli
    42: '0x1F98431c8aD98523631AE4a59f267346ea31F984', // Kovan
    42161: '0x1F98431c8aD98523631AE4a59f267346ea31F984', // Arbitrum One
    10: '0x1F98431c8aD98523631AE4a59f267346ea31F984', // Optimism
    137: '0x1F98431c8aD98523631AE4a59f267346ea31F984', // Polygon
  }
  
  return FACTORY_ADDRESSES[chainId] || FACTORY_ADDRESSES[1]
}
