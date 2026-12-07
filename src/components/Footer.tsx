import { site } from '../content/site';
import { useNow } from '../hooks/useNow';
import './Footer.css';

const DAY_MS = 86_400_000;

export function Footer() {
  const now = useNow();
  const days = Math.floor((now.getTime() - new Date(site.birthDate).getTime()) / DAY_MS);
  const time = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: site.timeZone,
  }).format(now);

  return (
    <footer className="site-footer">
      <p>
        I&rsquo;ve been {site.firstName} for {days.toLocaleString('en-US')} days.
      </p>
      <p>
        {site.city} &middot; {time} &middot; &copy; {now.getFullYear()}
      </p>
    </footer>
  );
}
