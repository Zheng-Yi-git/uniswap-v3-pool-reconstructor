/**
 * Uniswap V3 Tick Data Fetching Module - Optimized with Multicall
 */

import { ethers } from 'ethers'
import { Contract, Provider } from 'ethers-multicall'
import { TICK_SPACINGS, MIN_TICK, MAX_TICK, TICKS_PER_WORD } from './constants'
import { getRpcUrl } from './config'
import JSBI from 'jsbi'

export interface TickData {
  index: number
  liquidityGross: string
  liquidityNet: string
  feeGrowthOutside0X128: string
  feeGrowthOutside1X128: string
  tickCumulativeOutside: string
  secondsPerLiquidityOutsideX128: string
  secondsOutside: number
  initialized: boolean
}

export class Tick {
  public readonly index: number
  public readonly liquidityGross: JSBI
  public readonly liquidityNet: JSBI

  constructor({ index, liquidityGross, liquidityNet }: {
    index: number
    liquidityGross: JSBI
    liquidityNet: JSBI
  }) {
    this.index = index
    this.liquidityGross = liquidityGross
    this.liquidityNet = liquidityNet
  }
}

export function tickToWord(tick: number, tickSpacing: number): number {
  let compressed = Math.floor(tick / tickSpacing)
  if (tick < 0 && tick % tickSpacing !== 0) {
    compressed -= 1
  }
  return compressed >> 8
}

export async function getAllInitializedTicks(
  poolContract: ethers.Contract,
  fee: number
): Promise<number[]> {
  const tickSpacing = TICK_SPACINGS[fee as keyof typeof TICK_SPACINGS]
  if (!tickSpacing) {
    throw new Error(`Unsupported fee tier: ${fee}`)
  }

  const minWord = tickToWord(MIN_TICK, tickSpacing)
  const maxWord = tickToWord(MAX_TICK, tickSpacing)

  // Initialize multicall
  const ethersProvider = new ethers.providers.JsonRpcProvider(getRpcUrl())
  const multicallProvider = new Provider(ethersProvider)
  await multicallProvider.init()

  const poolContractMulticall = new Contract(poolContract.address, [
    'function tickBitmap(int16) external view returns (uint256)',
    'function ticks(int24) external view returns (uint128 liquidityGross, int128 liquidityNet, uint256 feeGrowthOutside0X128, uint256 feeGrowthOutside1X128, int56 tickCumulativeOutside, uint160 secondsPerLiquidityOutsideX128, uint32 secondsOutside, bool initialized)'
  ])

  // Prepare all tickBitmap calls
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const calls: any[] = []
  const wordPosIndices: number[] = []
  
  for (let i = minWord; i <= maxWord; i++) {
    wordPosIndices.push(i)
    calls.push(poolContractMulticall.tickBitmap(i))
  }

  console.log(`Using multicall to fetch bitmap data for ${calls.length} words...`)

  // Use multicall to batch fetch bitmap data
  const results: bigint[] = (await multicallProvider.all(calls)).map(
    (ethersResponse) => {
      return BigInt(ethersResponse.toString())
    }
  )

  // Parse bitmap to find all initialized ticks
  const tickIndices: number[] = []

  for (let j = 0; j < wordPosIndices.length; j++) {
    const ind = wordPosIndices[j]
    const bitmap = results[j]

    if (bitmap !== 0n) {
      for (let i = 0; i < TICKS_PER_WORD; i++) {
        const bit = 1n
        const initialized = (bitmap & (bit << BigInt(i))) !== 0n
        if (initialized) {
          const tickIndex = (ind * TICKS_PER_WORD + i) * tickSpacing
          tickIndices.push(tickIndex)
        }
      }
    }
  }
  
  console.log(`Found ${tickIndices.length} initialized ticks`)
  return tickIndices
}

export async function getAllTickData(
  poolContract: ethers.Contract,
  tickIndices: number[]
): Promise<TickData[]> {
  if (tickIndices.length === 0) {
    return []
  }

  // Initialize multicall
  const ethersProvider = new ethers.providers.JsonRpcProvider(getRpcUrl())
  const multicallProvider = new Provider(ethersProvider)
  await multicallProvider.init()

  const poolContractMulticall = new Contract(poolContract.address, [
    'function tickBitmap(int16) external view returns (uint256)',
    'function ticks(int24) external view returns (uint128 liquidityGross, int128 liquidityNet, uint256 feeGrowthOutside0X128, uint256 feeGrowthOutside1X128, int56 tickCumulativeOutside, uint160 secondsPerLiquidityOutsideX128, uint32 secondsOutside, bool initialized)'
  ])

  // Prepare all ticks calls
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const calls: any[] = []
  for (const index of tickIndices) {
    calls.push(poolContractMulticall.ticks(index))
  }

  console.log(`Using multicall to fetch detailed data for ${calls.length} ticks...`)

  // Use multicall to batch fetch tick data
  const results = await multicallProvider.all(calls)

  // Build tick data array
  const tickData: TickData[] = []

  for (let i = 0; i < tickIndices.length; i++) {
    const index = tickIndices[i]
    const ethersResponse = results[i]

    tickData.push({
      index,
      liquidityGross: ethersResponse.liquidityGross.toString(),
      liquidityNet: ethersResponse.liquidityNet.toString(),
      feeGrowthOutside0X128: ethersResponse.feeGrowthOutside0X128.toString(),
      feeGrowthOutside1X128: ethersResponse.feeGrowthOutside1X128.toString(),
      tickCumulativeOutside: ethersResponse.tickCumulativeOutside.toString(),
      secondsPerLiquidityOutsideX128: ethersResponse.secondsPerLiquidityOutsideX128.toString(),
      secondsOutside: ethersResponse.secondsOutside,
      initialized: ethersResponse.initialized
    })
  }

  return tickData
}

export function convertToSDKTicks(tickData: TickData[]): Tick[] {
  return tickData.map(data => new Tick({
    index: data.index,
    liquidityGross: JSBI.BigInt(data.liquidityGross),
    liquidityNet: JSBI.BigInt(data.liquidityNet)
  }))
}

export async function fetchAllPoolTicks(
  poolContract: ethers.Contract,
  fee: number
): Promise<Tick[]> {
  console.log('Starting to fetch tick data using multicall...')
  
  // 1. Get all initialized tick indices
  const tickIndices = await getAllInitializedTicks(poolContract, fee)
  
  if (tickIndices.length === 0) {
    console.log('No initialized ticks found')
    return []
  }

  // 2. Get detailed data for all ticks
  const tickData = await getAllTickData(poolContract, tickIndices)
  
  // 3. Convert to SDK Tick objects
  const sdkTicks = convertToSDKTicks(tickData)
  
  console.log(`Successfully fetched ${sdkTicks.length} tick data`)
  return sdkTicks
}