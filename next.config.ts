import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Spotify album artwork is served from several CDN hosts depending on
    // region and asset age — oEmbed returns image-cdn-*.spotifycdn.com,
    // the Web API returns i.scdn.co.
    remotePatterns: [
      { protocol: "https", hostname: "**.scdn.co" },
      { protocol: "https", hostname: "**.spotifycdn.com" },
    ],
  },
};

export default nextConfig;
