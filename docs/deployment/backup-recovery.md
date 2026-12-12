# Cloud Deployment & Backup Architecture (Contabo Cloud)

- **Hosting:** Contabo Cloud VPS/VDS running Docker Compose / Swarm with Nginx reverse proxy + Let's Encrypt TLS 1.3.
- **Database:** MongoDB 7 Replica Set (`rs0`) on Contabo SSD/NVMe with per-service logical DB users.
- **File Storage:** Local Contabo persistent volume (`/var/lib/shivvilon/storage`) served securely via `document-service` signed-token endpoints (no external S3 fees).
- **Backups:**
  - Automated daily `mongodump --oplog` compressed archives + Contabo server snapshots.
  - Incremental `rsync` of `/var/lib/shivvilon/storage` to secondary backup volume/off-box archive.
  - Monthly restore drill into an isolated staging MongoDB instance before Phase 10 go-live.
