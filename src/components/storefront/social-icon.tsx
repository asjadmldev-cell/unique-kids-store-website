export type SocialName = "Facebook" | "X" | "WhatsApp" | "Telegram" | "LinkedIn" | "Instagram" | "YouTube";

export function SocialIcon({ name }: { name: SocialName }) {
  return <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    {name === "Facebook" && <path d="M20 2H4a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h8v-8H9v-3h3V8c0-3 1.8-4.5 4.4-4.5 1.3 0 2.4.1 2.7.2v3h-1.8c-1.4 0-1.7.7-1.7 1.7V11h3.3l-.5 3h-2.8v8H20a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2Z" />}
    {name === "X" && <path d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3l-4.9-7.4L5.5 22H2.3l8.2-9.5L.8 2h6.5l4.5 6.7L18.9 2Zm-1.1 18h1.7L6.4 3.9H4.6L17.8 20Z" />}
    {name === "WhatsApp" && <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20.5 11.8a8.6 8.6 0 0 1-12.7 7.6L3 21l1.5-4.6A8.6 8.6 0 1 1 20.5 11.8Z"/><path d="m8.2 7.2 1.5 2.6-1 1.1c.8 1.8 2.2 3.1 4 3.9l1.1-1.2 2.7 1.4c-.2 1.7-1.1 2.2-2.7 2-3.7-.6-6.8-3.7-7.4-7.4-.2-1.3.4-2.1 1.8-2.4Z"/></g>}
    {name === "Telegram" && <path d="m21.5 3.5-3.3 16.1c-.2 1.1-.9 1.4-1.8.9l-5-3.7-2.4 2.3c-.3.3-.5.5-1 .5l.4-5.1 9.3-8.4c.4-.4-.1-.6-.6-.3L5.6 13 1 11.5c-1-.3-1-1 .2-1.4L19.5 3c.8-.3 1.6-.1 2 .5Z" />}
    {name === "LinkedIn" && <path d="M20.5 2h-17A1.5 1.5 0 0 0 2 3.5v17A1.5 1.5 0 0 0 3.5 22h17a1.5 1.5 0 0 0 1.5-1.5v-17A1.5 1.5 0 0 0 20.5 2ZM8 19H5V9h3v10ZM6.5 7.7a1.8 1.8 0 1 1 0-3.6 1.8 1.8 0 0 1 0 3.6ZM19 19h-3v-5.2c0-1.3-.1-2.8-1.8-2.8s-2 1.3-2 2.7V19h-3V9h2.9v1.4h.1c.4-.8 1.4-1.7 2.9-1.7 3.1 0 3.9 2 3.9 4.6V19Z" />}
    {name === "Instagram" && <g fill="none" stroke="currentColor" strokeWidth="1.9"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></g>}
    {name === "YouTube" && <><path d="M23 7s-.2-1.7-.9-2.4c-.9-.9-1.9-.9-2.4-1C16.4 3.4 12 3.4 12 3.4s-4.4 0-7.7.2c-.5.1-1.5.1-2.4 1C1.2 5.3 1 7 1 7S.8 9 .8 11v2c0 2 .2 4 .2 4s.2 1.7.9 2.4c.9.9 2.1.9 2.6 1 1.9.2 7.5.2 7.5.2s4.4 0 7.7-.3c.5 0 1.5-.1 2.4-1 .7-.7.9-2.4.9-2.4s.2-2 .2-4v-2c0-2-.2-4-.2-4Z"/><path d="m9.5 8 6.5 4-6.5 4Z" fill="#ff0033"/></>}
  </svg>;
}
