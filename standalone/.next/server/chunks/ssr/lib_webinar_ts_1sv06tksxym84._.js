module.exports=[157024,a=>{"use strict";let b=["Chủ nhật","Thứ Hai","Thứ Ba","Thứ Tư","Thứ Năm","Thứ Sáu","Thứ Bảy"],c=a=>String(a).padStart(2,"0");function d(a){let b=new Date(a+252e5);return`${c(b.getUTCHours())}:${c(b.getUTCMinutes())}`}let e=a=>new Date(a).toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,""),f=a=>a.replace(/\\/g,"\\\\").replace(/;/g,"\\;").replace(/,/g,"\\,").replace(/\r?\n/g,"\\n");a.s(["W",0,["Chưa mở","1 cơ sở","2–3 cơ sở","4 cơ sở trở lên"],"X",0,["Phòng Gym","CLB Yoga","Studio Pilates","Phòng Fitness","Spa & Wellness","Chuỗi nhiều cơ sở","Chuẩn bị mở phòng tập","Khác"],"j",0,["Dưới 100 hội viên","100–300 hội viên","300–1.000 hội viên","Trên 1.000 hội viên"],"_",0,{registered:"Đã đăng ký",confirmed:"Đã xác nhận",attended:"Đã tham dự",no_show:"Không tham dự",waitlist:"Danh sách chờ",cancelled:"Đã huỷ"},"c",0,{open:"Mở đăng ký",closed:"Đóng đăng ký",cancelled:"Đã huỷ"},"U",0,{webinar:"Webinar",workshop:"Workshop"},"Z",0,{draft:"Nháp",published:"Đã xuất bản",scheduled:"Hẹn giờ xuất bản"},"Y",0,[{id:"quan-ly-van-hanh",label:"Quản lý và vận hành doanh nghiệp"},{id:"quan-ly-phong-tap",label:"Quản lý Gym, Yoga, Pilates, Spa"},{id:"digital-marketing",label:"Digital Marketing"},{id:"ung-dung-ai",label:"Ứng dụng AI"},{id:"website-landing",label:"Thiết kế Website & Landing Page"},{id:"setup-phong-gym",label:"Setup phòng Gym"},{id:"chuyen-doi-so",label:"Chuyển đổi số"},{id:"kinh-doanh-hoi-vien",label:"Kinh doanh và phát triển hội viên"}],"z",0,function(a){let b=new URLSearchParams({action:"TEMPLATE",text:a.title,dates:`${e(a.startsAt)}/${e(a.endsAt)}`,details:a.details,ctz:"Asia/Ho_Chi_Minh"});return`https://calendar.google.com/calendar/render?${b.toString()}`},"a",0,function(a,b=Date.now()){return`BEGIN:VCALENDAR\r
VERSION:2.0\r
PRODID:-//DANAVA Solutions//Webinar//VI\r
CALSCALE:GREGORIAN\r
METHOD:PUBLISH\r
BEGIN:VEVENT\r
UID:${a.uid}@danava.com.vn\r
DTSTAMP:${e(b)}\r
DTSTART:${e(a.startsAt)}\r
DTEND:${e(a.endsAt)}\r
SUMMARY:${f(a.title)}\r
DESCRIPTION:${f(a.details)}\r
URL:${a.url}\r
BEGIN:VALARM\r
TRIGGER:-PT1H\r
ACTION:DISPLAY\r
DESCRIPTION:Webinar DANAVA sắp bắt đầu\r
END:VALARM\r
END:VEVENT\r
END:VCALENDAR\r
`},"M",0,function(a){if("string"!=typeof a||a.length>25)return"";let b=a.replace(/[\s.\-()]/g,"");return b.startsWith("+84")?b="0"+b.slice(3):/^84\d{9,10}$/.test(b)&&(b="0"+b.slice(2)),/^0[1-9]\d{8,9}$/.test(b)?b:""},"T",0,a=>`${a.days.map(a=>b[a]).join(", ")} \xb7 ${a.start}–${a.end}`,"A",0,a=>a.normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").replace(/Đ/g,"D").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,80),"I",0,a=>"string"==typeof a&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(a)&&a.length<=120&&"cam-on"!==a,"V",0,function(a){let d=new Date(a+252e5);return`${b[d.getUTCDay()]}, ${c(d.getUTCDate())}/${c(d.getUTCMonth()+1)}/${d.getUTCFullYear()}`},"s",0,function(a){let d=new Date(a+252e5);return{weekday:b[d.getUTCDay()],dow:d.getUTCDay(),day:c(d.getUTCDate()),month:d.getUTCMonth()+1,year:d.getUTCFullYear()}},"$",0,(a,b)=>`${d(a)}–${d(b)}`])}];

//# sourceMappingURL=lib_webinar_ts_1sv06tksxym84._.js.map