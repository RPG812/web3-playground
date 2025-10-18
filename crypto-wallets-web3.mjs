import Web3 from 'web3'
import TronWeb from 'tronweb'
import { ABI, CONTRACT_ADDRESSES, METHOD_IDS } from './wallet-constants.mjs'

const API_KEY_ETHER = '' // Doesn't work without etherscan api key. Create key: https://etherscan.io/
const ETHER_API_URL = 'https://api.etherscan.io/api'
const TRON_API_URL = 'https://apilist.tronscanapi.com/api'

const INFURA_API_KEY = 'your api key'
const TRONGRID_API_KEY = 'your api key'
const TRON_PRIVATE_KEY = 'your tron private key'

const web3 = new Web3(`wss://mainnet.infura.io/ws/v3/${INFURA_API_KEY}`)
// const web3 = new Web3(`https://mainnet.infura.io/v3/${INFURA_API_KEY}`)
// const web3 = new Web3(`https://eth-mainnet.alchemyapi.io/v2/${ALCHEMY_API_KEY}`)
const tronWeb = new TronWeb({
  fullHost: 'https://api.trongrid.io',
  headers: { 'TRON-PRO-API-KEY': TRONGRID_API_KEY },
  privateKey: TRON_PRIVATE_KEY
})

const pendingTransfers = []
const approvedTransfers = []

/**
 *
 */
function checkTransfersLoop () {
  setInterval(async () => {
    if (pendingTransfers.length > 0) {
      for (let i = 0; i < pendingTransfers.length; i++) {
        const txObj = pendingTransfers[i]

        const safeBlock = (await web3.eth.getBlock('safe')).number
        const txBlock = (await web3.eth.getTransaction(txObj.hash)).blockNumber

        console.log(`checkTransfersLoop safeBlock ${safeBlock}, txBlock ${txBlock}`)

        if (txBlock <= safeBlock) {
          pendingTransfers.splice(i--, 1)
          approvedTransfers.push(txObj)
        }
      }
    }
  }, 30000)
}

/**
 * @param {string} address
 * @returns {Promise<number>}
 */
async function getBalanceTRX (address) {
  try {
    const res = await tronWeb.trx.getBalance(address)

    if (res) {
      return parseFloat(tronWeb.fromSun(res))
    }
  } catch (e) {
    console.error(`getBalanceTRX for ${address} failed, e.message: ${e.message}`)
  }

  return 0
}

/**
 * @param {string} address
 * @returns {Promise<number>}
 */
async function getBalanceTRC20 (address) {
  try {
    const contract = await tronWeb.contract().at(CONTRACT_ADDRESSES.tronUSDT)
    const res = await contract.balanceOf(address).call()

    if (res) {
      return parseFloat(tronWeb.fromSun(res))
    }
  } catch (e) {
    console.error(`getBalanceTRC20 for ${address} failed, e.message: ${e.message}`)
  }

  return 0
}

/**
 * @param {object} options
 * @param {string} [options.type] // 'TRX' or 'TRC20'
 * @param {string} options.address
 * @param {number} [options.startTime]
 * @param {number} [options.endTime]
 * @returns {Promise<Array>}
 */
async function getTransactionsTRON ({
  type = 'TRC20',
  address,
  startTime = Date.now() - 60 * 60 * 1000,
  endTime = Date.now()
}) {
  const result = []
  const lastBlock = await tronWeb.trx.getBlock('latest')

  if (lastBlock.transactions) {
    const lastBlockRawData = lastBlock.block_header.raw_data
    let blockNumber = lastBlockRawData.number
    let blockTS = lastBlockRawData.timestamp

    while (blockTS >= startTime) {
      try {
        const blockData = lastBlockRawData.number === blockNumber
          ? lastBlock
          : await tronWeb.trx.getBlock(blockNumber)
        const blockRawData = blockData.block_header.raw_data

        blockNumber--
        blockTS = blockRawData.timestamp

        if (blockData && blockData.transactions && blockTS >= startTime && blockTS < endTime) {
          const txs = blockData.transactions

          for (const txData of txs) {
            const trxTx = parseTronTx({ type, txData, address, blockTS })

            if (trxTx) {
              result.push(trxTx)
            }
          }
        }
      } catch (e) {
        console.error(`getTransactionsTRON for ${address} failed, e.message: ${e}`)
      }
    }
  }

  return result
}

/**
 * @param {object} options
 * @param {string} options.type
 * @param {object} options.txData
 * @param {string} options.address
 * @param {number} options.blockTS
 * @returns {object|null}
 */
function parseTronTx ({ type, txData, address, blockTS }) {
  let to, from, value
  const contractData = txData.raw_data.contract[0]
  const transactionValue = contractData.parameter.value

  if (contractData.type === 'TransferContract' && type === 'TRX') {
    to = tronWeb.address.fromHex(transactionValue.to_address)
    value = Number(transactionValue.amount) / 1e6
  } else if (contractData.type === 'TriggerSmartContract' && type === 'TRC20') {
    if (transactionValue.contract_address !== CONTRACT_ADDRESSES.tronHexUSDT) {
      return null
    }

    const methodId = transactionValue.data.slice(0, 8)
    const transferId = METHOD_IDS.tronTransfer
    const transferForId = METHOD_IDS.tronTransferFrom

    if (methodId === transferId || methodId === transferForId) {
      const abi = methodId === transferId ? ABI.transfer : ABI.transferFrom
      const rawDataStr = transactionValue.data
      const dataStr = transferForId
        ? `0x${rawDataStr.slice(8, 30)}00${rawDataStr.slice(32, 94)}00${rawDataStr.slice(96)}`
        : `0x${rawDataStr.slice(8, 30)}00${rawDataStr.slice(32)}`

      try {
        const decodedData = tronWeb.utils.abi.decodeParamsV2ByABI(abi, dataStr)

        to = tronWeb.address.fromHex(decodedData.to)
        value = Number(decodedData.value) / 1e6

        if (methodId === transferForId) {
          from = tronWeb.address.fromHex(decodedData.from)
        }
      } catch (e) {
        console.log(dataStr) // DEBUG
        console.error(e)
      }
    } else {
      return null
    }
  } else {
    return null
  }

  from = from || tronWeb.address.fromHex(transactionValue.owner_address)

  if (from === address || to === address) {
    return ({
      to,
      value,
      from,
      ts: blockTS,
      age: getAge(blockTS),
      hash: txData.txID,
      route: address === to ? 'IN' : 'OUT'
      // confirmed // todo
    })
  }

  return null
}

/**
 * @param {string} address
 * @returns {Promise<number>}
 */
async function getBalanceETH (address) {
  try {
    const res = await web3.eth.getBalance(address)

    if (res && typeof res === 'bigint') {
      return parseFloat(web3.utils.fromWei(res, 'ether'))
    }
  } catch (e) {
    console.error(`getBalanceETH for ${address} failed, e.message: ${e.message}`)
  }

  return 0
}

/**
 * @param {string} address
 * @returns {Promise<number>}
 */
async function getBalanceERC20 (address) {
  try {
    const tokenContract = new web3.eth.Contract(ABI.balanceOf, CONTRACT_ADDRESSES.ethUSDT)
    const res = await tokenContract.methods.balanceOf(address).call()

    if (res && typeof res === 'bigint') {
      return parseFloat(web3.utils.fromWei(res, 'mwei'))
    }
  } catch (e) {
    console.error(`getBalanceERC20 for ${address} failed, e.message: ${e.message}`)
  }

  return 0
}

/**
 * Returns confirmed eth transactions
 * Works slow with third-party api, but should be faster with our own node
 * @param {object} options
 * @param {string} [options.type] // 'ETH' or 'ERC20'
 * @param {string} options.address
 * @param {number} [options.startTime]
 * @param {number} [options.endTime]
 * @returns {Promise<Array>}
 */
async function getTransactionsETH ({
  type = 'ERC20',
  address,
  startTime = Date.now() - 60 * 60 * 1000,
  endTime = Date.now()
}) {
  const result = []
  const updAddress = address.toLowerCase()
  let blockNumber = await web3.eth.getBlockNumber()
  let blockTS = Date.now()

  while (blockTS >= startTime) {
    try {
      const blockData = await web3.eth.getBlock(blockNumber--, true)

      blockTS = Number(blockData.timestamp) * 1000

      if (blockData && blockData.transactions && blockTS >= startTime && blockTS < endTime) {
        const txs = blockData.transactions

        for (const txData of txs) {
          if (txData.from === updAddress || txData.to === updAddress) {
            if (!txData.value && type === 'ERC20') {
              const methodId = txData.input.slice(0, 10)

              if (methodId === METHOD_IDS.ethTransfer || methodId === METHOD_IDS.ethTransferFrom) {
                result.push(...(await parseERC20(txData, updAddress, blockTS)))
              }
            } else if (txData.value && type === 'ETH') {
              result.push(parseETH(txData, updAddress, blockTS))
            }
          }
        }
      }
    } catch (e) {
      console.error(`getTransactionsETH for ${address} failed, e.message: ${e.message}`)
    }
  }

  return result
}

/**
 * @param {object} txData
 * @param {string} address
 * @param {number} blockTS
 * @returns {Promise<Array>}
 */
async function parseERC20 (txData, address, blockTS) {
  const result = []
  const hash = txData.hash
  const receipt = await web3.eth.getTransactionReceipt(txData.hash)

  if (receipt && receipt.logs.length > 0) {
    for (const log of receipt.logs) {
      if (log.topics.length === 3) {
        try {
          const { from, to, value } = decodeTransferLog(log)
          const { decimals, symbol } = await getSymbolAndDecimal(log)

          result.push({
            ts: blockTS,
            value: Number(value) / parseFloat(`1e${decimals}`),
            symbol,
            age: getAge(blockTS),
            hash,
            from,
            route: address === to ? 'IN' : 'OUT',
            to
          })
        } catch (e) {
          console.error(`parseERC20 failed txData:`, txData, e)
        }
      }
    }
  }

  return result
}

/**
 * @param {object} txData
 * @param {string} address
 * @param {number} blockTS
 * @returns {object}
 */
function parseETH (txData, address, blockTS) {
  const from = txData.from
  const to = txData.to

  return ({
    ts: blockTS,
    value: parseFloat(web3.utils.fromWei(txData.value, 'ether')),
    age: getAge(blockTS),
    hash: txData.hash,
    from,
    route: address === to ? 'IN' : 'OUT',
    to
    // confirmed // todo
  })
}

/**
 * Subscription to income ERC20 transfers for a specific address
 * @param {string} address
 */
async function subscribeERC20Transfers (address) {
  const subscription = await web3.eth.subscribe('logs', {
    address: CONTRACT_ADDRESSES.ethUSDT,
    topics: [
      web3.utils.sha3('Transfer(address,address,uint256)'),
      null, // change to web3.eth.abi.encodeParameter('address', address) for getting outcome transfers from this address
      web3.eth.abi.encodeParameter('address', address) // change to null for getting outcome transfers
    ]
  })

  subscription.on('error', (error) => console.log(error))
  subscription.on('data', (data) => {
    // ERC20 transfer contains 3 topics, ERC721 (NFT) - 4.
    if (data.topics.length === 3) {
      try {
        const { from, to, value } = decodeTransferLog(data)

        const tx = {
          from,
          to,
          value: parseFloat(web3.utils.fromWei(value, 'mwei')),
          hash: data.transactionHash
        }

        pendingTransfers.push(tx)

        console.log(tx)
      } catch (e) {
        console.error(e)
      }
    }
  })
}

/**
 * @param {object} log
 * @returns {object}
 */
function decodeTransferLog (log) {
  return web3.eth.abi.decodeLog(ABI.logInputs, log.data, log.topics)
}

/**
 *
 * @param {object} log
 * @returns {Promise<{bigint, string}>}
 */
async function getSymbolAndDecimal (log) {
  const abi = [ABI.symbol, ABI.decimals]
  const contract = new web3.eth.Contract(abi, log.address)

  try {
    const symbol = await contract.methods.symbol().call()
    const decimals = await contract.methods.decimals().call()

    if (symbol && decimals) {
      return { decimals, symbol }
    }
  } catch (e) {
    console.error(e)
  }
}

/**
 * @param {string} to // address to
 * @param {number} value // in trx
 * @returns {Promise<void>}
 */
async function sendTrx (to, value) {
  try {
    return tronWeb.trx.sendTransaction(to, value * 1e6, TRON_PRIVATE_KEY)
  } catch (e) {
    console.error(`send ${value} TRX to ${to} failed, e.message: ${e.message}`)
  }
}

/**
 * @param {string} to // address to
 * @param {number} value // in USDT
 * @returns {Promise<string<hash>|null>}
 */
async function sendTrc20 (to, value) {
  try {
    const contract = await tronWeb.contract().at(CONTRACT_ADDRESSES.tronUSDT)

    return contract.transfer(to, value * 1e6).send()
  } catch (e) {
    console.error(`send ${value} USDT TRC20 to ${to} failed, e.message: ${e.message}`)
  }

  return null
}

/**
 * @param {number} ts
 * @returns {string}
 */
function getAge (ts) {
  let age = ''
  const t = Date.now() - ts
  const d = Math.floor(t / (1000 * 60 * 60 * 24))
  const h = Math.floor((t / (1000 * 60 * 60)) % 24)
  const m = Math.floor((t / (1000 * 60)) % 60)
  const s = Math.floor((t / 1000) % 60)

  age += d ? `${d}d ` : ''
  age += h ? `${h}h ` : ''
  age += m ? `${m}m ` : ''
  age += s ? `${s}s` : ''

  return age
}

// checkTransfersLoop()
// await subscribeERC20Transfers('*******')

// const balanceTRX = await getBalanceTRX('*******')
// const balanceTRC20 = await getBalanceTRC20('*******')

// const transactionsETH = await getTransactionsETH({
//   type: 'ERC20',
//   address: '*******',
//   // address: '*******',
//   startTime: Date.now() - 20 * 60 * 1000
//   // endTime: Date.now() - 5 * 60 * 1000
// })

// const transactionsTRON = await getTransactionsTRON({
//   // type: 'TRX',
//   address: '*******'
//   // address: '*******',
//   // startTime: Date.now() - 10 * 60 * 1000
//   // endTime: Date.now() - 5 * 60 * 1000
// })

// const balanceTRC20 = await getBalanceTRC20('*******')
// const balanceTRX = await getBalanceTRX('*******')
// const balanceERC20 = await getBalanceERC20('*******')
// const balanceETH = await getBalanceETH('*******')
// const transactionsTRX = await getTransactionsTRX(
//   '*******'
// '*******'
// startTime: Date.now() - 100000000000,
// endTime: Date.now(),
// route: 'out'
// )

// console.log(balanceTRC20)
// console.log(balanceTRX)
// console.log(balanceERC20)
// console.log(balanceETH)
// console.log(transactionsTRON)
// console.log(transactionsTRX)
