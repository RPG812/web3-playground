const API_KEY_ETHER = '' // Doesn't work without etherscan api key. Create key: https://etherscan.io/
const ETHER_API_URL = 'https://api.etherscan.io/api'
const TRON_API_URL = 'https://apilist.tronscanapi.com/api'

const ETH_ADDRESSES = []
const TRON_ADDRESSES = []

/**
 * @typedef {object} TRC20Tx
 * @property {timestamp} ts
 * @property {number} value
 * @property {string} age
 * @property {string} hash
 * @property {string} from // from address
 * @property {string} route // 'in' or 'out'
 * @property {string} to // recipient address
 * @property {boolean} confirmed
 */

/**
 * @typedef {object} ERC20Tx
 * @property {timestamp} ts
 * @property {number} value
 * @property {number} fee
 * @property {string} hash
 * @property {string} age
 * @property {string} from
 * @property {string} route
 * @property {string} to
 */

/**
 * Отдает баланс USDT на кошельке в сети TRC20 или null при ошибке
 * @param {string} address
 * @returns {Promise<number|null>}
 */
async function getBalanceTRC20 (address) {
  return getTronBalance(address, 'USDT')
}

/**
 * Отдает баланс TRX или null при ошибке
 * @param {string} address
 * @returns {Promise<number|null>}
 */
async function getBalanceTRX (address) {
  return getTronBalance(address, 'trx')
}

/**
 * @param {string} address
 * @param {string} token
 * @returns {Promise<number|null>}
 */
async function getTronBalance (address, token) {
  const url = `${TRON_API_URL}/account/tokens`
  const query = {
    address,
    token
  }

  try {
    const res = await (await fetch(getPath(url, query))).json()

    if (res.total && res.data) {
      if (res.total === 1) {
        const tokenObj = res.data[0]

        if (tokenObj.tokenAbbr === token) {
          return parseFloat(tokenObj.quantity)
        }
      } else {
        console.error(`getBalanceTRC20 ${address}: response contains more than 1 data obj. Data:`, res.data)
        // я таких случаев не ловил, но не могу быть уверен, что это не возможно
      }
    }
  } catch (e) {
    console.error(`getBalanceTRC20 for ${address} failed, e:`, e)
  }

  return null
}

/**
 * Если задать только адрес - вернет массив входящих транзакций trc20 USDT за последние сутки
 * @param {object} options
 * @param {string} options.address
 * @param {number} [options.startTime]
 * @param {number} [options.endTime]
 * @param {string} [options.route] // Поменять на 'out', если нужны исходящие транзакции
 * @param {Array} [options.txs]
 * @param {number} [options.start]
 * @returns {Promise<Array[TRC20Tx]|null>}
 */
async function getTransactionsTRC20 ({
  address,
  startTime = Date.now() - 24 * 60 * 60 * 1000,
  endTime = 0,
  route = 'in',
  txs = [],
  start = 0
}) {
  const url = `${TRON_API_URL}/token_trc20/transfers`
  const limit = 50
  const query = {
    contract_address: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t', // USDT TRC20 contract address
    confirm: false, // 'true' - get only confirmed transfers
    limit,
    start
  }

  if (startTime) {
    query.start_timestamp = startTime
  }

  if (endTime) {
    query.end_timestamp = endTime
  }

  if (route === 'in') {
    query.toAddress = address
  } else {
    query.fromAddress = address
  }

  try {
    const res = await (await fetch(getPath(url, query))).json()

    if (res) {
      const data = res.token_transfers

      if (data && data.length > 0) {
        const parsedTxs = parseTronTxData(data, route)
        const allParsedTxs = [...txs, ...parsedTxs]

        if (parsedTxs.length === limit) {
          await delay(200)

          return getTransactionsTRC20({
            address,
            startTime,
            endTime,
            txs: allParsedTxs,
            start: start + limit
          })
        } else {
          return allParsedTxs
        }
      }
    }
  } catch (e) {
    console.error(`getTransactionsERC20 failed for ${address}, e:`, e)
  }

  return null
}

/**
 * @param {object} txs
 * @param {string} route
 * @returns {Array}
 */
function parseTronTxData (txs, route) {
  const parsedTxs = []

  for (const txData of txs) {
    const ts = parseInt(txData.block_ts)
    const age = getAge(ts / 1000)
    const from = txData.from_address
    const to = txData.to_address

    parsedTxs.push({
      ts,
      value: round(parseInt(txData.quant) / 1e6, 6),
      age,
      hash: txData.transaction_id,
      from,
      route,
      to,
      confirmed: txData.confirmed
    })
  }

  return parsedTxs
}

/**
 * @param {string} hash
 * @returns {number|null}
 */
async function checkTrc20Tx (hash) {
  const url = `${TRON_API_URL}/transaction-info`

  try {
    const res = await (await fetch(getPath(url, { hash }))).json()

    if (res.contractRet === 'SUCCESS' && res.contractData) {
      const to = res.contractData.to_address
      const amount = res.contractData.amount

      if (TRON_ADDRESSES.includes(to)) {
        return amount
      }
    }
  } catch (e) {
    console.error(`checkTrc20Tx failed`)
  }

  return null
}

/**
 * Возвращает текущий баланс USDT erc20 или null при ошибке
 * @param {string} address
 * @returns {Promise<number|null>}
 */
async function getBalanceERC20 (address) {
  const query = {
    address,
    module: 'account',
    action: 'tokenbalance',
    contractaddress: '0xdAC17F958D2ee523a2206206994597C13D831ec7', // USDT ERC20 contract address
    tag: 'latest',
    apikey: API_KEY_ETHER
  }

  try {
    const res = await (await fetch(getPath(ETHER_API_URL, query))).json()

    if (res.status === '1') {
      return parseFloat(res.result) / 1e6
    }
  } catch (e) {
    console.error(`getBalanceERC20 for ${address} failed, e:`, e)
  }

  return null
}

/**
 * Возвращает текущий баланс ETH или null при ошибке
 * @param {string} address
 * @returns {Promise<number|null>}
 */
async function getBalanceETH (address) {
  const query = {
    address,
    module: 'account',
    action: 'balance',
    tag: 'latest',
    apikey: API_KEY_ETHER
  }

  try {
    const res = await (await fetch(getPath(ETHER_API_URL, query))).json()

    if (res.result) {
      return res.result / 1e18
    }
  } catch (e) {
    console.error(`getBalanceETH for ${address} failed, e:`, e)
  }

  return null
}

/**
 * Если задать только адрес - вернет массив входящих транзакций erc20 USDT за последние сутки
 * @param {object} options
 * @param {string} options.address
 * @param {number} [options.startTime]
 * @param {number} [options.endTime]
 * @param {string} [options.route]
 * @returns {Promise<Array[ERC20Tx]|null>}
 */
async function getTransactionsERC20 ({
  address,
  startTime = Date.now() - 24 * 60 * 60 * 1000,
  endTime = 0,
  route = 'in'
}) {
  const query = {
    address,
    module: 'account',
    action: 'tokentx',
    sort: 'desc', // 'asc' or 'desc'
    contractaddress: '0xdac17f958d2ee523a2206206994597c13d831ec7', // USDT ERC20 contract address
    page: 1,
    offset: 10000,
    apikey: API_KEY_ETHER
  }

  if (startTime) {
    query.startblock = await getBlockNumber(startTime, 'before')
  }

  if (endTime) {
    query.endblock = await getBlockNumber(endTime, 'after')
  }

  try {
    const res = await (await fetch(getPath(ETHER_API_URL, query))).json()

    if (res) {
      const data = res.result

      if (data && Array.isArray(data) && data.length > 0) {
        return parseEthTxData(data, address, route)
      }
    }
  } catch (e) {
    console.error(`getTransactionsERC20 failed for ${address}, e:`, e)
  }

  return null
}

/**
 * @param {number} ts
 * @param {string} closest // 'before' or 'after'
 * @returns {Promise<number>}
 */
async function getBlockNumber (ts, closest) {
  const query = {
    timestamp: Math.floor(ts / 1000),
    module: 'block',
    action: 'getblocknobytime',
    closest,
    apikey: API_KEY_ETHER
  }

  try {
    const res = await (await fetch(getPath(ETHER_API_URL, query))).json()

    if (res.result) {
      if (res.result === 'Error! No closest block found') {
        // if the "after" block doesn't exist yet, we get the "before" block
        await delay(200)

        return getBlockNumber(ts, 'before')
      } else {
        return parseInt(res.result)
      }
    }
  } catch (e) {
    console.error(`getBlockNumber failed, ts: ${ts}, e:`, e)
  }

  return 0
}

/**
 * @param {object} txs
 * @param {string} address
 * @param {string} route // 'in' or 'out'
 * @returns {Array}
 */
function parseEthTxData (txs, address, route) {
  const parsedTxs = []

  for (const txData of txs) {
    const from = txData.from
    const to = txData.to
    const txRoute = address.toLowerCase() !== to.toLowerCase()
      ? address.toLowerCase() === from.toLowerCase() ? 'out' : ''
      : 'in'

    if (route !== txRoute) {
      continue
    }

    const ts = parseInt(txData.timeStamp)
    const gasPrice = parseInt(txData.gasPrice)
    const gasUsed = parseInt(txData.gasUsed)
    const age = getAge(ts)

    parsedTxs.push({
      ts,
      value: round(parseInt(txData.value) / 1e6, 6),
      fee: round(gasPrice * gasUsed / 1e18, 10),
      age,
      hash: txData.hash,
      from,
      route,
      to
    })
  }

  return parsedTxs
}

/**
 * @param {string} txhash
 * @returns {Promise<boolean>}
 */
async function checkErc20Tx (txhash) {
  const query = {
    module: 'proxy',
    action: 'eth_getTransactionByHash',
    txhash,
    apikey: API_KEY_ETHER
  }

  try {
    const res = await (await fetch(getPath(ETHER_API_URL, query))).json()

    if (res.id === 1) {
      return ETH_ADDRESSES.includes(res.result.to)
    }
  } catch (e) {
    console.error(`checkErc20Tx failed`)
  }

  return false
}

/**
 * @param {number} ts
 * @returns {string}
 */
function getAge (ts) {
  let age = ''
  const t = Date.now() - ts * 1000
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

/**
 * @param {number} amount
 * @param {number} decimal
 * @returns {number}
 */
function round (amount, decimal) {
  const factor = 10 ** decimal

  return (Math.round(amount * factor) / factor)
}

/**
 * @param {string} url
 * @param {object} query
 * @returns {string}
 */
function getPath (url, query) {
  const request = Object.entries(query).map(([key, value]) => `${key}=${value}`).join('&')

  return `${url}?${request}`
}

/**
 * @param {number} timeout
 * @return {Promise<*>}
 */
function delay (timeout) {
  return new Promise(resolve => setTimeout(resolve, timeout))
}
