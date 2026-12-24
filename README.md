# PAWS (Personal ArtWall Show)

손그림을 찍어 올려 반듯하게 자르고, 나만의 아트월에 전시하는 웹 서비스. 기획은 [PLAN.md](PLAN.md)를 참고하세요.

## 배포 (Supabase + Vercel)

PAWS는 `paws` 스키마, 전용 DB 계정 `paws_app`, 비공개 버킷 `paws-artworks`만 사용하므로 다른 앱이 있는 Supabase 프로젝트에 함께 넣을 수 있습니다.

1. Supabase SQL Editor에서 `supabase/migrations/`의 파일을 **이름 순서대로** 실행합니다.
2. SQL Editor에서 앱 계정의 비밀번호를 정해 로그인을 켭니다. 비밀번호는 긴 영문·숫자 조합으로 하세요.

```sql
alter role paws_app with login password '여기에_비밀번호';
```

3. Vercel에서 이 저장소를 가져오고 환경변수 4개를 넣습니다.

| 이름 | 값 |
|---|---|
| `DATABASE_URL` | Supabase → Connect → Transaction pooler 주소에서 사용자 `postgres.프로젝트ID`를 `paws_app.프로젝트ID`로, 비밀번호를 위에서 정한 것으로 바꾼 값 |
| `CODE_SECRET` | `openssl rand -hex 32` 결과. **바꾸면 기존 코드로 입장할 수 없음** |
| `SUPABASE_URL` | Supabase 프로젝트 URL |
| `SUPABASE_SECRET_KEY` | Supabase → Settings → API Keys에서 PAWS용으로 새로 만든 secret key. 프로젝트 전체 권한이 있으니 서버에만 둘 것 |

서버 함수는 `vercel.json`에서 도쿄(`hnd1`)로 지정했습니다. Supabase 리전(도쿄)과 같은 곳이며, 프로젝트를 옮기면 함께 바꾸세요.

네 값 모두 서버에서만 쓰입니다. `NEXT_PUBLIC_`을 붙이지 마세요.

## 로컬 개발

Node.js 22.18 이상과 Postgres가 필요합니다. `.env.example`을 `.env.local`로 복사해 채우고 마이그레이션을 실행하세요. `SUPABASE_*`를 비워 두면 이미지는 `.storage/`에 저장됩니다.

```bash
npm install
npm run dev
```

검사: `npm test`(계산·검증 로직), `npm run typecheck`, `npm run lint`

## 구조

- `src/app`: 화면, 서버 액션(`actions.ts`), API. 이미지는 `/img/[id]/[kind]`가 권한을 확인하고 내보냅니다.
- `src/lib`: DB, 세션, 저장소, 격자 배치(`wall-layout.ts`), 크롭 계산(`crop.ts`)
- `src/lib/client`: 브라우저에서 하는 사진 읽기, 원근 보정과 보정(`warp.ts`)
- `src/components`: 업로드 편집기, 아트월 편집기, 공통 UI

## 코드를 잊은 유저

코드는 해시로만 저장되어 확인할 수 없습니다. 새 코드의 해시를 만들어 `paws.users.code_hash`를 바꿔 주세요.

```bash
printf 'code:새코드' | openssl dgst -sha256 -hmac "$CODE_SECRET"
```
