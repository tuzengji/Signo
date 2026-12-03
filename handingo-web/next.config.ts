import type { NextConfig } from "next";
import { networkInterfaces } from "node:os";
import { mkdirSync } from "node:fs";
import path from "node:path";

const localAddresses = Object.values(networkInterfaces()).flatMap((addresses) =>
  (addresses ?? []).filter((address) => address.family === "IPv4" && !address.internal)
    .map((address) => address.address),
);

// 旧名字 SIGNO_* 的环境变量照样有效
const localPreview = (process.env.HANDINGO_LOCAL_PREVIEW ?? process.env.SIGNO_LOCAL_PREVIEW) === "1";
const serialBuild = process.env.HANDINGO_SERIAL_BUILD_DIR ?? process.env.SIGNO_SERIAL_BUILD_DIR;

const nextConfig: NextConfig = {
  basePath: process.env.NEXT_PUBLIC_BASE_PATH ?? '',
  skipTrailingSlashRedirect: Boolean(process.env.NEXT_PUBLIC_BASE_PATH),
  // Keep the desktop build separate from development previews.
  distDir: localPreview ? ".next-local" : ".next",
  // 头像和小动物的图不常换：让浏览器存一天，过期后先用旧的再去查新的（改图后最迟一天生效）
  // 原来的「词语本」改成了「错题本」，旧地址跳过去
  async redirects() {
    return [{ source: "/wordbook", destination: "/mistakes", permanent: false }];
  },
  async headers() {
    return [{ source: "/art/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] }];
  },
  allowedDevOrigins: ["localhost", "127.0.0.1", ...localAddresses],
  ...(serialBuild ? { experimental: { cpus: 1 } } : {}),
  webpack(config, { dev }) {
    if (!dev && process.platform === "win32") {
      // Webpack's concurrent recursive mkdir can fail with EPERM on Windows.
      // Prepare actual asset directories before Webpack emits files in parallel.
      const root = path.resolve(process.cwd(), localPreview ? ".next-local" : ".next");
      config.plugins.push({
        apply(compiler: { outputPath: string; hooks: { emit: { tap: (name: string, callback: (compilation: { getAssets: () => { name: string }[] }) => void) => void } } }) {
          compiler.hooks.emit.tap("HandingoSerialDirectories", (compilation) => {
            const directories = new Set(compilation.getAssets().map((asset) => path.dirname(path.resolve(compiler.outputPath, asset.name))));
            for (const directory of directories) {
              const relative = path.relative(root, directory);
              if (relative === ".." || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) throw new Error("Build output is outside the project build directory");
              mkdirSync(directory, { recursive: true });
            }
          });
        },
      });
    }
    return config;
  },
};

export default nextConfig;
