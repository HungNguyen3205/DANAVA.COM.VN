# Triển khai danava.com.vn

Đẩy lên `main` → GitHub Actions test + build → nhánh `deploy` → server cPanel tự kéo về và khởi động lại (Cron Job, mỗi 2 phút).

## Cài một lần trên cPanel

1. Mở **Terminal** trong cPanel, chạy lệnh triển khai tay một lần (để server có file `auto-deploy.sh`):

   ```bash
   cd ~/danava.com.vn && git fetch origin deploy && git reset --hard origin/deploy && bash deploy.sh
   ```

2. Vào **cPanel → Cron Jobs**, thêm:
   - Thời gian: `*/2 * * * *` (mỗi 2 phút)
   - Lệnh:

   ```bash
   bash $HOME/danava.com.vn/auto-deploy.sh >/dev/null 2>&1
   ```

Từ đó, mỗi lần đẩy lên `main` khoảng 5–8 phút sau web tự cập nhật (GitHub build ~3–6 phút + cron tối đa 2 phút).

## Theo dõi / tạm dừng

- Nhật ký: `tail -n 60 ~/danava-deploy.log`
- Tạm dừng tự triển khai: `touch ~/danava-deploy.pause` · bật lại: `rm ~/danava-deploy.pause`
- Build lỗi trên GitHub (tab **Actions** đỏ) → nhánh `deploy` không đổi → web giữ nguyên bản đang chạy.

## Triển khai tay (khi cần ngay)

```bash
cd ~/danava.com.vn && git fetch origin deploy && git reset --hard origin/deploy && bash deploy.sh
```

Quay lại bản trước: `cd ~/danava.com.vn && git reset --hard <mã-commit-trước> && touch tmp/restart.txt`
