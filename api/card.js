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

    const matches = [...css.matchAll(/font-weight:\s*(\d+);[\s\S]*?src:\s*url\(([^)]+)\)\s*format\('(opentype|truetype)'\)/g)];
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

const DEMO_DATA = {
  timeStr: "2026/12/03 03:00 (UTC+8)",
  price: "$59,447",
  futures: { source: "OKX 永续", funding: "+0.0077%", annual: "+8.4%", oiBtc: "34,049 BTC", oiUsd: "$2.02B" },
  etf: {
    sum5d: "-1,579.9M",
    isPos: false,
    days: [
      { date: "11/25", val: -453.0 },
      { date: "11/27", val: -389.0 },
      { date: "11/30", val: -423.5 },
      { date: "12/01", val: -314.4 },
      { date: "12/02", val: 0.0 },
    ],
  },
  fng: { score: 12, label: "极度恐慌", diff: "+0" },
  ls: { source: "OKX 多空人数", ratio: "2.96", longPct: 74.7, shortPct: 25.3 },
  fvg: {
    meta: "1H · Bybit 永续",
    bears: [
      { range: "$62,221 ~ $62,582", poc: "$62,498", tag: "+4.70%" },
      { range: "$66,034 ~ $66,516", poc: "$66,500", tag: "+11.12%" },
    ],
    bulls: [
      { range: "$58,367 ~ $58,751", poc: "$58,534", tag: "-1.14%" },
      { range: "$56,477 ~ $57,700", poc: "$57,578", tag: "-2.91%" },
    ],
  },
  signals: [
    { color: "#94A3B8", text: "资金费率健康" },
    { color: "#F43F5E", text: "现货 ETF 近 5 日大额净流出：机构阶段性撤退" },
    { color: "#10B981", text: "市场极度恐慌 (12)：中长线左侧情绪冰点" },
    { color: "#F43F5E", text: "多空比偏高 (2.96)：多头过于拥挤" },
  ],
};

export default async function handler(req) {
  let d = DEMO_DATA;
  if (req.method === "POST") {
    try {
      d = await req.json();
    } catch {
      return new Response("Invalid JSON", { status: 400 });
    }
  }

  const allText =
    JSON.stringify(d) +
    "BTC 实时资金与结构看板合约结构资金费率年化持仓量多空倾向多空恐慌贪婪指数较昨日现货ETF近5日净流累计活跃FVG缺口与量能POC上方空头压制区下方多头支撑区暂无未回补缺口综合信号区间内";
  const fonts = await loadChineseFont(allText);

  const etfDays = d.etf?.days || [];
  const maxAbsEtf = Math.max(1, ...etfDays.map((x) => Math.abs(x.val)));
  const bears = d.fvg?.bears || [];
  const bulls = d.fvg?.bulls || [];
  const signals = d.signals || [];

  const fvgRows = Math.max(1, bears.length) + Math.max(1, bulls.length);
  const height = 740 + fvgRows * 38 + Math.max(1, signals.length) * 34;

  const fngScore = Number(d.fng?.score ?? 50);
  const fngColor = fngScore <= 25 ? "#10B981" : fngScore >= 75 ? "#F43F5E" : "#E2E8F0";

  const card = div(
    {
      width: "900px",
      height: `${height}px`,
      backgroundColor: "#0B0E14",
      color: "#F1F5F9",
      fontFamily: "NotoSansSC, sans-serif",
      flexDirection: "column",
      padding: "36px 40px",
      gap: "20px",
    },
    div(
      {
        justifyContent: "space-between",
        alignItems: "flex-end",
        borderBottom: "1px solid #1E293B",
        paddingBottom: "18px",
      },
      div(
        { flexDirection: "column", gap: "6px" },
        div({ fontSize: "30px", fontWeight: 700, color: "#FFFFFF", letterSpacing: "0.5px" }, "BTC 实时资金与结构看板"),
        div({ fontSize: "15px", color: "#64748B" }, d.timeStr || "")
      ),
      div(
        { flexDirection: "column", alignItems: "flex-end", gap: "4px" },
        div({ fontSize: "13px", color: "#64748B" }, "当前参考价"),
        div({ fontSize: "34px", fontWeight: 700, color: "#38BDF8" }, d.price || "--")
      )
    ),
    div(
      { gap: "16px", width: "100%" },
      div(
        {
          flex: 1.2,
          backgroundColor: "#131823",
          border: "1px solid #1E293B",
          borderRadius: "14px",
          padding: "18px 20px",
          flexDirection: "column",
          gap: "10px",
        },
        div(
          { justifyContent: "space-between", alignItems: "center" },
          div({ fontSize: "15px", color: "#94A3B8", fontWeight: 700 }, "合约结构"),
          div({ fontSize: "12px", color: "#64748B" }, d.futures?.source || "")
        ),
        div(
          { alignItems: "baseline", gap: "8px" },
          div({ fontSize: "24px", fontWeight: 700, color: "#F8FAFC" }, d.futures?.funding || "--"),
          div({ fontSize: "13px", color: "#64748B" }, `年化 ${d.futures?.annual || "--"}`)
        ),
        div({ fontSize: "14px", color: "#94A3B8" }, `OI: ${d.futures?.oiBtc || "--"} (${d.futures?.oiUsd || "--"})`)
      ),
      div(
        {
          flex: 1.15,
          backgroundColor: "#131823",
          border: "1px solid #1E293B",
          borderRadius: "14px",
          padding: "18px 20px",
          flexDirection: "column",
          gap: "10px",
        },
        div(
          { justifyContent: "space-between", alignItems: "center" },
          div({ fontSize: "15px", color: "#94A3B8", fontWeight: 700 }, "多空倾向"),
          div({ fontSize: "12px", color: "#64748B" }, d.ls?.source || "")
        ),
        div(
          { alignItems: "baseline", gap: "10px" },
          div(
            {
              fontSize: "26px",
              fontWeight: 700,
              color: Number(d.ls?.ratio) >= 2 ? "#F43F5E" : Number(d.ls?.ratio) <= 0.7 ? "#10B981" : "#F8FAFC",
            },
            d.ls?.ratio || "--"
          ),
          div({ fontSize: "13px", color: "#94A3B8" }, `多 ${d.ls?.longPct ?? 50}% / 空 ${d.ls?.shortPct ?? 50}%`)
        ),
        div(
          { width: "100%", height: "8px", backgroundColor: "#F43F5E", borderRadius: "4px", overflow: "hidden" },
          div({ width: `${Math.min(100, Math.max(0, d.ls?.longPct ?? 50))}%`, height: "8px", backgroundColor: "#10B981" })
        )
      ),
      div(
        {
          flex: 0.85,
          backgroundColor: "#131823",
          border: "1px solid #1E293B",
          borderRadius: "14px",
          padding: "18px 20px",
          flexDirection: "column",
          gap: "10px",
        },
        div({ fontSize: "15px", color: "#94A3B8", fontWeight: 700 }, "市场情绪"),
        div(
          { alignItems: "baseline", gap: "6px" },
          div({ fontSize: "28px", fontWeight: 700, color: fngColor }, `${d.fng?.score ?? "--"}`),
          div({ fontSize: "14px", color: "#64748B" }, "/ 100")
        ),
        div({ fontSize: "14px", color: fngColor }, `${d.fng?.label || "--"}  (较昨日 ${d.fng?.diff || "0"})`)
      )
    ),
    div(
      {
        backgroundColor: "#131823",
        border: "1px solid #1E293B",
        borderRadius: "14px",
        padding: "18px 22px",
        flexDirection: "column",
        gap: "14px",
      },
      div(
        { justifyContent: "space-between", alignItems: "center" },
        div({ fontSize: "16px", color: "#E2E8F0", fontWeight: 700 }, "美国现货 ETF 近 5 日净流 (USD)"),
        div(
          {
            fontSize: "18px",
            fontWeight: 700,
            color: d.etf?.isPos ? "#10B981" : "#F43F5E",
          },
          `5 日累计: ${d.etf?.sum5d || "--"}`
        )
      ),
      div(
        { justifyContent: "space-between", alignItems: "flex-end", gap: "14px", height: "110px", paddingTop: "8px" },
        ...etfDays.map((item) => {
          const h = Math.max(8, Math.round((Math.abs(item.val) / maxAbsEtf) * 58));
          const isPos = item.val >= 0;
          const barColor = item.val === 0 ? "#475569" : isPos ? "#10B981" : "#F43F5E";
          return div(
            { flex: 1, flexDirection: "column", alignItems: "center", justifyContent: "flex-end", gap: "6px" },
            div(
              { fontSize: "13px", fontWeight: 700, color: barColor },
              `${item.val > 0 ? "+" : ""}${item.val.toFixed(1)}M`
            ),
            div({ width: "54px", height: `${h}px`, backgroundColor: barColor, borderRadius: "6px" }),
            div({ fontSize: "12px", color: "#64748B" }, item.date)
          );
        })
      )
    ),
    div(
      {
        backgroundColor: "#131823",
        border: "1px solid #1E293B",
        borderRadius: "14px",
        padding: "18px 22px",
        flexDirection: "column",
        gap: "12px",
      },
      div(
        { justifyContent: "space-between", alignItems: "center" },
        div({ fontSize: "16px", color: "#E2E8F0", fontWeight: 700 }, "活跃 FVG 缺口与量能 POC"),
        div({ fontSize: "13px", color: "#64748B" }, d.fvg?.meta || "")
      ),
      div({ fontSize: "13px", color: "#F43F5E", fontWeight: 700, marginTop: "2px" }, "上方空头 FVG (压制区)"),
      ...(bears.length
        ? bears.map((b) =>
            div(
              {
                justifyContent: "space-between",
                alignItems: "center",
                backgroundColor: "#1A1320",
                borderLeft: "4px solid #F43F5E",
                borderRadius: "6px",
                padding: "8px 14px",
              },
              div({ fontSize: "15px", fontWeight: 700, color: "#F8FAFC" }, b.range),
              div({ fontSize: "14px", color: "#CBD5E1" }, `POC  ${b.poc}`),
              div({ fontSize: "14px", fontWeight: 700, color: "#F43F5E" }, b.tag)
            )
          )
        : [div({ fontSize: "14px", color: "#64748B", paddingLeft: "6px" }, "暂无未回补缺口")]),
      div({ fontSize: "13px", color: "#10B981", fontWeight: 700, marginTop: "6px" }, "下方多头 FVG (支撑区)"),
      ...(bulls.length
        ? bulls.map((b) =>
            div(
              {
                justifyContent: "space-between",
                alignItems: "center",
                backgroundColor: "#0F1E1C",
                borderLeft: "4px solid #10B981",
                borderRadius: "6px",
                padding: "8px 14px",
              },
              div({ fontSize: "15px", fontWeight: 700, color: "#F8FAFC" }, b.range),
              div({ fontSize: "14px", color: "#CBD5E1" }, `POC  ${b.poc}`),
              div({ fontSize: "14px", fontWeight: 700, color: "#10B981" }, b.tag)
            )
          )
        : [div({ fontSize: "14px", color: "#64748B", paddingLeft: "6px" }, "暂无未回补缺口")])
    ),
    div(
      {
        backgroundColor: "#131823",
        border: "1px solid #1E293B",
        borderRadius: "14px",
        padding: "16px 22px",
        flexDirection: "column",
        gap: "8px",
      },
      div({ fontSize: "15px", color: "#94A3B8", fontWeight: 700, marginBottom: "2px" }, "综合信号"),
      ...signals.map((s) =>
        div(
          { alignItems: "center", gap: "10px" },
          div({ width: "9px", height: "9px", borderRadius: "5px", backgroundColor: s.color }),
          div({ fontSize: "15px", color: "#E2E8F0" }, s.text)
        )
      )
    )
  );

  return new ImageResponse(card, {
    width: 900,
    height,
    fonts: fonts.length ? fonts : undefined,
  });
}
