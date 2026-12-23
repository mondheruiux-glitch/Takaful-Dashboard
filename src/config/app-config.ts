import packageJson from "../../package.json";

const currentYear = new Date().getFullYear();

export const APP_CONFIG = {
  name: "Takaful UK",
  product: "Staff Operations",
  version: packageJson.version,
  copyright: `© ${currentYear}, Takaful UK.`,
  meta: {
    title: "Takaful UK — Staff Operations",
    description:
      "Internal operations dashboard for Takaful UK home cover: claims, payouts, contributions, pool and compliance.",
  },
};
