// Run after npm run build. The standalone review copy omits analytics and external fonts.
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const directory = "dist";
const html = await readFile(join(directory, "index.html"), "utf8");
async function bundleFile(pattern) {
  const name = html.match(pattern)?.[1];
  if (!name) throw new Error("빌드 파일을 찾지 못했습니다. 먼저 npm run build를 실행해 주세요.");
  return readFile(join(directory, "assets", name), "utf8");
}

const script = await bundleFile(/src="\.\/assets\/([\w-]+\.js)"/);
const css = await bundleFile(/href="\.\/assets\/([\w-]+\.css)"/);
const standalone = html
  .replace(/<link [^>]+>/g, "")
  .replace(/<script [^>]*><\/script>/g, "")
  .replace("</head>", () => "<style>" + css + "</style></head>")
  .replace("</body>", () => '<script type="module">' + script.replace(/<\/script/gi, "<\\/script") + "\n</script></body>");

await writeFile("honmaek-preview.html", standalone);
