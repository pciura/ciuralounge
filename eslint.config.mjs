import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

const noGoogle = {
  name: "next/font/google",
  message: "Fonts are self-hosted (@fontsource); nothing is loaded from Google.",
};

const config = [
  ...nextCoreWebVitals,
  ...nextTypescript,
  { rules: { "no-restricted-imports": ["error", { paths: [noGoogle] }] } },
  {
    // Screens never touch the database directly: they call modules in src/server.
    files: ["src/app/**", "src/components/**", "src/lib/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [noGoogle, { name: "better-sqlite3", message: "Use a module in src/server." }],
          patterns: [
            {
              group: ["drizzle-orm", "drizzle-orm/*", "@/server/db/schema"],
              message: "No database queries in screens: call a function in src/server.",
            },
          ],
        },
      ],
    },
  },
  { ignores: [".next/**", "node_modules/**", "next-env.d.ts", "coverage/**", "public/sw.js"] },
];

export default config;
