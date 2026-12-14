# NOVA 가비아 서버 배포

기준: 2026-12-14. 현재 운영은 Git의 정확한 prod SHA를 새 Linux 릴리스로 배포하고 current 링크로 전환하는 방식입니다. 2026-11-23의 최초 업로드는 커밋 전 로컬 변경을 포함했던 초기 이력이며 후속 배포 기준으로 사용하지 않습니다.

## 서비스 구성

| 항목 | 구성 |
|---|---|
| 서버 | Ubuntu 24.04, 1 vCore / RAM 2GB, 공인 IP 1.201.110.199, SSH 사용자 ubuntu |
| 공개 주소 | http://1.201.110.199:8080 |
| NOVA | nova.service, 전용 비로그인 계정 nova, 127.0.0.1:4000 |
| Nginx | /etc/nginx/sites-available/nova-8080 및 sites-enabled 링크 |
| 환경 | Node.js 24, /etc/nova/nova.env (root:nova, 0640) |
| 릴리스 | /srv/nova/releases, /srv/nova/current 심볼릭 링크 |
| 실행 파일 | /srv/nova/current/apps/portal/.output/server/index.mjs |
| 기존 Canvers | sebit.service, 3001 포트, 기존 Nginx 80/443 유지 |

NOVA와 Nginx는 부팅 후 자동 시작하며 NOVA 비정상 종료 시 5초 후 재시작합니다. 4000·검증용 4002 포트는 외부에 열지 않습니다. 공개 소개·UX·Grid·Chart는 예시 데이터로 동작하며 Hub·Gateway·Nexus는 미연결입니다.

## 현재 배포와 검증 기록

- 운영 SHA: `5729bb569b4c33d1b5560801560520b3696d9186`.
- 릴리스: `/srv/nova/releases/5729bb569b4c-UxRPQq`.
- 직전 릴리스: `/srv/nova/releases/03cdf38aee0d-g3kh9F` (롤백용 보관).
- 포함 변경: PR #7 Chart Layer·/chart, PR #8 SVG/PNG 폰트 내보내기 수정, PR #10 테스트 전 Nuxt 생성 타입 준비.
- 최근 배포 검증: 타입 검사, 단위 테스트 68개, Linux 빌드, 로컬 upstream Nitro 통합 시험, 후보 메인/UX/Grid/Chart/health, 전환 후 공개 경로 200 응답.
- 운영 Chart 브라우저 검사: 18종·옵션·PNG/SVG·XML 유효성·렌더러 전환·반응형 통과. Grid 브라우저 검사: 정렬·편집·Excel 왕복·10만 행 가상화·메인/UX 이동·반응형 통과. 전체 UX 날짜 회귀는 미통과([알려진 문제](../../docs/ux/README.md)).
- 2026-12-14 읽기 전용 재확인: 동일 SHA, nova·sebit·nginx active, NOVA health 정상. 기존 Canvers HTTPS 200은 최근 배포 시 확인한 기록입니다.

## 확인과 관리

SSH 접속 후 실행합니다. 개인 키는 로컬 경로로만 사용하고 서버·Git에 업로드하지 않습니다.

```bash
cat /srv/nova/current/REVISION
readlink -f /srv/nova/current
sudo systemctl status nova --no-pager
sudo journalctl -u nova -n 100 --no-pager
curl --fail http://127.0.0.1:4000/api/health
curl --fail http://127.0.0.1:8080/api/health
# NOVA만 재시작할 때
sudo systemctl restart nova
```

설정 원본은 [nova.service](nova.service), [nova-8080.conf](nova-8080.conf)입니다. systemd 설정 수정 시 daemon-reload, Nginx 수정 시 nginx -t 통과 후 reload합니다. 환경 파일·키 내용을 로그에 출력하지 않습니다.

## 브랜치와 배포 순서

1. 작업 브랜치(feature/* 또는 fix/*) → 커밋·push → dev PR 검증·병합 → prod 승격.
2. 병합된 prod 전체 SHA를 확정하고 해당 커밋만 git archive로 만듭니다. Windows에서는 `git -c core.autocrlf=false archive --format=tar.gz --output=prod-source.tar.gz <prod-SHA>`로 Linux 스크립트 LF를 보존합니다.
3. 새 릴리스 디렉터리에 압축을 풀고 REVISION에 SHA를 기록합니다. .git·키·환경 파일·로컬 node_modules·생성 출력물은 배포하지 않습니다.
4. Linux에서 npm ci → npm run typecheck → npm test → npm run build → npm run test:integration 순서로 검증합니다. Chart 테스트가 앱 데이터를 import하므로 새 설치에서는 타입 생성이 테스트보다 먼저입니다.
5. 후보 앱을 loopback 4002에서 실행하고 /, /ux, /grid, /chart, /api/health를 확인한 뒤 종료합니다.
6. 이전 링크 경로를 기록한 뒤 current를 원자적으로 전환하고 nova.service만 재시작합니다. 시작/health 실패 시 직전 링크를 복원하고 NOVA를 다시 시작합니다.
7. 공개 주소의 위 경로와 Chart/Grid 브라우저 검사를 확인합니다. 기존 Canvers HTTPS 응답도 확인합니다. 릴리스 로그와 REVISION은 보관합니다.

Push 자동 감지 GitHub Actions·웹훅은 없습니다. 배포 요청을 받은 세션에서 수행하며 [AGENTS.md](../../AGENTS.md)를 따릅니다.

## 2GB 서버의 Chart 빌드 제약

최근 빌드 중 SSH·웹이 무응답이 되어 사용자 승인으로 서버를 종료 후 시작했습니다. 당시 시스템 전체 장애 원인은 확정하지 않았습니다. 복구 후 Node 768MB·1024MB 힙 빌드는 heap out of memory로 실패했습니다.

성공한 절차는 임시 스왑 2GB 확보 후 systemd 일회성 서비스에서 Node 힙 2048MB, CPUQuota=70%, MemorySwapMax=2G, OOMScoreAdjust=500으로 빌드한 것입니다. 실제 RAM 한도 MemoryMax는 1100M에서 1300M으로 조정했고 빌드는 약 3분 50초 걸렸습니다. 빌드 중 기존 서비스 health를 확인했으며 완료 후 통합 시험·후보 검증을 거쳐 전환했습니다. 임시 스왑은 사용량 0을 확인하고 해제·삭제했으며 부팅 시 자동 설정은 추가하지 않았습니다.

[deploy-release.sh](deploy-release.sh)는 현재 Node 힙을 1024MB로 고정하며 위 스왑·자원 제한을 자동 구성하지 않습니다. **이 2GB 서버에서 현재 스크립트를 그대로 실행해 Chart 재배포를 반복하지 않습니다.** 다음 배포에서는 동일한 자원 제한 절차를 준비하거나 충분한 메모리의 Linux 빌드 환경을 확보한 뒤 진행해야 합니다. 자원 제한 자동화는 후속 작업입니다. 스크립트의 후보 경로 검증에는 /chart가 포함되어 있습니다.

## 방화벽과 복구 경계

사용자가 가비아 인바운드 TCP 8080 허용 규칙을 추가한 뒤 공개 접속을 확인했습니다. 기존 SSH·HTTP·HTTPS 규칙은 유지합니다. OS 방화벽 상태는 최초 점검 당시 UFW 비활성·nftables 규칙 없음이었으며 현행 상태는 필요 시 재확인합니다.

NOVA 배포 중 Canvers 설정·서비스·데이터를 수정하지 않습니다. 서버 전체 종료/시작은 두 서비스에 함께 영향을 주므로 서비스 재시작과 구분합니다. 서버·스토리지 삭제는 복구 절차에 포함하지 않습니다.
