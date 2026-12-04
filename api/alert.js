import { ImageResponse } from "@vercel/og";

export const config = { runtime: "edge" };

const div = (style, ...children) => {
  const flat = children.flat().filter((c) => c !== null && c !== undefined && c !== false);
  return {
    type: "div",
    props: {
      style: { display: "flex", ...style },
      children: flat.length === 1 ? flat[0] : flat,
    },
  };
};

async function loadChineseFont(text) {
  try {
    const unique = Array.from(new Set(text)).join("");
    const url = `https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@500;700&text=${encodeURIComponent(unique)}`;
    const css = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; U; Intel Mac OS X 10_6_8; de-at) AppleWebKit/533.21.1 (KHTML, like Gecko) Version/5.0.5 Safari/533.21.1",
      },
    }).then((r) => r.text());

    const matches = [...css.matchAll(/font-weight:\s*(\d+);[\s\S]*?src:\s*url\(([^)]+)\)\s*format\(['"](?:opentype|truetype)['"]\)/g)];
    const fonts = [];
    for (const m of matches) {
      const weight = Number(m[1]);
      const fontRes = await fetch(m[2]);
      if (fontRes.ok) {
        fonts.push({
          name: "NotoSansSC",
          data: await fontRes.arrayBuffer(),
          weight,
          style: "normal",
        });
      }
    }
    return fonts;
  } catch {
    return [];
  }
}

const DEMO = {
  symbol: "BTC",
  badge: "底背离",
  side: "bull", // bull | bear
  priceLine: "55,117.9 (+0.12%)",
  levelLine: "前低支撑 55,040.6，距现价 0.14%（高 77.3 点）",
  triggerLine: "1D底背离 + 前低支撑区",
  rsiLine: "15m: 24.5 | 1H: 23.8 | 4H: 28.4 | 1D: 24.1",
  buffLine: "4（1D超卖 + 1H超卖 + 15m超卖 + 前低支撑区）",
};

export default async function handler(req) {
  let d = DEMO;
  if (req.method === "POST") {
    try {
      d = await req.json();
    } catch {
      return new Response("Invalid JSON", { status: 400 });
    }
  }

  const allText =
    JSON.stringify(d) +
    "价格位置新触发超买超卖顶背离底背离前高前低距现价点高低阻力支撑区共振信号测试预览日线";
  const fonts = await loadChineseFont(allText);

  const isBear = d.side === "bear";
  const badgeBg = isBear ? "rgba(244, 63, 94, 0.22)" : "rgba(59, 130, 246, 0.25)";
  const badgeBorder = isBear ? "rgba(244, 63, 94, 0.55)" : "rgba(59, 130, 246, 0.55)";
  const badgeColor = isBear ? "#FB7185" : "#60A5FA";

  const row = (label, value, valueColor = "#F1F5F9", fontSize = "25px") =>
    div(
      { alignItems: "flex-start", gap: "14px", fontSize, lineHeight: "1.45" },
      div({ color: "#CBD5E1", fontWeight: 700, flexShrink: 0 }, `${label}：`),
      div({ color: valueColor, fontWeight: 700, flexWrap: "wrap", flex: 1 }, value)
    );

  const tree = div(
    {
      width: "860px",
      height: "490px",
      flexDirection: "column",
      backgroundColor: "#141D30",
      color: "#F8FAFC",
      padding: "34px 40px",
      fontFamily: "NotoSansSC, sans-serif",
      justifyContent: "space-between",
    },
    // 顶部标题 + 标签
    div(
      { alignItems: "center", gap: "18px", paddingBottom: "20px", borderBottom: "1px solid #26334D" },
      div({ fontSize: "42px", fontWeight: 700, color: "#FFFFFF" }, d.symbol || "BTC"),
      div(
        {
          fontSize: "26px",
          fontWeight: 700,
          color: badgeColor,
          backgroundColor: badgeBg,
          border: `1.5px solid ${badgeBorder}`,
          borderRadius: "12px",
          padding: "6px 18px",
        },
        d.badge || "共振信号"
      )
    ),
    // 5 行核心信息
    div(
      { flexDirection: "column", gap: "16px", marginTop: "18px", flex: 1, justifyContent: "center" },
      row("价格", d.priceLine || "--"),
      row("位置", d.levelLine || "--"),
      row("新触发", d.triggerLine || "--", badgeColor),
      row("RSI", d.rsiLine || "--", "#94A3B8", "23px"),
      row("BUFF", d.buffLine || "--", "#F1F5F9", "24px")
    )
  );

  return new ImageResponse(tree, {
    width: 860,
    height: 490,
    fonts: fonts.length ? fonts : undefined,
  });
}
