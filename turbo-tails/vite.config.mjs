import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import fs from "node:fs";
const notices = [
  "three",
  "@fontsource/russo-one",
  "@fontsource/barlow-condensed",
]
  .map(
    (pkg) =>
      pkg + "\n" + fs.readFileSync("node_modules/" + pkg + "/LICENSE", "utf8"),
  )
  .join("\n");
const license = fs.readFileSync("LICENSE", "utf8");
export default defineConfig({
  root: "src",
  base: "./",
  build: { outDir: "../dist", emptyOutDir: true },
  plugins: [
    viteSingleFile(),
    {
      name: "third-party-licenses",
      apply: "build",
      transformIndexHtml(html) {
        return html.replace(
          "</body>",
          '<script type="text/plain" id="licenses">' +
            license +
            "\n" +
            notices +
            "</script></body>",
        );
      },
    },
  ],
});
