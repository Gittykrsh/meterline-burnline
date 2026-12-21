"""
Reproducible downloader, data cleaner, and exact streaming analyzer for
allenai/WildChat-1M (3.13 GB, 14 Parquet shards).

Raw Parquet files live in gitignored `data/raw/wildchat-1m/`.
Only the compact cleaned summary JSON (`src/data/wildchat-benchmark.json`) is committed.

Cleaning rules applied (every dropped row/turn is counted and reported):
  1. Drop rows with null/empty `conversation`
  2. Drop rows flagged `toxic == True`
  3. Drop rows flagged `redacted == True`
  4. Deduplicate globally on `conversation_hash`
  5. Strip blank/whitespace-only messages and non-standard roles (only system/user/assistant)
  6. Drop extreme corrupted turns exceeding 128,000 estimated input or output tokens
  7. Drop conversations left with 0 valid assistant turns

Usage:
    python scripts/download_and_analyze_wildchat.py
"""

from __future__ import annotations

import concurrent.futures
import json
import math
import os
import sys
import time
from collections import Counter
from pathlib import Path
from typing import Any

import numpy as np
import pyarrow.parquet as pq
import requests

REPO_ROOT = Path(__file__).resolve().parent.parent
RAW_DIR = REPO_ROOT / "data" / "raw" / "wildchat-1m"
OUT_JSON = REPO_ROOT / "src" / "data" / "wildchat-benchmark.json"

HF_API_TREE = "https://huggingface.co/api/datasets/allenai/WildChat-1M/tree/main/data"
HF_RESOLVE_BASE = "https://huggingface.co/datasets/allenai/WildChat-1M/resolve/main"
CHUNK_SIZE = 8 * 1024 * 1024
ALLOWED_ROLES = {"system", "user", "assistant"}
MAX_TOKENS_PER_TURN = 128_000


def fetch_manifest() -> list[dict[str, Any]]:
    resp = requests.get(HF_API_TREE, timeout=30)
    resp.raise_for_status()
    items = [f for f in resp.json() if f.get("path", "").endswith(".parquet")]
    items.sort(key=lambda f: f["path"])
    return items


def download_shard(item: dict[str, Any]) -> Path:
    rel_path = item["path"]
    expected_size = int(item["size"])
    filename = Path(rel_path).name
    dest = RAW_DIR / filename
    part = RAW_DIR / f"{filename}.part"

    if dest.exists() and dest.stat().st_size == expected_size:
        print(f"[skip] {filename} already complete ({expected_size / 1e6:.1f} MB)", flush=True)
        return dest

    url = f"{HF_RESOLVE_BASE}/{rel_path}"
    for attempt in range(1, 4):
        try:
            start = time.time()
            with requests.get(url, stream=True, timeout=(30, 120)) as r:
                r.raise_for_status()
                written = 0
                with open(part, "wb") as f:
                    for chunk in r.iter_content(chunk_size=CHUNK_SIZE):
                        if chunk:
                            f.write(chunk)
                            written += len(chunk)
            if written != expected_size:
                raise RuntimeError(f"Size mismatch for {filename}: got {written}, expected {expected_size}")
            os.replace(part, dest)
            elapsed = time.time() - start
            rate = (written / (1024 * 1024)) / max(elapsed, 0.01)
            print(f"[done] {filename} ({written / (1024 * 1024):.1f} MB in {elapsed:.1f}s, {rate:.1f} MB/s)", flush=True)
            return dest
        except Exception as exc:
            print(f"[warn] {filename} attempt {attempt} failed: {exc}", flush=True)
            if attempt == 3:
                raise
            time.sleep(2 * attempt)
    return dest


def percentiles(arr: list[int]) -> dict[str, float]:
    np_arr = np.asarray(arr, dtype=np.float64)
    if np_arr.size == 0:
        return {"mean": 0, "p25": 0, "p50": 0, "p75": 0, "p90": 0, "p95": 0, "p99": 0}
    return {
        "mean": round(float(np.mean(np_arr)), 1),
        "p25": round(float(np.percentile(np_arr, 25)), 1),
        "p50": round(float(np.percentile(np_arr, 50)), 1),
        "p75": round(float(np.percentile(np_arr, 75)), 1),
        "p90": round(float(np.percentile(np_arr, 90)), 1),
        "p95": round(float(np.percentile(np_arr, 95)), 1),
        "p99": round(float(np.percentile(np_arr, 99)), 1),
    }


def analyze_shards(shard_paths: list[Path], total_bytes: int) -> dict[str, Any]:
    t0 = time.time()

    # Cleaning audit counters
    raw_rows = 0
    dropped_empty_conv = 0
    dropped_toxic = 0
    dropped_redacted = 0
    dropped_duplicate_hash = 0
    dropped_no_valid_turns = 0
    dropped_blank_or_invalid_msgs = 0
    dropped_outlier_turns = 0
    seen_hashes: set[str] = set()

    # Clean aggregate stats (exact — ZERO sampling bias!)
    clean_convs = 0
    clean_api_turns = 0
    multi_turn_convs = 0
    total_input_tokens_est = 0
    total_output_tokens_est = 0
    total_repeated_prefix_tokens_est = 0

    turn_input_tokens: list[int] = []
    turn_output_tokens: list[int] = []
    conv_turns_list: list[int] = []
    language_counts: Counter[str] = Counter()
    model_counts: Counter[str] = Counter()

    for shard in shard_paths:
        pf = pq.ParquetFile(shard)
        available = pf.schema_arrow.names
        wanted = ["conversation_hash", "conversation", "language", "model", "toxic", "redacted"]
        cols = [c for c in wanted if c in available]

        for rg_idx in range(pf.num_row_groups):
            table = pf.read_row_group(rg_idx, columns=cols)
            n = table.num_rows
            hash_col = table.column("conversation_hash").to_pylist() if "conversation_hash" in cols else [None] * n
            conv_col = table.column("conversation").to_pylist()
            lang_col = table.column("language").to_pylist() if "language" in cols else [None] * n
            model_col = table.column("model").to_pylist() if "model" in cols else [None] * n
            toxic_col = table.column("toxic").to_pylist() if "toxic" in cols else [False] * n
            redacted_col = table.column("redacted").to_pylist() if "redacted" in cols else [False] * n

            for conv_hash, conv, lang, model, is_toxic, is_redacted in zip(
                hash_col, conv_col, lang_col, model_col, toxic_col, redacted_col
            ):
                raw_rows += 1

                if not conv:
                    dropped_empty_conv += 1
                    continue
                if is_toxic:
                    dropped_toxic += 1
                    continue
                if is_redacted:
                    dropped_redacted += 1
                    continue
                if conv_hash:
                    if conv_hash in seen_hashes:
                        dropped_duplicate_hash += 1
                        continue
                    seen_hashes.add(conv_hash)

                # Filter invalid roles and blank/whitespace-only messages
                clean_msgs: list[tuple[str, str]] = []
                for msg in conv:
                    if not isinstance(msg, dict):
                        dropped_blank_or_invalid_msgs += 1
                        continue
                    role = str(msg.get("role") or "").strip().lower()
                    content = str(msg.get("content") or "").strip()
                    if role not in ALLOWED_ROLES or not content:
                        dropped_blank_or_invalid_msgs += 1
                        continue
                    clean_msgs.append((role, content))

                if not clean_msgs:
                    dropped_no_valid_turns += 1
                    continue

                # Reconstruct exact stateless LLM API calls turn by turn
                history_chars = 0
                prev_user_len = 0
                api_turns_this_conv = 0
                conv_in_buf: list[int] = []
                conv_out_buf: list[int] = []
                conv_prefix_sum = 0

                for role, content in clean_msgs:
                    c_len = len(content)
                    if role == "assistant":
                        in_tok = max(1, math.ceil(history_chars / 4))
                        out_tok = max(1, math.ceil(c_len / 4))
                        if in_tok > MAX_TOKENS_PER_TURN or out_tok > MAX_TOKENS_PER_TURN:
                            dropped_outlier_turns += 1
                            history_chars += c_len
                            prev_user_len = 0
                            continue
                        prefix_tok = (
                            max(0, math.ceil((history_chars - prev_user_len) / 4))
                            if api_turns_this_conv > 0
                            else 0
                        )
                        conv_in_buf.append(in_tok)
                        conv_out_buf.append(out_tok)
                        conv_prefix_sum += prefix_tok
                        api_turns_this_conv += 1
                        history_chars += c_len
                        prev_user_len = 0
                    else:
                        prev_user_len = c_len
                        history_chars += c_len

                if api_turns_this_conv == 0:
                    dropped_no_valid_turns += 1
                    continue

                clean_convs += 1
                clean_api_turns += api_turns_this_conv
                total_input_tokens_est += sum(conv_in_buf)
                total_output_tokens_est += sum(conv_out_buf)
                total_repeated_prefix_tokens_est += conv_prefix_sum
                turn_input_tokens.extend(conv_in_buf)
                turn_output_tokens.extend(conv_out_buf)
                conv_turns_list.append(api_turns_this_conv)

                if api_turns_this_conv > 1:
                    multi_turn_convs += 1
                if lang:
                    language_counts[str(lang)] += 1
                if model:
                    model_counts[str(model)] += 1

        print(
            f"[clean+scan] {shard.name} -> raw={raw_rows:,} | clean={clean_convs:,} | turns={clean_api_turns:,}",
            flush=True,
        )

    prefix_share = (
        round(total_repeated_prefix_tokens_est / total_input_tokens_est, 4)
        if total_input_tokens_est > 0
        else 0.0
    )

    dropped_convs_total = (
        dropped_empty_conv
        + dropped_toxic
        + dropped_redacted
        + dropped_duplicate_hash
        + dropped_no_valid_turns
    )

    result = {
        "dataset": "allenai/WildChat-1M",
        "sourceUrl": "https://huggingface.co/datasets/allenai/WildChat-1M",
        "license": "ODC-BY",
        "analyzedAt": time.strftime("%Y-%m-%d"),
        "rawSizeBytes": total_bytes,
        "rawSizeGB": round(total_bytes / (1024 ** 3), 2),
        "shardCount": len(shard_paths),
        "tokenEstimator": "chars / 4 (standard English/multilingual heuristic; exact over all clean turns)",
        "cleaningAudit": {
            "rawRows": raw_rows,
            "cleanConversationsKept": clean_convs,
            "retentionRate": round(clean_convs / max(raw_rows, 1), 4),
            "droppedConversationsTotal": dropped_convs_total,
            "droppedEmptyConversation": dropped_empty_conv,
            "droppedToxicFlagged": dropped_toxic,
            "droppedRedactedFlagged": dropped_redacted,
            "droppedDuplicateHash": dropped_duplicate_hash,
            "droppedNoValidAssistantTurns": dropped_no_valid_turns,
            "droppedBlankOrInvalidMessages": dropped_blank_or_invalid_msgs,
            "droppedOutlierTurnsOver128k": dropped_outlier_turns,
            "samplingBiasEliminated": True,
        },
        "totals": {
            "conversations": clean_convs,
            "apiTurns": clean_api_turns,
            "multiTurnConversations": multi_turn_convs,
            "multiTurnShare": round(multi_turn_convs / max(clean_convs, 1), 4),
            "totalInputTokensEst": total_input_tokens_est,
            "totalOutputTokensEst": total_output_tokens_est,
            "repeatedPrefixTokensEst": total_repeated_prefix_tokens_est,
            "empiricalRepeatedPrefixShare": prefix_share,
        },
        "inputTokensPerTurn": percentiles(turn_input_tokens),
        "outputTokensPerTurn": percentiles(turn_output_tokens),
        "turnsPerConversation": percentiles(conv_turns_list),
        "topLanguages": [
            {"language": lang, "count": cnt}
            for lang, cnt in language_counts.most_common(8)
        ],
        "sourceModels": [
            {"model": mod, "count": cnt}
            for mod, cnt in model_counts.most_common(5)
        ],
        "processingSeconds": round(time.time() - t0, 1),
    }

    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(f"\n[ok] Wrote cleaned summary to {OUT_JSON} in {result['processingSeconds']}s", flush=True)
    return result


def main() -> int:
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    manifest = fetch_manifest()
    total_bytes = sum(int(f["size"]) for f in manifest)
    print(
        f"Checking {len(manifest)} shards ({total_bytes / (1024 ** 3):.2f} GB) in {RAW_DIR}",
        flush=True,
    )

    shard_paths: list[Path] = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
        futures = {pool.submit(download_shard, item): item for item in manifest}
        for fut in concurrent.futures.as_completed(futures):
            shard_paths.append(fut.result())

    shard_paths.sort(key=lambda p: p.name)
    print("\nRunning full cleaning + exact analysis across all 14 shards...", flush=True)
    summary = analyze_shards(shard_paths, total_bytes)
    print(json.dumps(summary, indent=2), flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
