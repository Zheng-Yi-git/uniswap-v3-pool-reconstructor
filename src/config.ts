/**
 * Project Configuration File
 * 
 * Features:
 * - Define RPC endpoint configuration
 * - Configure target pool parameters (USDC/WETH 0.3%)
 * - Environment variable management
 */

import { Token } from '@uniswap/sdk-core'
import { Environment, FeeAmount, WETH_TOKEN, USDC_TOKEN, WBTC_TOKEN } from './constants'

// Configuration interface
export interface ExampleConfig {
  env: Environment
  rpc: {
    local: string
    mainnet: string
    testnet?: string
  }
  pool: {
    token0: Token
    token1: Token
    fee: FeeAmount
  }
  multicall?: {
    address: string
  }
}

// Default configuration
export const CurrentConfig: ExampleConfig = {
  env: Environment.MAINNET,
  rpc: {
    local: 'http://localhost:3000',
    mainnet: 'https://mainnet.infura.io/v3/YOUR_API_KEY',
    testnet: 'https://goerli.infura.io/v3/YOUR_API_KEY',
  },
  pool: {
    token0: WETH_TOKEN,
    token1: USDC_TOKEN,
    fee: FeeAmount.MEDIUM,
  },
  multicall: {
    address: '0x5BA1e12693Dc8F9c48aAD8770482f4739bEeD696',
  },
}

// Get RPC URL
export function getRpcUrl(): string {
  switch (CurrentConfig.env) {
    case Environment.LOCAL:
      return CurrentConfig.rpc.local
    case Environment.MAINNET:
      return CurrentConfig.rpc.mainnet
    case Environment.TESTNET:
      return CurrentConfig.rpc.testnet || CurrentConfig.rpc.mainnet
    default:
      return CurrentConfig.rpc.mainnet
  }
}

// Get multicall address
export function getMulticallAddress(): string {
  return CurrentConfig.multicall?.address || '0x5BA1e12693Dc8F9c48aAD8770482f4739bEeD696'
}

// Get token0 from command line arguments
export function getToken0FromArgs(): Token {
  const args = process.argv.slice(2)
  const tokenArg = args.find(arg => arg.startsWith('--token0=') || arg.startsWith('-t0='))

  if (tokenArg) {
    const tokenType = tokenArg.split('=')[1]?.toUpperCase()
    if (tokenType === 'WBTC') {
      return WBTC_TOKEN
    } else if (tokenType === 'WETH') {
      return WETH_TOKEN
    }
  }

  // Default return WETH
  return WETH_TOKEN
}

// Get timestamp from command line arguments
export function getTimestampFromArgs(): string | null {
  const args = process.argv.slice(2)
  const timestampArg = args.find(arg => arg.startsWith('--timestamp=') || arg.startsWith('-ts='))

  if (timestampArg) {
    return timestampArg.split('=')[1]
  }

  return null
}
