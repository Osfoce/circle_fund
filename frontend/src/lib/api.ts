const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3001').replace(/\/$/, '')

export type WalletIdentity = {
  publicKey: string
  network: 'testnet'
  verifiedAt?: string | null
}

export type WalletSession = {
  token: string
  tokenType: 'Bearer'
  expiresAt: string
  wallet: WalletIdentity
}

export type CircleDraftInput = {
  name: string
  purpose: string
  category?: string
  contributionAmountBaseUnits: string
  startAt: string
  endAt: string
  maxMembers: number
  consentVersion: number
}

export type CircleSummary = {
  id: string
  name: string
  purpose: string
  category: string | null
  network: 'testnet'
  contractId: string | null
  status: string
  organizerWallet: string
  memberCount: number
  maxMembers: number
  onChain: boolean
  createdAt: string
  updatedAt?: string
}

export type PreparedTransaction = {
  transactionId: string
  method: string
  status: 'PREPARED'
  requiredWallet: string
  network: 'testnet'
  networkPassphrase: string
  unsignedXdr: string
  preparedHash: string
}

export type TransactionState = {
  transactionId: string
  status: 'PREPARED' | 'SUBMITTED' | 'CONFIRMED' | 'FAILED'
  txHash: string | null
  ledger?: string | null
}

type ApiErrorBody = {
  error?: {
    code?: string
    message?: string
    details?: unknown
  }
}

async function request<T>(path: string, init: RequestInit = {}, token?: string): Promise<T> {
  const headers = new Headers(init.headers)
  if (init.body && !headers.has('content-type')) headers.set('content-type', 'application/json')
  if (token) headers.set('authorization', `Bearer ${token}`)

  const response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers })
  if (response.status === 204) return undefined as T

  const body = (await response.json().catch(() => ({}))) as ApiErrorBody & T
  if (!response.ok) {
    throw new Error(body.error?.message ?? `CircleFund API request failed (${response.status})`)
  }
  return body
}

export async function requestWalletChallenge(wallet: string): Promise<{
  challengeId: string
  message: string
  expiresAt: string
}> {
  return request('/v1/auth/challenge', {
    method: 'POST',
    body: JSON.stringify({ wallet }),
  })
}

export async function verifyWalletChallenge(
  challengeId: string,
  signatureBase64: string,
): Promise<WalletSession> {
  return request('/v1/auth/verify', {
    method: 'POST',
    body: JSON.stringify({ challengeId, signature: signatureBase64 }),
  })
}

export async function getCurrentWallet(token: string): Promise<{
  wallet: WalletIdentity | null
  user: { id: string; displayName: string | null; email: string | null } | null
}> {
  return request('/v1/me', {}, token)
}

export async function logoutWallet(token: string): Promise<void> {
  return request('/v1/auth/logout', { method: 'POST' }, token)
}

export async function listCircles(token: string): Promise<{ circles: CircleSummary[] }> {
  return request('/v1/circles', {}, token)
}

export type CircleDetails = CircleSummary & {
  purpose: string
  contributionAmountBaseUnits: string
  assetAddress: string
  startAt: string
  endAt: string
  consentVersion: number
  chain: { availability: 'available' | 'unavailable' | 'not_deployed'; overview?: {
    status: string
    memberCount: number
    totalPoolBaseUnits: string
    totalPaidOutBaseUnits: string
    accounting: Record<string, unknown>
  } }
}

export async function getCircle(circleId: string, token: string): Promise<{ circle: CircleDetails }> {
  return request(`/v1/circles/${circleId}`, {}, token)
}

export async function createCircleDraft(
  input: CircleDraftInput,
  token: string,
): Promise<{ circle: CircleSummary; nextStep: string }> {
  return request('/v1/circles', {
    method: 'POST',
    body: JSON.stringify(input),
  }, token)
}

export async function prepareCircleTransaction(
  circleId: string,
  method: string,
  args: Record<string, unknown>,
  token: string,
): Promise<PreparedTransaction> {
  return request(`/v1/circles/${circleId}/transactions/${method}/prepare`, {
    method: 'POST',
    headers: { 'idempotency-key': crypto.randomUUID() },
    body: JSON.stringify({ args }),
  }, token)
}

export async function submitSignedTransaction(
  transactionId: string,
  signedXdr: string,
  token: string,
): Promise<{ transactionId: string; txHash: string; status: 'SUBMITTED' | 'FAILED' }> {
  return request(`/v1/transactions/${transactionId}/submit`, {
    method: 'POST',
    body: JSON.stringify({ signedXdr }),
  }, token)
}

export async function getTransactionState(transactionId: string, token: string): Promise<TransactionState> {
  return request(`/v1/transactions/${transactionId}`, {}, token)
}

export async function associateCircleContract(
  circleId: string,
  contractId: string,
  token: string,
): Promise<{ circle: { id: string; contractId: string; status: string; network: 'testnet'; onChain: boolean }; nextStep: string }> {
  return request(`/v1/circles/${circleId}/contract`, {
    method: 'POST',
    body: JSON.stringify({ contractId }),
  }, token)
}

export async function signInWithWallet(
  publicKey: string,
  signMessage: (message: string) => Promise<string>,
): Promise<WalletSession> {
  const challenge = await requestWalletChallenge(publicKey)
  const signature = await signMessage(challenge.message)
  return verifyWalletChallenge(challenge.challengeId, signature)
}
