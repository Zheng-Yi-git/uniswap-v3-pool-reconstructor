/**
 * Uniswap V3 Pool Reconstruction Core Module
 */

import { Token } from '@uniswap/sdk-core'
import { Pool } from '@uniswap/v3-sdk'
import { FeeAmount } from './constants'
import { createPoolContract, getPoolMetadata } from './pool-contract'
import { fetchAllPoolTicks } from './tick-fetcher'
import { computePoolAddress } from './pool-address'
import JSBI from 'jsbi'
import * as fs from 'fs'

export interface PoolReconstructionResult {
  pool: Pool
  userdata: {
    token0: Token
    token1: Token
    fee: FeeAmount
  }
  metadata: {
    address: string
    token0Address: string
    token1Address: string
    token0Decimals: number
    token1Decimals: number
    fee: FeeAmount
    liquidity: string
    sqrtPriceX96: string
    tick: number
    tickCount: number
    allTicks: { index: number; liquidityGross: JSBI; liquidityNet: JSBI }[]
  }
}

export async function reconstructPool(
  userToken0: Token,
  userToken1: Token,
  fee: FeeAmount
): Promise<PoolReconstructionResult> {
  try {
    const poolAddress = computePoolAddress(userToken0, userToken1, fee)
    const poolContract = createPoolContract(poolAddress)
    const metadata = await getPoolMetadata(poolContract)

    const isUserOrderSameAsPool = userToken0.address === metadata.token0 && userToken1.address === metadata.token1

    console.log(`Current tick: ${metadata.tick}`)
    console.log(`Pool tickSpacing: ${metadata.tickSpacing}`)
    console.log(`Closest valid tick: ${Math.floor(metadata.tick / metadata.tickSpacing) * metadata.tickSpacing}`)
    console.log(`Next valid tick: ${Math.ceil(metadata.tick / metadata.tickSpacing) * metadata.tickSpacing}`)
    console.log(`Pool sqrtPriceX96: ${metadata.sqrtPriceX96}`)
    console.log(`Pool token0: ${metadata.token0}, ${metadata.token0Decimals}`)
    console.log(`Pool token1: ${metadata.token1}, ${metadata.token1Decimals}`)
    
    const poolPrice = calculatePriceFromSqrtPriceX96(metadata.sqrtPriceX96, metadata.token0Decimals, metadata.token1Decimals)
    console.log(`Pool price: ${poolPrice}`)
    console.log(`User input matches pool order: ${isUserOrderSameAsPool}`)

    const displayBase = userToken0.symbol || 'Token0'
    const displayQuote = userToken1.symbol || 'Token1'
    const displayPrice = isUserOrderSameAsPool ? parseFloat(poolPrice) : 1 / parseFloat(poolPrice)
    console.log(`User price: 1 ${displayBase} = ${displayPrice.toFixed(6)} ${displayQuote}`)

    const allTicks = await fetchAllPoolTicks(poolContract, metadata.fee)
    console.log(`Tick count: ${allTicks.length}`)

    const pool = new Pool(
      (isUserOrderSameAsPool ? userToken0 : userToken1),
      (isUserOrderSameAsPool ? userToken1 : userToken0),
      metadata.fee,
      metadata.sqrtPriceX96,
      metadata.liquidity,
      metadata.tick,
      allTicks.map(tick => ({
        index: tick.index,
        liquidityGross: tick.liquidityGross.toString(),
        liquidityNet: tick.liquidityNet.toString()
      }))
    )

    return {
      pool,
      userdata: {
        token0: userToken0,
        token1: userToken1,
        fee: fee
      },
      metadata: {
        address: poolAddress,
        token0Address: metadata.token0,
        token1Address: metadata.token1,
        token0Decimals: metadata.token0Decimals,
        token1Decimals: metadata.token1Decimals,
        fee,
        liquidity: metadata.liquidity,
        sqrtPriceX96: metadata.sqrtPriceX96,
        tick: metadata.tick,
        tickCount: allTicks.length,
        allTicks: allTicks
      }
    }
  } catch (error) {
    throw new Error(`Pool reconstruction failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}

export function getCumulativeLiquidityDistribution(allTicks: { index: number; liquidityGross: JSBI; liquidityNet: JSBI }[]): {
  index: number;
  liquidityNet: string;
  cumulativeLiquidity: string;
  price: string;
}[] {
  const sortedTicks = allTicks
    .filter(tick => JSBI.greaterThan(tick.liquidityGross, JSBI.BigInt(0)))
    .sort((a, b) => a.index - b.index)

  let cumulativeLiquidity = JSBI.BigInt(0)

  return sortedTicks.map(tick => {
    cumulativeLiquidity = JSBI.add(cumulativeLiquidity, tick.liquidityNet)

    const sqrtPrice = Math.pow(1.0001, tick.index / 2)
    const tickSqrtPriceX96 = Math.floor(sqrtPrice * Math.pow(2, 96))
    const price = calculatePriceFromSqrtPriceX96(tickSqrtPriceX96.toString(), 18, 6)

    return {
      index: tick.index,
      liquidityNet: tick.liquidityNet.toString(),
      cumulativeLiquidity: cumulativeLiquidity.toString(),
      price: price.toString()
    }
  })
}

function calculatePriceFromSqrtPriceX96(sqrtPriceX96: string, token0Decimals: number = 18, token1Decimals: number = 6): string {
  const sqrtPriceX96Num = parseFloat(sqrtPriceX96)
  const twoTo96 = Math.pow(2, 96)
  const sqrtPrice = sqrtPriceX96Num / twoTo96
  const basePrice = sqrtPrice * sqrtPrice
  const decimalsAdjustment = Math.pow(10, token0Decimals - token1Decimals)
  const adjustedPrice = basePrice * decimalsAdjustment
  return adjustedPrice.toString()
}

export function generateDebugCSV(
  allTicks: { index: number; liquidityGross: JSBI; liquidityNet: JSBI }[],
  metadata: {
    address: string
    token0: string
    token1: string
    token0Decimals: number
    token1Decimals: number
    fee: number
    tick: number
    tickSpacing: number
    sqrtPriceX96: string
  },
  filename: string,
  userToken0?: Token,
  userToken1?: Token
): void {
  const sortedTicks = allTicks
    .filter(tick => JSBI.greaterThan(tick.liquidityGross, JSBI.BigInt(0)))
    .sort((a, b) => a.index - b.index)

  let cumulativeLiquidity = JSBI.BigInt(0)
  let csvContent = 'tick_index,liquidity_gross,liquidity_net,cumulative_liquidity,pool_price,user_price\n'

  const isUserOrderSameAsPool = userToken0 && userToken1 &&
    userToken0.address === metadata.token0 && userToken1.address === metadata.token1

  sortedTicks.forEach(tick => {
    cumulativeLiquidity = JSBI.add(cumulativeLiquidity, tick.liquidityNet)
    
    const sqrtPrice = Math.pow(1.0001, tick.index / 2)
    const tickSqrtPriceX96 = Math.floor(sqrtPrice * Math.pow(2, 96))
    const poolPrice = calculatePriceFromSqrtPriceX96(tickSqrtPriceX96.toString(), metadata.token0Decimals, metadata.token1Decimals)
    
    const userPrice = isUserOrderSameAsPool ? poolPrice : (1 / parseFloat(poolPrice)).toString()
    csvContent += `${tick.index},${tick.liquidityGross.toString()},${tick.liquidityNet.toString()},${cumulativeLiquidity.toString()},${poolPrice},${userPrice}\n`
  })

  const currentTick = metadata.tick
  const tickSpacing = metadata.tickSpacing || 60
  const lowerTick = Math.floor(currentTick / tickSpacing) * tickSpacing
  const upperTick = Math.ceil(currentTick / tickSpacing) * tickSpacing

  const metadataHeader = `# Pool Metadata\n`
  const metadataInfo = `# Pool Address: ${metadata.address}\n`
  const tokenInfo = `# Pool Token0: ${metadata.token0} (${metadata.token0Decimals} decimals)\n`
  const token1Info = `# Pool Token1: ${metadata.token1} (${metadata.token1Decimals} decimals)\n`
  const userToken0Info = userToken0 ? `# User Token0: ${userToken0.symbol} (${userToken0.address})\n` : ''
  const userToken1Info = userToken1 ? `# User Token1: ${userToken1.symbol} (${userToken1.address})\n` : ''
  const userOrderInfo = userToken0 && userToken1 ? `# User Order Same as Pool: ${isUserOrderSameAsPool}\n` : ''
  const feeInfo = `# Fee: ${metadata.fee} (${(metadata.fee / 10000).toFixed(2)}% / ${metadata.fee / 100}bp)\n`
  const currentTickInfo = `# Current Tick: ${metadata.tick}\n`
  const lowerTickInfo = `# Lower Tick: ${lowerTick}\n`
  const upperTickInfo = `# Upper Tick: ${upperTick}\n`
  const sqrtPriceInfo = `# Sqrt Price X96: ${metadata.sqrtPriceX96}\n`
  const totalTicksInfo = `# Total Active Ticks: ${sortedTicks.length}\n`
  const poolPriceLogicInfo = `# Pool Price Logic: P = token1/token0 (internal pool price)\n`
  const userPriceLogicInfo = userToken0 && userToken1 ?
    `# User Price Logic: ${isUserOrderSameAsPool ? 'P = token1/token0 (matches pool order)' : 'P = token0/token1 (opposite to pool, reciprocal)'}\n` : ''
  const timestampInfo = `# Generated: ${new Date().toISOString()}\n\n`

  const fullCsvContent = metadataHeader + metadataInfo + tokenInfo + token1Info + userToken0Info + userToken1Info + userOrderInfo + feeInfo +
    currentTickInfo + lowerTickInfo + upperTickInfo + sqrtPriceInfo + totalTicksInfo +
    poolPriceLogicInfo + userPriceLogicInfo + timestampInfo + csvContent

  fs.writeFileSync(filename, fullCsvContent)
  console.log(`✅ Debug CSV file saved to: ${filename}`)
}