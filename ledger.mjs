import TransportNodeHid from '@ledgerhq/hw-transport-node-hid'
import Eth from '@ledgerhq/hw-app-eth'
import Trx from '@ledgerhq/hw-app-trx'

const Transport = TransportNodeHid.default
const AppEth = Eth.default
const AppTrx = Trx.default

/**
 * @param {string} addressesCount
 * @returns {Promise<Array[string]|null>}
 */
async function getEthAddress (addressesCount) {
  try {
    const addresses = []
    const transport = await Transport.create()
    const appEth = new AppEth(transport)

    for (let i = 0; i < addressesCount; i++) {
      const res = await appEth.getAddress(`m/44'/60'/${i}'/0/0`)

      addresses.push(`${i}) ${res.address}`)
    }

    return addresses
  } catch (e) {
    console.error(`getTrxAddress failed, e:`, e)
  }

  return null
}

/**
 * @param {number} addressesCount
 * @returns {Promise<Array[string]|null>}
 */
async function getTrxAddress (addressesCount) {
  try {
    const addresses = []
    const transport = await Transport.create()
    const trx = new AppTrx(transport)

    for (let i = 0; i < addressesCount; i++) {
      const res = await trx.getAddress(`m/44'/195'/${i}'/0/0`)

      addresses.push(`${i}) ${res.address}`)
    }

    return addresses
  } catch (e) {
    console.error(`getTrxAddress failed, e:`, e)
  }

  return null
}

/**
 * @returns {Promise<{versionN: string, version: number}|null>}
 */
async function getVersion () {
  try {
    const transport = await Transport.create()
    const trx = new AppTrx(transport)
    const res = await trx.getAppConfiguration()

    if (res && res.version) {
      return {
        version: res.version,
        versionN: res.versionN
      }
    }
  } catch (e) {
    console.error(`getVersion failed, e:`, e)
  }

  return null
}
