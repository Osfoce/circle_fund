import { getAddress, getNetwork, requestAccess, signMessage, signTransaction } from '@stellar/varial-sdk'
import {
  getCurrentWallet,
  signInWithWallet,
  type WalletSession,
} from './api'

const SESSION_KEY = 'circlefund-wallet-session'
export const TESTNET_PASSPHRASE = 'Test SDF Network ; September 2015'

export function readWalletSession(): WalletSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const session = JSON.parse(raw) as WalletSession
    if (!session.token || new Date(session.expiresAt).getTime() <= Date.now()) {
      localStorage.removeItem(SESSION_KEY)
      return null
    }
    return session
  } catch {
    localStorage.removeItem(SESSION_KEY)
    return null
  }
}

export function clearWalletSession(): void {
  localStorage.removeItem(SESSION_KEY)
}

export async function connectFreighter(): Promise<WalletSession> {
  const access = await requestAccess()
  if (access.error) throw new Error(access.error.message)
  const wallet = access.address
  if (!wallet) throw new Error('Freighter did not return an account address.')

  const network = await getNetwork()
  if (network.error) throw new Error(network.error.message)
  if (network.networkPassphrase !== TESTNET_PASSPHRASE) {
    throw new Error('Switch Freighter to Stellar Testnet, then connect again.')
  }

  const address = await getAddress()
  if (address.error) throw new Error(address.error.message)
  if (address.address !== wallet) throw new Error('The selected Freighter account changed. Connect again.')

  const session = await signInWithWallet(wallet, async (message) => {
    const result = await signMessage(message, { address: wallet, networkPassphrase: TESTNET_PASSPHRASE })
    if (result.error) throw new Error(result.error.message)
    if (result.signerAddress && result.signerAddress !== wallet) {
      throw new Error('The sign-in message was signed by a different wallet account.')
    }
    if (!result.signedMessage) throw new Error('Freighter did not return a signed message.')
    return typeof result.signedMessage === 'string'
      ? result.signedMessage
      : Array.from(result.signedMessage, (byte) => byte.toString(16).padStart(2, '0')).join('')
  })
  localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  return session
}

export async function restoreWalletSession(): Promise<WalletSession | null> {
  const session = readWalletSession()
  if (!session) return null
  try {
    const current = await getCurrentWallet(session.token)
    if (current.wallet?.publicKey !== session.wallet.publicKey) throw new Error('Wallet session identity mismatch.')
    const connected = await getAddress()
    if (connected.error || connected.address !== session.wallet.publicKey) {
      throw new Error('The active wallet account changed.')
    }
    const network = await getNetwork()
    if (network.error || network.networkPassphrase !== TESTNET_PASSPHRASE) {
      throw new Error('Freighter is not using Stellar Testnet.')
    }
    return session
  } catch {
    clearWalletSession()
    return null
  }
}

export async function signPreparedXdr(xdr: string, wallet: string): Promise<string> {
  const network = await getNetwork()
  if (network.error) throw new Error(network.error.message)
  if (network.networkPassphrase !== TESTNET_PASSPHRASE) {
    throw new Error('Switch Freighter to Stellar Testnet before signing.')
  }
  const result = await signTransaction(xdr, {
    address: wallet,
    networkPassphrase: TESTNET_PASSPHRASE,
  })
  if (result.error) throw new Error(result.error.message)
  if (result.signerAddress && result.signerAddress !== wallet) {
    throw new Error('The prepared transaction was signed by a different wallet account.')
  }
  return result.signedTxXdr
}
