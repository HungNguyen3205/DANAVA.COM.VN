/*
 * Service worker của ứng dụng quản trị DANAVA (chỉ phạm vi /admin/, đăng ký ở components/admin/AdminApp.tsx).
 * Tin đẩy không mang nội dung (lib/admin-push.ts): nhận tin thì hỏi máy chủ bằng phiên đăng nhập rồi hiện thông báo.
 * Số đỏ trên icon ứng dụng (setAppBadge) = số khách mới chưa xử lý; trang admin cũng cập nhật số này khi mở (components/AdminShell.tsx).
 * Bấm thông báo: mở / chuyển tới cửa sổ quản trị đang mở.
 */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

self.addEventListener('push', event => {
  event.waitUntil((async () => {
    let items = [], badge = -1;
    try {
      const res = await fetch('/api/admin/push/latest/', { credentials: 'same-origin', cache: 'no-store' });
      if (res.ok) { const j = await res.json(); items = j.items || []; badge = typeof j.badge === 'number' ? j.badge : -1; }
    } catch { /* mất mạng: hiện thông báo chung */ }
    // Số đỏ trên icon ứng dụng = số khách mới chưa xử lý (iPhone iOS 16.4+, Android, máy tính)
    try {
      if (badge > 0 && self.navigator.setAppBadge) await self.navigator.setAppBadge(badge);
      else if (badge === 0 && self.navigator.clearAppBadge) await self.navigator.clearAppBadge();
    } catch { /* không hỗ trợ */ }
    if (!items.length) items = [{ title: 'DANAVA Admin', body: 'Có cập nhật mới về khách hàng. Mở để xem chi tiết.', url: '/admin/khach-hang-moi/', tag: 'danava-lead' }];
    for (const n of items.slice(0, 3)) {
      await self.registration.showNotification(n.title, { body: n.body, tag: n.tag, renotify: true, icon: '/icons/icon-192.png', badge: '/icons/icon-192.png', data: { url: n.url } });
    }
  })());
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const url = new URL((event.notification.data && event.notification.data.url) || '/admin/', self.location.origin).href;
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of wins) {
      if (new URL(w.url).pathname.startsWith('/admin')) { await w.focus(); if ('navigate' in w) await w.navigate(url).catch(() => {}); return; }
    }
    await self.clients.openWindow(url);
  })());
});
