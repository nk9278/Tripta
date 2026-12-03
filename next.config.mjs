/** @type {import('next').NextConfig} */
// Production on Hostinger shared hosting is a static export (npm run build:hostinger) plus the PHP API in /api.
// `next dev` keeps working as before; set NEXT_PUBLIC_API_PROXY=http://127.0.0.1:8090 to forward /api to a local PHP server.
const isExport = process.env.EXPORT === "1";
const nextConfig = {
  trailingSlash: true,
  images: { unoptimized: true },
  ...(isExport ? { output: "export" } : {}),
  ...(isExport
    ? {}
    : {
        async redirects() {
          return [
            { source: "/services", destination: "/work-with-schools/", permanent: true },
            { source: "/blog", destination: "/articles/", permanent: true },
            { source: "/blog/:slug", destination: "/articles/:slug/", permanent: true },
            { source: "/writing", destination: "/anubhuti/", permanent: true },
          ];
        },
        async rewrites() {
          const proxy = process.env.NEXT_PUBLIC_API_PROXY;
          return { beforeFiles: [...(proxy ? [{ source: "/api/:path*", destination: `${proxy}/api/:path*` }] : [])] };
        },
      }),
};
export default nextConfig;
