import type { socialPlatforms } from "../lib/social-links";

type SocialIconName = (typeof socialPlatforms)[number]["key"] | "email" | "resume";

const icons = {
  linkedin: <>
    <rect x="3" y="3" width="18" height="18" rx="3" />
    <path d="M8 11v6m0-10v.01M12 17v-6m0 2.7a2.5 2.5 0 0 1 5 0V17" />
  </>,
  github: <path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7a5.44 5.44 0 0 0-1.5-3.77A5.07 5.07 0 0 0 18.91 1S17.73.65 15 2.48a13.38 13.38 0 0 0-7 0C5.27.65 4.09 1 4.09 1A5.07 5.07 0 0 0 4 4.75a5.44 5.44 0 0 0-1.5 3.8c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 8 18.13V22" />,
  instagram: <>
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <path d="M17.5 6.5h.01" />
  </>,
  youtube: <>
    <rect x="2" y="5" width="20" height="14" rx="4" />
    <path d="m10 9 5 3-5 3z" />
  </>,
  whatsapp: <>
    <path d="M21 11.5a9 9 0 0 1-13.2 8L3 21l1.5-4.8A9 9 0 1 1 21 11.5Z" />
    <path d="M8.6 7.9c-.8.2-1.2 1.1-.9 2.1a8.8 8.8 0 0 0 5.8 5.8c1 .3 1.9-.1 2.1-.9l.3-1.2-2.4-1.1-.8 1a5.7 5.7 0 0 1-2.8-2.8l1-.8-1.1-2.4z" />
  </>,
  email: <>
    <rect x="2.5" y="5" width="19" height="14" rx="2" />
    <path d="m3 6 9 7 9-7" />
  </>,
  resume: <>
    <path d="M7 3.5h7l4 4V20a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 20V5a1.5 1.5 0 0 1 1-1.5Z" />
    <path d="M14 3.5V8h4M9 12h6m-6 3h6m-6 3h4" />
  </>,
};

export default function SocialIcon({ name }: { name: SocialIconName }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {icons[name]}
    </svg>
  );
}
