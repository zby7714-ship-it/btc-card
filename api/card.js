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

    const matches = [...css.matchAll(/font-weight:\s*(\d+);[\s\S]*?src:\s*url\(([^)]+)\)\s*format\(['"](?:opentype\vert{}truetype)['"]\)/g)];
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
  timeStr: "2026/12/05 01:30 (UTC+8 | 每10分钟播报)",
  price: "$50,454",
  futures: { source: "OKX 永续", funding: "+0.0100%", annual: "+11.0%", oiBtc: "37,092 BTC", oiUsd: "$1.87B" },
  liq: {
    mode: "oi",
    title: "三平台聚合 OI",
    source: "Binance · Bybit · OKX",
    mainVal: "$14.82B",
    subText: "约 293,730 BTC",
    leftPct: 50,
    rightPct: 50,
    leftLabel: "",
    rightLabel: "",
  },
  lsCompare: {
    sources: "综合 Binance · Bybit · OKX",
    btc: { longPct: 75.6, shortPct: 24.4, binanceRatio: "3.10", topLongPct: "66.7%", funding: "+0.0045%/8h" },
    eth: { longPct: 73.0, shortPct: 27.0, binanceRatio: "2.70", topLongPct: "64.7%", funding: "+0.0065%/8h" },
  },
  etf: {
    sum5d: "-1,263.3M",
    isPos: false,
    days: [
      { date: "30 Nov", val: -423.5 },
      { date: "01 Dec", val: -314.4 },
      { date: "02 Dec", val: 190.2 },
      { date: "03 Dec", val: -715.6 },
      { date: "04 Dec", val: 0.0 },
    ],
  },
  fng: { score: 6, label: "极度恐慌", diff: "-7" },
  fibs: [
    { tf: "1H", dir: "反弹", range: "$50,019 ~ $60,682", f382: "$54,093", f500: "$55,351", f618: "$56,609", f786: "$58,400", pos: "0 ~ 0.236" },
    { tf: "4H", dir: "回调", range: "$57,757 ~ $61,457", f382: "$60,044", f500: "$59,607", f618: "$59,170", f786: "$58,548", pos: "跌破前低" },
    { tf: "1D", dir: "反弹", range: "$55,100 ~ $84,880", f382: "$66,461", f500: "$69,970", f618: "$73,479", f786: "$78,476", pos: "跌破前低" },
  ],
  fvg: {
    meta: "1H · Kraken",
    bears: [
      { range: "$54,203 ~ $55,773", poc: "$55,198", tag: "+7.43%" },
      { range: "$57,527 ~ $58,600", poc: "$57,563", tag: "+14.02%" },
    ],
    bulls: [],
  },
  signals: [
    { color: "#94A3B8", text: "资金费率健康" },
    { color: "#F43F5E", text: "现货 ETF 近 5 日大额净流出：机构阶段性撤退" },
    { color: "#10B981", text: "市场极度恐慌 (6)：中长线左侧情绪冰点" },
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
    "BTC实时资金与结构看板当前参考价合约结构年化多空持仓对比综合比特币以太坊多头账户空头账户多空比大户多头仓位资金费率爆仓数据多爆空爆三平台聚合约市场情绪较昨日美国现货ETF近5日净流累计活跃FVG缺口与量能POC上方空头压制区下方多头支撑区暂无未回补缺口综合信号区间内自动斐波那契关键位周期波段区间现价位置反弹回调突破跌破共振";
  const fonts = await loadChineseFont(allText);

  const etfDays = d.etf?.days || [];
  const maxAbsEtf = Math.max(1, ...etfDays.map((x) => Math.abs(x.val)));
  const fibs = d.fibs || [];
  const bears = d.fvg?.bears || [];
  const bulls = d.fvg?.bulls || [];
  const signals = d.signals || [];
  const hasLsCompare = Boolean(d.lsCompare?.btc || d.lsCompare?.eth);

  const fvgRows = Math.max(1, bears.length) + Math.max(1, bulls.length);
  const fibHeight = fibs.length > 0 ? 115 + fibs.length * 42 : 0;
  const lsCompareHeight = hasLsCompare ? 235 : 0;
  const height = 780 + lsCompareHeight + fibHeight + fvgRows * 52 + Math.max(1, signals.length) * 38;

  const cardStyle = {
    flexDirection: "column",
    backgroundColor: "#11161F",
    border: "1px solid #1E293B",
    borderRadius: "14px",
    padding: "18px 20px",
  };

  const renderCoinLsCard = (title, item) => {
    const longPct = item?.longPct ?? 50;
    const shortPct = item?.shortPct ?? 50;
    return div(
      {
        flex: 1,
        flexDirection: "column",
        backgroundColor: "#0D121B",
        border: "1px solid #1E293B",
        borderRadius: "12px",
        padding: "14px 16px",
        gap: "8px",
      },
      div({ fontSize: "14px", fontWeight: 700, color: "#E2E8F0" }, title),
      div(
        { justifyContent: "space-between", alignItems: "baseline" },
        div({ fontSize: "24px", fontWeight: 700, color: "#10B981" }, `${longPct.toFixed(1)}%`),
        div({ fontSize: "24px", fontWeight: 700, color: "#F43F5E" }, `${shortPct.toFixed(1)}%`)
      ),
      div(
        { width: "100%", height: "8px", borderRadius: "4px", overflow: "hidden", backgroundColor: "#1E293B" },
        div({ width: `${longPct}%`, height: "100%", backgroundColor: "#10B981" }),
        div({ width: `${shortPct}%`, height: "100%", backgroundColor: "#F43F5E" })
      ),
      div(
        { justifyContent: "space-between", fontSize: "12px", color: "#94A3B8" },
        div({}, "多头账户"),
        div({}, "空头账户")
      ),
      div(
        { flexDirection: "column", gap: "4px", marginTop: "4px", fontSize: "13px", color: "#CBD5E1" },
        div(
          { gap: "6px" },
          div({ color: "#64748B" }, "• Binance 多空比:"),
          div({ fontWeight: 700, color: "#38BDF8" }, item?.binanceRatio || "--")
        ),
        div(
          { gap: "6px" },
          div({ color: "#64748B" }, "• 大户多头仓位:"),
          div({ fontWeight: 700, color: "#E2E8F0" }, item?.topLongPct || "--")
        ),
        div(
          { gap: "6px" },
          div({ color: "#64748B" }, "• 资金费率:"),
          div({ fontWeight: 700, color: "#34D399" }, item?.funding || "--")
        )
      )
    );
  };

  const renderFvgRow = (item, isBear) =>
    div(
      {
        justifyContent: "space-between",
        alignItems: "center",
        padding: "10px 14px",
        marginTop: "8px",
        borderRadius: "8px",
        backgroundColor: isBear ? "rgba(244,63,94,0.08)" : "rgba(16,185,129,0.08)",
        borderLeft: `4px solid ${isBear ? "#F43F5E" : "#10B981"}`,
      },
      div({ fontSize: "17px", fontWeight: 700, color: "#F1F5F9", width: "260px" }, item.range),
      div({ fontSize: "15px", color: "#94A3B8" }, `POC ${item.poc}`),
      div(
        {
          fontSize: "15px",
          fontWeight: 700,
          color: item.tag.includes("区间") ? "#F59E0B" : isBear ? "#FB7185" : "#34D399",
          width: "110px",
          justifyContent: "flex-end",
        },
        item.tag
      )
    );

  const liq = d.liq || {};
  const isLiqMode = liq.mode === "liq";

  const tree = div(
    {
      width: "900px",
      height: `${height}px`,
      flexDirection: "column",
      backgroundColor: "#0B0F17",
      color: "#F8FAFC",
      padding: "32px 36px",
      fontFamily: "NotoSansSC, sans-serif",
      gap: "18px",
    },

    // 顶部标题栏
    div(
      { justifyContent: "space-between", alignItems: "flex-end", borderBottom: "1px solid #1E293B", paddingBottom: "18px" },
      div(
        { flexDirection: "column", gap: "6px" },
        div({ fontSize: "30px", fontWeight: 700, color: "#F8FAFC" }, "BTC 实时资金与结构看板"),
        div({ fontSize: "15px", color: "#64748B" }, d.timeStr || "")
      ),
      div(
        { flexDirection: "column", alignItems: "flex-end", gap: "4px" },
        div({ fontSize: "13px", color: "#64748B" }, "当前参考价"),
        div({ fontSize: "38px", fontWeight: 700, color: "#38BDF8" }, d.price || "--")
      )
    ),

    // 第一行：三列核心指标（合约结构 / 24H爆仓或聚合OI / 市场情绪）
    div(
      { gap: "16px", width: "100%" },
      div(
        { ...cardStyle, flex: 1.15, gap: "10px" },
        div(
          { justifyContent: "space-between", alignItems: "center" },
          div({ fontSize: "14px", color: "#94A3B8" }, "合约结构"),
          div({ fontSize: "12px", color: "#64748B" }, d.futures?.source || "")
        ),
        div(
          { alignItems: "baseline", gap: "8px" },
          div({ fontSize: "26px", fontWeight: 700, color: "#F8FAFC" }, d.futures?.funding || "--"),
          div({ fontSize: "13px", color: "#94A3B8" }, `年化 ${d.futures?.annual || "--"}`)
        ),
        div({ fontSize: "14px", color: "#94A3B8" }, `OI: ${d.futures?.oiBtc || "--"} (${d.futures?.oiUsd || "--"})`)
      ),
      div(
        { ...cardStyle, flex: 1.15, gap: "10px" },
        div(
          { justifyContent: "space-between", alignItems: "center" },
          div({ fontSize: "14px", color: "#94A3B8" }, liq.title || "24H 爆仓数据"),
          div({ fontSize: "12px", color: "#64748B" }, liq.source || "")
        ),
        div(
          { alignItems: "baseline", gap: "10px" },
          div({ fontSize: "26px", fontWeight: 700, color: isLiqMode ? "#F43F5E" : "#38BDF8" }, liq.mainVal || "--"),
          div({ fontSize: "13px", color: "#94A3B8" }, liq.subText || "")
        ),
        isLiqMode
          ? div(
              { flexDirection: "column", gap: "5px" },
              div(
                { width: "100%", height: "8px", borderRadius: "4px", overflow: "hidden", backgroundColor: "#1E293B" },
                div({ width: `${liq.leftPct || 50}%`, height: "100%", backgroundColor: "#F43F5E" }),
                div({ width: `${liq.rightPct || 50}%`, height: "100%", backgroundColor: "#10B981" })
              ),
              div(
                { justifyContent: "space-between", fontSize: "11px", color: "#94A3B8" },
                div({}, liq.leftLabel || ""),
                div({}, liq.rightLabel || "")
              )
            )
          : div({ fontSize: "13px", color: "#64748B" }, liq.leftLabel || "主流永续合约总持仓")
      ),
      div(
        { ...cardStyle, flex: 0.85, gap: "10px" },
        div({ fontSize: "14px", color: "#94A3B8" }, "市场情绪"),
        div(
          { alignItems: "baseline", gap: "6px" },
          div(
            {
              fontSize: "28px",
              fontWeight: 700,
              color: (d.fng?.score ?? 50) <= 25 ? "#10B981" : (d.fng?.score ?? 50) >= 75 ? "#F43F5E" : "#F59E0B",
            },
            String(d.fng?.score ?? "--")
          ),
          div({ fontSize: "14px", color: "#64748B" }, "/ 100")
        ),
        div(
          { fontSize: "14px", color: "#10B981" },
          `${d.fng?.label || "--"} (较昨日 ${d.fng?.diff || "0"})`
        )
      )
    ),

    // 新增第二行：BTC / ETH 三平台综合多空持仓对比
    hasLsCompare &&
      div(
        { ...cardStyle, gap: "12px" },
        div(
          { justifyContent: "space-between", alignItems: "center" },
          div({ fontSize: "16px", fontWeight: 700, color: "#E2E8F0" }, "多空持仓对比 (BTC / ETH)"),
          div({ fontSize: "13px", color: "#64748B" }, d.lsCompare?.sources || "综合 Binance · Bybit · OKX")
        ),
        div(
          { gap: "16px", width: "100%" },
          renderCoinLsCard("BTC 比特币", d.lsCompare?.btc),
          renderCoinLsCard("ETH 以太坊", d.lsCompare?.eth)
        )
      ),

    // 第三行：美国现货 ETF 柱状图
    div(
      { ...cardStyle, gap: "14px" },
      div(
        { justifyContent: "space-between", alignItems: "center" },
        div({ fontSize: "15px", fontWeight: 700, color: "#E2E8F0" }, "美国现货 ETF 近 5 日净流 (USD)"),
        div(
          { fontSize: "18px", fontWeight: 700, color: d.etf?.isPos ? "#10B981" : "#F43F5E" },
          `5 日累计: ${d.etf?.sum5d || "--"}`
        )
      ),
      div(
        { justifyContent: "space-around", alignItems: "flex-end", height: "110px", paddingTop: "10px" },
        ...etfDays.map((item) => {
          const barH = Math.max(8, Math.round((Math.abs(item.val) / maxAbsEtf) * 58));
          const isPos = item.val >= 0;
          return div(
            { flexDirection: "column", alignItems: "center", gap: "6px", width: "120px" },
            div(
              { fontSize: "13px", fontWeight: 700, color: item.val === 0 ? "#64748B" : isPos ? "#34D399" : "#FB7185" },
              `${item.val > 0 ? "+" : ""}${item.val.toFixed(1)}M`
            ),
            div({
              width: "52px",
              height: `${barH}px`,
              borderRadius: "6px",
              backgroundColor: item.val === 0 ? "#334155" : isPos ? "#10B981" : "#F43F5E",
            }),
            div({ fontSize: "12px", color: "#64748B" }, item.date)
          );
        })
      )
    ),

    // 第四行：多周期自动斐波那契
    fibs.length > 0 &&
      div(
        { ...cardStyle, gap: "10px" },
        div(
          { justifyContent: "space-between", alignItems: "center" },
          div({ fontSize: "16px", fontWeight: 700, color: "#E2E8F0" }, "自动斐波那契关键位 (ZigZag)"),
          div({ fontSize: "13px", color: "#64748B" }, "1H · 4H · 1D")
        ),
        div(
          { fontSize: "12px", color: "#64748B", padding: "4px 10px", borderBottom: "1px solid #1E293B" },
          div({ width: "86px" }, "周期"),
          div({ width: "178px" }, "波段区间 (低 ~ 高)"),
          div({ width: "95px" }, "0.382"),
          div({ width: "95px" }, "0.500"),
          div({ width: "95px" }, "0.618"),
          div({ width: "95px" }, "0.786"),
          div({ flex: 1, justifyContent: "flex-end" }, "现价位置")
        ),
        ...fibs.map((f) => {
          const isRebound = f.dir === "反弹";
          return div(
            {
              alignItems: "center",
              padding: "8px 10px",
              borderRadius: "8px",
              backgroundColor: "rgba(30,41,59,0.45)",
              fontSize: "13px",
            },
            div(
              { width: "86px", alignItems: "center", gap: "6px" },
              div({ fontSize: "14px", fontWeight: 700, color: "#F8FAFC" }, f.tf),
              div(
                {
                  fontSize: "11px",
                  padding: "2px 5px",
                  borderRadius: "4px",
                  backgroundColor: isRebound ? "rgba(16,185,129,0.16)" : "rgba(244,63,94,0.16)",
                  color: isRebound ? "#34D399" : "#FB7185",
                },
                f.dir
              )
            ),
            div({ width: "178px", color: "#94A3B8" }, f.range),
            div({ width: "95px", color: "#CBD5E1" }, f.f382),
            div({ width: "95px", fontWeight: 700, color: "#38BDF8" }, f.f500),
            div({ width: "95px", fontWeight: 700, color: "#F59E0B" }, f.f618),
            div({ width: "95px", fontWeight: 700, color: "#C084FC" }, f.f786 || "--"),
            div({ flex: 1, justifyContent: "flex-end", fontWeight: 700, color: "#E2E8F0" }, f.pos)
          );
        })
      ),

    // 第五行：活跃 FVG 与 POC
    div(
      { ...cardStyle, gap: "12px" },
      div(
        { justifyContent: "space-between", alignItems: "center" },
        div({ fontSize: "16px", fontWeight: 700, color: "#E2E8F0" }, "活跃 FVG 缺口与量能 POC"),
        div({ fontSize: "13px", color: "#64748B" }, d.fvg?.meta || "")
      ),
      div(
        { flexDirection: "column" },
        div({ fontSize: "13px", color: "#FB7185", fontWeight: 700 }, "上方空头 FVG (压制区)"),
        ...(bears.length ? bears.map((b) => renderFvgRow(b, true)) : [div({ fontSize: "14px", color: "#64748B", marginTop: "6px" }, "暂无未回补空头缺口")])
      ),
      div(
        { flexDirection: "column", marginTop: "4px" },
        div({ fontSize: "13px", color: "#34D399", fontWeight: 700 }, "下方多头 FVG (支撑区)"),
        ...(bulls.length ? bulls.map((b) => renderFvgRow(b, false)) : [div({ fontSize: "14px", color: "#64748B", marginTop: "6px" }, "暂无未回补多头缺口")])
      )
    ),

    // 第六行：综合信号
    div(
      { ...cardStyle, gap: "10px" },
      div({ fontSize: "15px", fontWeight: 700, color: "#94A3B8" }, "综合信号"),
      ...signals.map((s) =>
        div(
          { alignItems: "center", gap: "10px" },
          div({ width: "8px", height: "8px", borderRadius: "4px", backgroundColor: s.color || "#94A3B8" }),
          div({ fontSize: "15px", color: "#E2E8F0" }, s.text)
        )
      )
    )
  );

  return new ImageResponse(tree, {
    width: 900,
    height,
    fonts: fonts.length ? fonts : undefined,
  });
}
