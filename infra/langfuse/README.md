# Langfuse 로컬 설치 (테스트용)

Confluence 문서 "Langfuse-Multimodal" 2절(신규 설치 · 개발용 단일 호스트)을 스크립트로 옮긴 것입니다.
Langfuse 서버 `v4.98.0`을 Docker Compose로 띄웁니다.

## 실행

Docker와 Docker Compose v2가 동작하는 계정에서 실행합니다. swe3에서는 Docker Desktop이 `manta` 계정에서 돌고 있으므로 `manta`로 실행합니다.

```bash
bash infra/langfuse/install.sh
```

- 기본 설치 위치는 `~/langfuse/lf-local`입니다. `LANGFUSE_DIR=/경로`로 바꿀 수 있습니다.
- git 저장소 안에는 설치하지 않습니다. 비밀값이 든 `.env`가 커밋되는 것을 막기 위해서입니다.
- 셸에 있는 `LANGFUSE_*` 환경변수가 `.env`를 덮어쓰지 않도록 깨끗한 환경에서 다시 실행됩니다.
- 공개 포트는 모두 `127.0.0.1`에만 엽니다: 웹 3000, MinIO 9090, AI Gateway 3031.

## 확인과 접속

```bash
curl -s http://127.0.0.1:3000/api/public/health   # {"status":"OK","version":"4.98.0"}
```

노트북에서 SSH 터널을 연 뒤 브라우저로 `http://localhost:3000`에 접속합니다.

```bash
ssh -N -L 3000:127.0.0.1:3000 -L 9090:127.0.0.1:9090 swe3
```

## 주의

- `lf-local/.env`에는 DB 비밀번호와 암호화 키가 들어 있습니다. Git에 올리지 말고 안전하게 백업합니다.
- `docker compose -f compose.local.yml down -v`는 데이터를 지웁니다.
