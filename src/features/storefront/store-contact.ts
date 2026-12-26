export const storeContact = {
  name: "Unique Kids Zone",
  phone: "+91 88731 16257",
  phoneHref: "tel:+918873116257",
  whatsappHref: "https://wa.me/918873116257",
  address: "Main Road, Basantpur, opposite Middle School",
};

// Platform homepages until the store supplies its official social profile URLs.
export const storeSocialLinks = [
  { name: "Facebook", href: "https://www.facebook.com/" },
  { name: "Instagram", href: "https://www.instagram.com/" },
  { name: "YouTube", href: "https://www.youtube.com/" },
  { name: "WhatsApp", href: storeContact.whatsappHref },
  { name: "X", href: "https://x.com/" },
  { name: "LinkedIn", href: "https://www.linkedin.com/" },
  { name: "Telegram", href: "https://telegram.org/" },
] as const;
