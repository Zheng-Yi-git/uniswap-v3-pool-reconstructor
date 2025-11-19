/**
 * Project Constants Definition
 * 
 * Features:
 * - Define supported blockchain networks
 * - Define Uniswap V3 fee tiers
 * - Define token constants (USDC, WETH)
 * - Define environment types
 */

import { Token } from '@uniswap/sdk-core'

// Supported chain IDs
export enum SupportedChainId {
  MAINNET = 1,
  ROPSTEN = 3,
  RINKEBY = 4,
  GÖRLI = 5,
  KOVAN = 42,
  ARBITRUM_ONE = 42161,
  ARBITRUM_RINKEBY = 421611,
  OPTIMISM = 10,
  OPTIMISTIC_KOVAN = 69,
  POLYGON = 137,
  POLYGON_MUMBAI = 80001,
}

// Environment configuration
export enum Environment {
  LOCAL = 'local',
  MAINNET = 'mainnet',
  TESTNET = 'testnet',
}

// Fee tiers (unit: 1/1000000, i.e., one hundredth of a basis point)
// Example: 3000 = 0.3% = 30bp
export enum FeeAmount {
  LOWEST = 100,    // 0.01% = 1bp
  LOW = 500,       // 0.05% = 5bp  
  MEDIUM = 3000,   // 0.3% = 30bp
  HIGH = 10000,    // 1% = 100bp
}

// Main token definitions
export const WETH_TOKEN = new Token(
  SupportedChainId.MAINNET,
  '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2',
  18,
  'WETH',
  'Wrapped Ether'
)

export const USDC_TOKEN = new Token(
  SupportedChainId.MAINNET,
  '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',  // Corrected to proper case format
  6,
  'USDC',
  'USD Coin'
)

export const USDT_TOKEN = new Token(
  SupportedChainId.MAINNET,
  '0xdAC17F958D2ee523a2206206994597C13D831ec7',
  6,
  'USDT',
  'Tether USD'
)

export const DAI_TOKEN = new Token(
  SupportedChainId.MAINNET,
  '0x6B175474E89094C44Da98b954EedeAC495271d0F',
  18,
  'DAI',
  'Dai Stablecoin'
)

// Other commonly used tokens
export const WBTC_TOKEN = new Token(
  SupportedChainId.MAINNET,
  '0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599',
  8,
  'WBTC',
  'Wrapped BTC'
)

export const UNI_TOKEN = new Token(
  SupportedChainId.MAINNET,
  '0x1f9840a85d5aF5bf1D1762F925BDADdC4201F984',
  18,
  'UNI',
  'Uniswap'
)

// Tick spacing corresponding to fee tiers
// Tick spacing determines the available tick intervals in the pool
export const TICK_SPACINGS: Record<FeeAmount, number> = {
  [FeeAmount.LOWEST]: 1,    // 0.01% fee corresponds to 1 tick spacing
  [FeeAmount.LOW]: 10,       // 0.05% fee corresponds to 10 tick spacing
  [FeeAmount.MEDIUM]: 60,    // 0.3% fee corresponds to 60 tick spacing
  [FeeAmount.HIGH]: 200,     // 1% fee corresponds to 200 tick spacing
}

// Minimum and maximum tick indices (Uniswap V3 protocol fixed values)
// These values are based on price range: 2^-128 to 2^128
export const MIN_TICK = -887272  // Minimum tick index
export const MAX_TICK = 887272   // Maximum tick index

// Number of ticks per word (based on EVM's 256-bit word length)
// Used for efficient storage of tick bitmap
export const TICKS_PER_WORD = 256

// Multicall contract address (for batch RPC call optimization)
// This is the official Uniswap V3 recommended multicall2 contract address
export const MULTICALL2_ADDRESS = '0x5BA1e12693Dc8F9c48aAD8770482f4739bEeD696'
