# 모바일 OTP — TOTP 2단계 인증

## 소개

RFC 6238 표준의 TOTP를 브라우저에서 생성하고 검증하는 모바일 대응 웹앱입니다. 새 Base32 Secret 발급, `otpauth://` QR 등록, 30초 주기의 6자리 코드와 카운트다운, 현재 코드 검증을 제공합니다.

## 나의 AI 기획·구현 과정

기능을 Secret 생성, TOTP 계산, QR 등록, 코드 확인 순서로 분리했습니다. Base32/HMAC 계산은 `src/utils/totp.js`에 두고 React 화면과 분리했으며, RFC 6238의 59초 SHA-1 표준 벡터를 테스트에 추가했습니다. 로컬 브라우저에서 Secret 발급, QR 표시와 현재 코드 검증을 확인했습니다.

## TOTP 원리 및 보안 점검 (사이버보안과 체크포인트)

- 20바이트 Secret은 `crypto.getRandomValues()`로 만들고 Base32로 표시합니다. 일반 `Math.random()`은 사용하지 않습니다.
- `crypto.subtle`의 HMAC-SHA1, 64-bit Big-Endian 시간 카운터, Dynamic Truncation으로 6자리 코드를 생성합니다. 30초마다 바뀌며 외부 통신 코드는 포함하지 않습니다.
- Secret은 화면 상태에만 두고 `localStorage`나 서버에 저장하지 않습니다. QR에는 같은 Secret이 포함되므로 데모용 Secret만 사용하세요.
- 자동 테스트의 RFC 벡터는 통과했고, 앱 화면에서 자체 생성 코드의 검증도 성공했습니다. 실제 스마트폰 Authenticator 앱 스캔 후 번호 일치와 DevTools Network 탭의 수동 점검은 아직 하지 않았습니다.

## 실행 및 배포 링크

- Netlify 배포 URL: https://26-w11-mobile-otp-sj.netlify.app/
- GitHub Pages 배포 URL: https://oska0706.github.io/26-w11-mobile-otp/
- 빌드/정적 검사/테스트: `npm run build`, `npm run lint`, `npm run test` 통과 (테스트 3개)

## 나만의 확장 기능

계정 이름을 QR 라벨에 반영하며, Secret 복사와 인증 결과 피드백을 제공합니다. 브라우저를 닫으면 Secret은 유지되지 않습니다.

## 배포 검증 기록 (2026-11-30)

- Netlify와 GitHub Pages에서 실제 화면을 열어 주요 기능을 확인했습니다.
- Netlify 기존 사이트를 GitHub 저장소의 `dev` 브랜치에 연결했습니다. 빌드 명령은 `npm run build`, 공개 폴더는 `dist`입니다.
- 로컬 빌드, 정적 검사와 기존 자동 테스트를 다시 실행해 통과했습니다.
- 두 배포에서 실습용 Secret과 OTP를 생성하고 현재 코드 입력 시 인증 성공을 확인했습니다. 실제 스마트폰 Authenticator 스캔은 아직 검증하지 않았습니다.
