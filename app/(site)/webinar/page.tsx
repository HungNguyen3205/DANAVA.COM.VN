import '../site-webinar.css';
import '../site-media.css';
import '../site-webinar-event.css';
import { WebinarEventPage, webinarEventMetadata } from '@/components/site/webinar/event/EventPage';

/** /webinar/: trang sự kiện của webinar chính (components/site/webinar/event/EventPage.tsx). */
export const dynamic = 'force-dynamic';

export const generateMetadata = webinarEventMetadata;

export default function Page() {
  return <WebinarEventPage />;
}
