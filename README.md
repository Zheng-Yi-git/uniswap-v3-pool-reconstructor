# Uniswap V3 Pool Data Reconstruction Tool

This is a TypeScript tool for reconstructing Uniswap V3 pool data. It fetches complete tick data from pools, calculates cumulative liquidity distribution, and generates CSV data for analysis.

## 🎯 Core Features

- ✅ **Pool Data Reconstruction**: Reconstruct complete Uniswap V3 pool state
- ✅ **Tick Data Fetching**: Fetch liquidity data for all active ticks
- ✅ **Cumulative Liquidity Calculation**: Calculate real effective liquidity distribution
- ✅ **Multicall Optimization**: Use multicall to reduce RPC requests (99.75% reduction in calls)
- ✅ **CSV Debug Files**: Generate detailed debug data for analysis

## 📁 Project Structure

```
uniswap-v3-pool-reconstructor/
├── src/
│   ├── index.ts              # Main entry file - pool reconstruction and data processing
│   ├── pool-builder.ts       # Pool reconstruction core module - cumulative liquidity calculation
│   ├── pool-contract.ts      # Pool contract interaction - get pool metadata
│   ├── tick-fetcher.ts       # Tick data fetching - Multicall optimization
│   ├── pool-address.ts       # Pool address calculation - CREATE2 algorithm
│   ├── config.ts             # Configuration file - RPC endpoints and pool parameters
│   └── constants.ts          # Constant definitions - tokens, fee tiers, etc.
├── package.json
├── tsconfig.json
├── .eslintrc.json           # ESLint configuration
├── .gitattributes           # Git attributes configuration
└── README.md
```

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure RPC Endpoint

Configure your RPC endpoint in `src/config.ts`:

```typescript
export const CurrentConfig: ExampleConfig = {
  env: Environment.MAINNET,
  rpc: {
    mainnet: 'https://mainnet.infura.io/v3/YOUR_API_KEY', // Replace with your API key
  },
  pool: {
    token0: USDC_TOKEN,
    token1: WETH_TOKEN,
    fee: FeeAmount.MEDIUM,
  },
}
```

### 3. Run the Program

```bash
# Development mode (recommended)
npm run dev

# Production mode
npm run build && npm start
```

### 4. View Results

The program will generate one file:
- `debug_ticks_${timestamp}.csv` - Detailed debug data (CSV format)

## 📊 Performance Optimization

### Multicall Optimization
- **Before optimization**: 804 RPC requests (fetching tick data individually)
- **After optimization**: 2 RPC requests (batch fetching all data)
- **Performance improvement**: 99.75% reduction in network requests

### Technical Implementation
```typescript
// Batch fetch bitmap data
const results = await multicallProvider.all(calls)

// Batch fetch tick data
const tickData = await multicallProvider.all(tickCalls)
```

## 📈 Data Output

### CSV Debug Files
Contains the following columns:
- `tick_index`: Tick index
- `liquidity_gross`: Gross liquidity
- `liquidity_net`: Net liquidity
- `cumulative_liquidity`: Cumulative liquidity
- `pool_price`: Internal pool price (token1/token0)
- `user_price`: User display price (adjusted for decimals)

### Metadata Information
- Pool address and token information
- User input and pool definition comparison
- Fee information (percentage and basis points)
- Current tick and closest valid tick
- Price logic explanation

## 🧠 Key Concepts

### Net Liquidity (liquidityNet)
- **Positive value**: Liquidity range starts at this tick, liquidity increases
- **Negative value**: Liquidity range ends at this tick, liquidity decreases

### Cumulative Liquidity (cumulativeLiquidity)
- Calculated by summing liquidityNet values
- Represents the active liquidity distribution across price ranges
- Used to calculate effective liquidity for each price range

### Tick Spacing
- Different fee tiers correspond to different tick spacing
- 0.01% → 1 tick spacing
- 0.05% → 10 tick spacing
- 0.3% → 60 tick spacing
- 1% → 200 tick spacing

## 🔧 Development Tools

### Code Quality
```bash
# Code checking
npm run lint

# Auto fix
npm run lint:fix
```

### Build and Clean
```bash
# Clean build files
npm run clean

# Rebuild
npm run rebuild
```

## 📝 Example Output

### CSV Debug Data
```csv
# Pool Metadata
# Pool Address: 0x8ad599c3A0ff1De082011EFDDc58f1908eb6e6D8
# Pool Token0: 0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48 (6 decimals)
# Pool Token1: 0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2 (18 decimals)
# User Token0: WETH (0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2)
# User Token1: USDC (0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48)
# Fee: 3000 (0.30% / 30bp)
# Current Tick: 193894
# Lower Tick: 193860
# Upper Tick: 193920

tick_index,liquidity_gross,liquidity_net,cumulative_liquidity,pool_price,user_price
-887220,2006535523361635,2006535523361635,2006535523361635,2.95427841831853e-51,3.3849213188551284e+50
```

## 🛠️ Tech Stack

- **TypeScript**: Type-safe JavaScript
- **Ethers.js**: Ethereum interaction library
- **Ethers-Multicall**: Batch RPC call optimization
- **Uniswap SDK**: Uniswap V3 SDK integration
- **JSBI**: Big integer calculation library

## 📄 License

MIT License

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📞 Contact

For any questions, please open an issue on GitHub.