import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    resolveAlias: {
      "react-multi-date-picker/calendars/persian":
        "react-date-object/calendars/persian",
      "react-multi-date-picker/locales/persian_fa":
        "react-date-object/locales/persian_fa",
    },
  },
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      "react-multi-date-picker/calendars/persian":
        "react-date-object/calendars/persian",
      "react-multi-date-picker/locales/persian_fa":
        "react-date-object/locales/persian_fa",
    };
    return config;
  },
};

export default nextConfig;
