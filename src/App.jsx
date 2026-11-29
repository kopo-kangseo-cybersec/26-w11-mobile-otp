import { useEffect, useMemo, useState } from 'react'
import { Check, Copy, KeyRound, ShieldCheck } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { generateSecret, generateTotp } from './utils/totp'
import './App.css'

const ISSUER = 'Kangseo OTP Lab'

function App() {
  const [secret, setSecret] = useState('')
  const [account, setAccount] = useState('사용자 계정')
  const [now, setNow] = useState(0)
  const [otp, setOtp] = useState('')
  const [verificationCode, setVerificationCode] = useState('')
  const [verificationMessage, setVerificationMessage] = useState('')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  const currentCounter = Math.floor(now / 30_000)

  useEffect(() => {
    if (!secret) return undefined

    let active = true
    generateTotp(secret, currentCounter * 30_000)
      .then((code) => {
        if (active) {
          setOtp(code)
          setError('')
        }
      })
      .catch((generationError) => {
        if (active) setError(generationError.message || 'OTP를 생성하지 못했습니다.')
      })
    return () => {
      active = false
    }
  }, [secret, currentCounter])

  const secondsRemaining = 30 - Math.floor((now % 30_000) / 1000)
  const progress = (secondsRemaining / 30) * 100
  const otpAuthUrl = useMemo(() => {
    if (!secret) return ''
    const label = `${encodeURIComponent(ISSUER)}:${encodeURIComponent(account.trim() || '사용자 계정')}`
    const params = new URLSearchParams({
      secret,
      issuer: ISSUER,
      algorithm: 'SHA1',
      digits: '6',
      period: '30',
    })
    return `otpauth://totp/${label}?${params}`
  }, [secret, account])

  function createNewSecret() {
    try {
      setSecret(generateSecret())
      setVerificationCode('')
      setVerificationMessage('')
      setError('')
    } catch (generationError) {
      setError(generationError.message || 'Secret을 만들지 못했습니다.')
    }
  }

  function verifyCode(event) {
    event.preventDefault()
    if (!/^\d{6}$/u.test(verificationCode)) {
      setVerificationMessage('6자리 숫자를 입력해 주세요.')
      return
    }
    setVerificationMessage(
      verificationCode === otp
        ? '인증 성공: 현재 OTP와 일치합니다.'
        : '인증 실패: 현재 OTP와 일치하지 않습니다.',
    )
  }

  async function copySecret() {
    try {
      await navigator.clipboard.writeText(secret)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      setError('클립보드에 복사할 수 없습니다. HTTPS 또는 localhost에서 다시 시도하세요.')
    }
  }

  return (
    <main className="otp-shell">
      <header className="otp-header">
        <div className="app-icon"><ShieldCheck size={23} /></div>
        <div>
          <p className="overline">LOCAL AUTHENTICATOR</p>
          <h1>OTP Studio</h1>
        </div>
        <span className="offline-pill"><span /> 오프라인 생성</span>
      </header>

      <section className="intro">
        <p className="overline">RFC 6238 · TOTP</p>
        <h2>내 브라우저에서 만드는<br />안전한 인증 코드</h2>
        <p>비밀 키와 OTP 연산은 이 기기에서만 처리됩니다.</p>
      </section>

      {error && <p className="otp-error" role="alert">{error}</p>}

      <section className="otp-card">
        <div className="account-row">
          <div className="account-avatar"><KeyRound size={20} /></div>
          <label>
            <span>계정 이름</span>
            <input
              value={account}
              onChange={(event) => setAccount(event.target.value)}
              maxLength={80}
              aria-label="계정 이름"
            />
          </label>
        </div>

        <div className="code-panel" aria-live="polite">
          <span className="code-label">현재 인증 코드</span>
          <strong className="otp-code">{secret ? otp || '------' : '------'}</strong>
          <div className="timer-row">
            <span>새 코드까지</span>
            <strong>{secondsRemaining}초</strong>
          </div>
          <div className="timer-track">
            <span style={{ width: `${progress}%` }} />
          </div>
        </div>

        <button type="button" className="primary-button" onClick={createNewSecret}>
          <KeyRound size={17} /> {secret ? '새 Secret 발급' : '안전한 Secret 발급'}
        </button>

        {secret && (
          <div className="secret-row">
            <div>
              <span className="code-label">Base32 Secret</span>
              <code>{secret}</code>
            </div>
            <button type="button" className="icon-button" onClick={copySecret} aria-label="Secret 복사">
              {copied ? <Check size={17} /> : <Copy size={17} />}
            </button>
          </div>
        )}
      </section>

      {secret && (
        <section className="setup-grid">
          <article className="setup-card qr-card">
            <div>
              <p className="overline">AUTHENTICATOR APP</p>
              <h3>스마트폰에 등록하기</h3>
              <p>인증기 앱으로 QR 코드를 스캔하세요.</p>
            </div>
            <div className="qr-frame">
              <QRCodeSVG value={otpAuthUrl} size={172} level="M" includeMargin />
            </div>
            <p className="qr-caption">Google · Microsoft · 2FAS 등</p>
          </article>

          <article className="setup-card verify-card">
            <p className="overline">VERIFY CODE</p>
            <h3>코드 확인</h3>
            <p>인증기 앱에 표시된 6자리 번호를 입력하세요.</p>
            <form onSubmit={verifyCode}>
              <label className="sr-only" htmlFor="verification-code">6자리 코드</label>
              <input
                id="verification-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                value={verificationCode}
                onChange={(event) => {
                  setVerificationCode(event.target.value.replace(/\D/gu, '').slice(0, 6))
                  setVerificationMessage('')
                }}
                placeholder="000000"
              />
              <button type="submit" className="verify-button">확인</button>
            </form>
            {verificationMessage && (
              <p className={verificationMessage.startsWith('인증 성공') ? 'verify-result success' : 'verify-result'} role="status">
                {verificationMessage}
              </p>
            )}
          </article>
        </section>
      )}

      <aside className="security-note">
        <ShieldCheck size={20} />
        <div>
          <strong>비밀 키는 서버로 전송되지 않습니다</strong>
          <p>키는 화면에만 표시되며 저장하지 않습니다. 실제 계정의 Secret 대신 실습용 키를 사용하세요.</p>
        </div>
      </aside>
      <footer>시간 기반 일회용 비밀번호 · HMAC-SHA1 · 6자리 · 30초 주기</footer>
    </main>
  )
}

export default App
