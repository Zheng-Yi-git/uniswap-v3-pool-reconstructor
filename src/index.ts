/**
 * Uniswap V3 Pool Data Reconstruction Tool - Main Entry File
 */

import { reconstructPool, generateDebugCSV } from './pool-builder'
import { computePoolAddress } from './pool-address'
import { CurrentConfig, getRpcUrl, getToken0FromArgs, getTimestampFromArgs } from './config'
import { USDC_TOKEN, WETH_TOKEN, FeeAmount } from './constants'
import * as fs from 'fs'

async function main() {
  console.log('=== Uniswap V3 Pool Data Reconstruction Tool ===')
  console.log(`RPC URL: ${getRpcUrl()}`)
  console.log('')

  try {
    // Dynamically get token0 from command line arguments
    const token0 = getToken0FromArgs()
    const { token1, fee } = CurrentConfig.pool

    console.log('=== User Configuration ===')
    console.log(`Pool Token0: ${token0.symbol} (${token0.address})`)
    console.log(`Pool Token1: ${token1.symbol} (${token1.address})`)
    console.log(`Fee: ${fee / 10000}% (${fee / 100}bp)`)
    console.log('')

    const poolAddress = computePoolAddress(token0, token1, fee)
    console.log(`Pool Address: ${poolAddress}`)
    console.log('')

    console.log('Starting pool data reconstruction...')
    const result = await reconstructPool(token0, token1, fee)

    console.log('✅ Pool reconstruction successful!')
    console.log('')



    // Get timestamp (prioritize command line argument, otherwise generate current time)
    let timestamp = getTimestampFromArgs()
    if (!timestamp) {
      const now = new Date()
      const year = now.getFullYear()
      const month = String(now.getMonth() + 1).padStart(2, '0')
      const day = String(now.getDate()).padStart(2, '0')
      const hours = String(now.getHours()).padStart(2, '0')
      const minutes = String(now.getMinutes()).padStart(2, '0')
      const seconds = String(now.getSeconds()).padStart(2, '0')
      timestamp = `${year}${month}${day}_${hours}${minutes}${seconds}`
    }

    // Select save directory based on token0 type
    const tokenFolder = token0.symbol === 'WBTC' ? 'BTC' : 'ETH'
    const baseDir = '../pool_data_test'
    const saveDir = `${baseDir}/${tokenFolder}`

    // Ensure directory exists
    if (!fs.existsSync(saveDir)) {
      fs.mkdirSync(saveDir, { recursive: true })
    }

    const csvFilename = `${saveDir}/${token0.symbol}-${token1.symbol}_ticks_${timestamp}.csv`

    generateDebugCSV(result.metadata.allTicks, {
      address: result.metadata.address,
      token0: result.metadata.token0Address,
      token1: result.metadata.token1Address,
      token0Decimals: result.metadata.token0Decimals,
      token1Decimals: result.metadata.token1Decimals,
      fee: result.metadata.fee,
      tick: result.metadata.tick,
      tickSpacing: 60, // Tick spacing corresponding to 0.3% fee
      sqrtPriceX96: result.metadata.sqrtPriceX96
    }, csvFilename, token0, token1)

    console.log('🎉 Pool data reconstruction completed!')
    console.log('')
    console.log('📊 Generated files:')
    console.log(`  - ${csvFilename}: Detailed tick data (CSV)`)

    return result
  } catch (error) {
    console.error('❌ Reconstruction failed:', error instanceof Error ? error.message : 'Unknown error')
    process.exit(1)
  }
}

export async function rebuildPool(
  token0Address: string,
  token1Address: string,
  fee: number
) {
  return await reconstructPool(USDC_TOKEN, WETH_TOKEN, fee as FeeAmount)
}

export function getPoolAddress(
  token0Address: string,
  token1Address: string,
  fee: number
): string {
  return computePoolAddress(USDC_TOKEN, WETH_TOKEN, fee as FeeAmount)
}

export {
  reconstructPool
} from './pool-builder'

export {
  computePoolAddress
} from './pool-address'

export {
  createPoolContract,
  getPoolMetadata
} from './pool-contract'

export {
  fetchAllPoolTicks,
  getAllInitializedTicks,
  getAllTickData
} from './tick-fetcher'

export {
  CurrentConfig,
  getRpcUrl
} from './config'

export {
  USDC_TOKEN,
  WETH_TOKEN,
  FeeAmount,
  SupportedChainId
} from './constants'

if (require.main === module) {
  main().catch(console.error)
}