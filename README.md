# PokéRogue 범용 멀티플랫폼 앱

`https://github.com/samheuk7/pokerogue` 저장소를 기반으로 **macOS 범용(Apple Silicon + Intel), Windows, iOS(iPhone/iPad), Android**에서 구동할 수 있도록 구성한 통합 앱 프로젝트입니다.

## 아키텍처

- **게임 코어 (`game/`)**: `samheuk7/pokerogue` + `assets` / `locales` 서브모듈 (`build:app` 오프라인 스탠드얼론 번들)
- **데스크톱 (`electron/`)**: Electron + `electron-builder`
  - 커스텀 프로토콜(`pokerogue://app/`)로 오프라인 내장 번들 구동 (`localStorage` / `IndexedDB` 세이브 유지)
  - 상단 `게임` 메뉴에서 **오프라인 모드(내장)** ↔ **온라인 모드(pokerogue.net)** 전환 지원
  - macOS Universal(`arm64` + `x64`) `.dmg` / `.zip` 및 Windows `x64` 설치형(NSIS) / 포터블(`.exe`) 지원
- **모바일 (`ios/`, `android/`)**: Capacitor 7 (iOS는 CocoaPods 없이 Swift Package Manager 사용)
  - PokéRogue 내장 터치 컨트롤(D-Pad, A/B, 메뉴)과 `viewport-fit=cover` 지원

## 사전 준비 및 빌드 명령어

### 1. 게임 웹 번들 빌드 (최초 또는 게임 업데이트 시)

```bash
npm run game:submodules
npm run game:build
```

### 2. macOS 범용 앱 (Apple Silicon + Intel)

```bash
# 개발 모드 바로 실행
npm run desktop:dev

# macOS Universal (.dmg / .zip) 패키징 -> release/
npm run desktop:build:mac
```

### 3. Windows 앱 (`x64` NSIS 설치 파일 + 포터블)

Windows PC 또는 GitHub Actions(`.github/workflows/build-all.yml`)에서 실행합니다.

```bash
npm run game:build
npm run desktop:build:win
```

### 4. iPhone / iPad (iOS)

```bash
# 웹 번들을 iOS 프로젝트로 동기화
npm run mobile:sync

# Xcode에서 열기 (시뮬레이터 또는 실제 iPhone에 서명 후 설치)
npm run mobile:ios:open
```

### 5. Android

```bash
# 웹 번들을 Android 프로젝트로 동기화
npm run mobile:sync

# Android Studio에서 열기 (또는 android/ 폴더에서 ./gradlew assembleDebug 실행)
npm run mobile:android:open
```

## CI 자동 빌드 (4개 플랫폼 전체)

`.github/workflows/build-all.yml`을 새 GitHub 저장소에 올리면 태그(`v*`) 푸시 또는 수동 실행(`workflow_dispatch`)으로 macOS Universal, Windows `.exe`, Android `.apk`, iOS 시뮬레이터 빌드를 한 번에 생성할 수 있습니다.
