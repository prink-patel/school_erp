# Production Release Checklist (Contabo Cloud — Phase 10)

1. **Secrets & Environment:**
   - Rotate `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `DOCUMENT_SIGNING_SECRET`, `INTERNAL_SERVICE_SECRET`.
   - Set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` (live mode).
   - Set `MSG91_AUTH_KEY`, `MSG91_SENDER_ID` (DLT-approved templates).
2. **Database (MongoDB Replica Set `rs0`):**
   - Enable MongoDB authentication (`--auth` + keyfile) and per-service DB users.
   - Run `prisma db push` / index sync for all 15 database-backed microservices.
3. **Contabo Local Storage & Backups:**
   - Mount `/var/lib/shivvilon/storage` on persistent SSD volume.
   - Schedule daily cron for `infrastructure/scripts/backup-contabo.sh` + Contabo snapshots.
   - Verify restore drill on staging MongoDB before onboarding live schools.
4. **TLS & Security:**
   - Configure Nginx with Let's Encrypt TLS 1.3 for `admin.*`, `erp.*`, `teacher.*`, `family.*`, `api.*`.
   - Confirm CI pipeline green (`pnpm build`, `pnpm typecheck`, `pnpm test`).
