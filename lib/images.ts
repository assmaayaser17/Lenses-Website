// Central image map.
// Everything lives in /public/images. The color keys below point at real lens photos;
// the storefront picks its color covers from the catalog itself (lib/colors.ts), so these
// are only fallbacks and demo-seed images.
export const IMG = {
  emblem: "/images/emblem.jpg",
  adminLogo: "/images/logo-admin.jpg", // square brand logo (lens + LENSES SHAMA on pink), admin login
  adminLogoWide: "/images/logo-admin-wide.jpg", // same logo cropped wide, admin sidebar
  logo: "/images/logo.jpg",
  logoPink: "/images/logo-pink.jpg",
  logoWordmark: "/images/logo-wordmark.png", // lens + LENSES SHAMA, transparent, for the nav bar
  logoFull: "/images/logo-full.png",
  hero: "/images/hero-pink-blazer.jpg", // previous hero kept at /images/hero.jpg
  founder: "/images/founder.jpg",
  hazel: "/images/lenses/urban-layer/breeze-hazel.jpg",
  lightHazel: "/images/lenses/nana/gloria.jpg",
  honey: "/images/lenses/dasio/delicious-honey.jpg",
  gray: "/images/lenses/urban-layer/gosh-n-gray.jpg",
  caramel: "/images/lenses/fresh-lady-yearly/glaze-brown.jpg",
  blue: "/images/lenses/urban-layer/monaco-blue.jpg",
  brown: "/images/lenses/fresh-lady-yearly/cold-tea-brown.jpg",
  silverMist: "/images/lenses/dasio/precious-gray.jpg",
  green: "/images/lenses/nana/cat-green.jpg",
  igSecretGray: "/images/lenses/fresh-lady-yearly/secret-gray.jpg",
  packaging: "/images/accessories/magic-box.jpg",
} as const;

export type ImageKey = keyof typeof IMG;
