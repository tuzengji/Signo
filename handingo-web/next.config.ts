import type { NextConfig } from "next";
import { networkInterfaces } from "node:os";
import { mkdirSync } from "node:fs";
import path from "node:path";

const localAddresses = Object.values(networkInterfaces()).flatMap((addresses) =>
  (addresses ?? []).filter((address) => address.family === "IPv4" && !address.internal)
    .map((address) => address.address),
);

const nextConfig: NextConfig = {
  basePath: process.env.NEXT_PUBLIC_BASE_PATH ?? '',
  skipTrailingSlashRedirect: Boolean(process.env.NEXT_PUBLIC_BASE_PATH),
  // Keep the desktop build separate from development previews.
  distDir: process.env.SIGNO_LOCAL_PREVIEW === "1" ? ".next-local" : ".next",
  allowedDevOrigins: ["localhost", "127.0.0.1", ...localAddresses],
  ...(process.env.SIGNO_SERIAL_BUILD_DIR ? { experimental: { cpus: 1 } } : {}),
  webpack(config, { dev }) {
    if (!dev && process.platform === "win32") {
      // Webpack's concurrent recursive mkdir can fail with EPERM on Windows.
      // Prepare actual asset directories before Webpack emits files in parallel.
      const root = path.resolve(process.cwd(), process.env.SIGNO_LOCAL_PREVIEW === "1" ? ".next-local" : ".next");
      config.plugins.push({
        apply(compiler: { outputPath: string; hooks: { emit: { tap: (name: string, callback: (compilation: { getAssets: () => { name: string }[] }) => void) => void } } }) {
          compiler.hooks.emit.tap("SignoSerialDirectories", (compilation) => {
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
