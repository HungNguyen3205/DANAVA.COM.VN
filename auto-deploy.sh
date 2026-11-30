#!/usr/bin/env bash
# Tự triển khai: chạy bằng Cron Job của cPanel (vd. mỗi 2 phút). Khi GitHub Actions vừa build xong bản mới
# (nhánh `deploy` khác bản đang chạy) → gọi deploy.sh. Không có gì mới → thoát ngay, không tốn tài nguyên.
#
#   Cron (cPanel → Cron Jobs):  */2 * * * *  bash $HOME/danava.com.vn/auto-deploy.sh >/dev/null 2>&1
#   Nhật ký:                    ~/danava-deploy.log   (giữ ~500 dòng cuối)
#   Tạm dừng tự triển khai:     touch ~/danava-deploy.pause      (xóa file để bật lại)
set -u
APP_DIR="${APP_DIR:-$HOME/danava.com.vn}"
LOG="${DEPLOY_LOG:-$HOME/danava-deploy.log}"
LOCK="$HOME/.danava-deploy.lock"
[ -f "$HOME/danava-deploy.pause" ] && exit 0
cd "$APP_DIR" 2>/dev/null || exit 0
[ -d .git ] || exit 0

# Một lần chạy tại một thời điểm (cron gọi lại khi lần trước chưa xong → bỏ qua)
exec 9>"$LOCK"
if command -v flock >/dev/null 2>&1; then flock -n 9 || exit 0; fi

git fetch -q origin deploy 2>/dev/null || exit 0
[ "$(git rev-parse HEAD)" = "$(git rev-parse origin/deploy)" ] && exit 0

{
  printf '\n===== %s  tu trien khai %s -> %s =====\n' "$(date '+%F %T')" "$(git rev-parse --short HEAD)" "$(git rev-parse --short origin/deploy)"
  WAIT=0 bash "$APP_DIR/deploy.sh"
  echo "ket thuc: ma $?"
} >>"$LOG" 2>&1

# Giữ nhật ký gọn
tail -n 500 "$LOG" >"$LOG.tmp" 2>/dev/null && mv "$LOG.tmp" "$LOG"
