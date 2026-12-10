export const app = {
  name: "ContactClean",
  slug: "contactclean",
  tagline: "Messy contact lists in. A CRM you can trust out.",
  repoUrl: "https://github.com/SohaibRamzan01/contactclean",
  liveUrl: "https://contactclean-sohaib.vercel.app",
  portfolioUrl: "https://muhammadsohaib.vercel.app",
  upworkUrl: "https://www.upwork.com/freelancers/sohaibramzan",
} as const;

export function hireUrl() {
  return `${app.portfolioUrl}/?project=${app.slug}#contact`;
}
