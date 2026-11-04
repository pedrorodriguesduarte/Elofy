# CI

O pipeline real vive em [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml).

Jobs:

1. Install com lockfile congelado
2. Prettier check
3. Lint / typecheck / test via Turborepo
4. `pnpm audit --audit-level=high`
5. Gitleaks (secret scanning)
6. Teste de integração com Postgres (`pnpm test:int`)
7. Build dos apps

Dependabot: `.github/dependabot.yml`.
