import akshare as ak
import pandas as pd
import asyncio
import time
from datetime import datetime, timedelta
from typing import Optional, List, Callable, Any


def _safe_float(v) -> float:
    """将 akhsare 可能返回的 NaN/inf 洗成 0.0，避免 JSON 无法序列化导致响应体为空"""
    try:
        f = float(v)
        if pd.isna(f) or f != f or f in (float("inf"), float("-inf")):
            return 0.0
        return f
    except Exception:
        return 0.0


class MarketService:
    """行情数据服务（内存缓存 + 线程池 + 重试 + 串行锁，避免阻塞事件循环与东方财富间歇性断连）"""

    # 现货全市场行情缓存（搜索/实时共用），5min TTL 减少 akshare 调用频次
    _spot_cache: dict = {"data": None, "ts": 0.0, "ttl": 300}
    # K线缓存：key=(code, period) -> {"data":..., "ts":..., "ttl":300}
    _kline_cache: dict = {}
    # 串行化现货拉取，避免并发调用 akshare 导致东方财富返回残缺数据
    _spot_lock: "asyncio.Lock" = None

    @classmethod
    def _get_lock(cls):
        if cls._spot_lock is None:
            cls._spot_lock = asyncio.Lock()
        return cls._spot_lock

    @staticmethod
    async def _call_akshare(func: Callable[..., Any], *args, retries: int = 8, **kwargs) -> Any:
        """在线程池执行 akshare 调用，遇网络异常自动重试（东方财富接口偶发断连）"""
        import random
        last_err = None
        for attempt in range(retries):
            try:
                return await asyncio.to_thread(func, *args, **kwargs)
            except Exception as e:
                last_err = e
                if attempt < retries - 1:
                    wait = 3 + attempt * 3 + random.uniform(0, 2)
                    print(f"akshare 调用失败(第{attempt+1}/{retries}次, {wait:.1f}s后重试): {e}")
                    await asyncio.sleep(wait)
        raise last_err

    @classmethod
    async def warmup_kline_cache(cls):
        """预热主流ETF的K线缓存（best-effort，不阻塞启动；失败不影响服务）"""
        for code in cls._SPOT_ANCHORS:
            try:
                await cls.get_kline_data(code, "daily", 250)
                print(f"K线预热完成: {code}")
            except Exception as e:
                print(f"K线预热失败 {code}: {e}")

    @staticmethod
    def _spot_expired() -> bool:
        c = MarketService._spot_cache
        return c["data"] is None or (time.time() - c["ts"]) > c["ttl"]

    # 必有的主流ETF锚定代码，用于校验快照完整性（避免akshare偶发返回残缺数据）
    _SPOT_ANCHORS = {"510300", "510050", "159915", "518880", "512660"}

    @staticmethod
    async def _fetch_spot_df() -> pd.DataFrame:
        """拉取全市场ETF现货行情，带完整性校验与重试（避免东方财富返回残缺快照）"""
        last_err = None
        for attempt in range(5):
            try:
                df = await asyncio.to_thread(ak.fund_etf_spot_em)
                # 完整性校验：行数足够 + 主流锚定代码齐全，否则视为残缺快照重试
                if df is None or len(df) < 1000:
                    print(f"现货行情数据残缺(len={len(df) if df is not None else None})，重试")
                    await asyncio.sleep(1 + attempt)
                    last_err = ValueError(f"incomplete spot df len={len(df) if df is not None else None}")
                    continue
                codes = set(df["代码"].astype(str).tolist())
                missing = MarketService._SPOT_ANCHORS - codes
                if missing:
                    print(f"现货快照缺失锚定代码{missing}，重试")
                    await asyncio.sleep(1 + attempt)
                    last_err = ValueError(f"spot df missing anchors {missing}")
                    continue
                return df
            except Exception as e:
                last_err = e
                print(f"现货行情拉取失败(第{attempt+1}次): {e}")
                await asyncio.sleep(1 + attempt)
        raise last_err or ValueError("现货行情拉取失败")

    @staticmethod
    async def _get_spot_df(force: bool = False) -> pd.DataFrame:
        """获取全市场ETF现货行情（带缓存，akshare在线程池+重试执行不阻塞主循环）"""
        if force or MarketService._spot_expired():
            async with MarketService._get_lock():
                # 双重检查：拿到锁后再判断一次，避免并发重复拉取
                if force or MarketService._spot_expired():
                    df = await MarketService._fetch_spot_df()
                    MarketService._spot_cache["data"] = df
                    MarketService._spot_cache["ts"] = time.time()
        return MarketService._spot_cache["data"]

    @staticmethod
    async def search_etf(keyword: str) -> List[dict]:
        """搜索ETF"""
        try:
            df = await MarketService._get_spot_df()
            if keyword:
                df = df[df["名称"].str.contains(keyword) | df["代码"].astype(str).str.contains(keyword)]
            results = []
            for _, row in df.head(20).iterrows():
                results.append({
                    "code": row["代码"],
                    "name": row["名称"],
                    "current_price": _safe_float(row["最新价"]),
                    "change_percent": _safe_float(row["涨跌幅"]),
                })
            return results
        except Exception as e:
            print(f"搜索ETF失败: {e}")
            return []

    @staticmethod
    async def get_realtime_data(etf_code: str) -> Optional[dict]:
        """获取实时行情数据"""
        try:
            df = await MarketService._get_spot_df()
            code_str = str(etf_code)
            row = df[df["代码"].astype(str) == code_str]
            # 缓存快照可能残缺，未命中则强制刷新一次再试
            if row.empty:
                df = await MarketService._get_spot_df(force=True)
                row = df[df["代码"].astype(str) == code_str]
            if row.empty:
                return None
            row = row.iloc[0]
            return {
                "code": etf_code,
                "name": row["名称"],
                "current_price": _safe_float(row["最新价"]),
                "change": _safe_float(row["涨跌额"]),
                "change_percent": _safe_float(row["涨跌幅"]),
                "open": _safe_float(row["开盘价"]),
                "high": _safe_float(row["最高价"]),
                "low": _safe_float(row["最低价"]),
                "volume": int(_safe_float(row["成交量"])),
                "amount": _safe_float(row["成交额"]),
                "update_time": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            }
        except Exception as e:
            print(f"获取实时行情失败: {e}")
            return None

    @staticmethod
    def _fetch_kline_tencent(etf_code: str, period: str, count: int) -> List[dict]:
        """腾讯财经K线（东方财富历史接口偶发限流时的可靠主源/兜底源）

        返回字段: date, open, close, high, low, volume, amount
        """
        import requests
        # ETF代码加市场前缀：沪市5/6开头用sh，深市0/1/3开头用sz
        market = "sh" if etf_code[0] in ("5", "6") else "sz"
        symbol = f"{market}{etf_code}"
        tq = {"daily": "day", "weekly": "week", "monthly": "month"}.get(period, "day")
        url = f"https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param={symbol},{tq},,,{count + 20},qfq"
        resp = requests.get(url, timeout=12, headers={"User-Agent": "Mozilla/5.0"})
        data = resp.json()
        node = (data.get("data") or {}).get(symbol) or {}
        rows = node.get(f"qfq{tq}") or node.get(tq) or []
        out = []
        for r in rows[-count:]:
            # 腾讯格式: [日期, 开盘, 收盘, 最高, 最低, 成交量(手)]
            out.append({
                "date": str(r[0]),
                "open": _safe_float(r[1]),
                "close": _safe_float(r[2]),
                "high": _safe_float(r[3]),
                "low": _safe_float(r[4]),
                "volume": int(_safe_float(r[5])),
                "amount": _safe_float(r[6]) if len(r) > 6 else 0.0,
            })
        return out

    @staticmethod
    def _attach_ma(rows: List[dict]) -> None:
        """根据收盘价序列计算并附加均线 MA5/10/20/60/120/250（原地修改）"""
        closes = [r["close"] for r in rows]
        n = len(closes)

        def ma_arr(window: int):
            arr = [None] * n
            for i in range(n):
                if i + 1 >= window:
                    arr[i] = round(sum(closes[i + 1 - window:i + 1]) / window, 4)
            return arr

        for w, key in [(5, "ma5"), (10, "ma10"), (20, "ma20"), (60, "ma60"), (120, "ma120"), (250, "ma250")]:
            arr = ma_arr(w)
            for i in range(n):
                rows[i][key] = arr[i]

    @staticmethod
    async def get_kline_data(etf_code: str, period: str = "daily", count: int = 250) -> List[dict]:
        """获取K线数据（腾讯为主源，东方财富akshare兜底；空结果不缓存，避免污染）"""
        cache_key = (etf_code, period)
        cached = MarketService._kline_cache.get(cache_key)
        if cached and (time.time() - cached["ts"]) <= cached["ttl"]:
            return cached["data"]

        rows: List[dict] = []
        # 1) 主源：腾讯财经（稳定可达，响应快）
        try:
            rows = await asyncio.to_thread(MarketService._fetch_kline_tencent, etf_code, period, count)
        except Exception as e:
            print(f"腾讯K线失败: {e}")
        # 2) 兜底：东方财富 akshare（含真实成交额，主源不可用时的补充）
        if not rows:
            try:
                df = await MarketService._call_akshare(
                    ak.fund_etf_hist_em,
                    symbol=etf_code,
                    period=period,
                    start_date=(datetime.now() - timedelta(days=count * 2)).strftime("%Y%m%d"),
                    end_date=datetime.now().strftime("%Y%m%d"),
                    adjust="qfq",
                )
                if df is not None and len(df) > 0:
                    for _, row in df.tail(count).iterrows():
                        rows.append({
                            "date": row["日期"].strftime("%Y-%m-%d"),
                            "open": _safe_float(row["开盘"]),
                            "close": _safe_float(row["收盘"]),
                            "high": _safe_float(row["最高"]),
                            "low": _safe_float(row["最低"]),
                            "volume": int(_safe_float(row["成交量"])),
                            "amount": _safe_float(row["成交额"]),
                        })
            except Exception as e:
                print(f"akshare K线兜底失败: {e}")

        if not rows:
            return []

        MarketService._attach_ma(rows)
        results = [
            {
                "date": r["date"],
                "open": r["open"],
                "close": r["close"],
                "high": r["high"],
                "low": r["low"],
                "volume": r["volume"],
                "amount": r["amount"],
                "ma5": r.get("ma5"),
                "ma10": r.get("ma10"),
                "ma20": r.get("ma20"),
                "ma60": r.get("ma60"),
                "ma120": r.get("ma120"),
                "ma250": r.get("ma250"),
            }
            for r in rows
        ]

        # 仅缓存非空结果，避免限流时空 [] 污染缓存（否则 5 分钟内持续返回空）
        MarketService._kline_cache[cache_key] = {
            "data": results,
            "ts": time.time(),
            "ttl": 300,
        }
        return results
