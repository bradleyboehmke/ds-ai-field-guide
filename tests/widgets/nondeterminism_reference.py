"""Record the split the Non-determinism lesson's figure shows (images/nondeterminism-split.svg).

Usage (on an Apple-silicon Mac; the split needs mps and bfloat16):
    uv run --project paths/ai-engineering --group local-models python -I \
        tests/widgets/nondeterminism_reference.py > tests/widgets/nondeterminism-figure.expected.json

Greedy-decodes the lesson's churn prompt on SmolLM2-360M-Instruct with a KV cache, twice:
alone, and as row 0 of 8 identical copies. The decoding is greedy_cached() from
ai-engineering-notes' experiments/nondeterminism.py. It writes the environment, both token
lists, the first output token where they split, and the top three tokens and logits of
each run at that step. On CPU, or in float32, the two runs match, and "split" is null.
That is a result too: the figure test then fails, which says the figure can't be
re-recorded on this machine.
"""
import datetime
import json
import platform
import sys

import torch
import transformers
from transformers import AutoModelForCausalLM, AutoTokenizer

NAME = "HuggingFaceTB/SmolLM2-360M-Instruct"
PROMPT = ("In about 120 words, explain to a new analyst why a churn "
          "dashboard's numbers might not match the finance team's.")
DEVICE = sys.argv[1] if len(sys.argv) > 1 else "mps"
DTYPE = sys.argv[2] if len(sys.argv) > 2 else "bfloat16"
MAX_TOKENS, COPIES = 80, 8

tok = AutoTokenizer.from_pretrained(NAME)
model = AutoModelForCausalLM.from_pretrained(NAME, dtype=getattr(torch, DTYPE)).to(DEVICE).eval()
END = {tok.eos_token_id, tok.convert_tokens_to_ids("<|im_end|>")}
text = tok.apply_chat_template([{"role": "user", "content": PROMPT}],
                               tokenize=False, add_generation_prompt=True)
prompt_ids = tok(text, add_special_tokens=False).input_ids


def greedy_cached(copies):
    """Row 0's output ids, and its top-3 (piece, logit) at every step."""
    ids = torch.tensor([prompt_ids] * copies, device=DEVICE)
    past, out, tops = None, [], []
    for _ in range(MAX_TOKENS):
        with torch.no_grad():
            res = model(input_ids=ids, past_key_values=past, use_cache=True)
        past = res.past_key_values
        row = res.logits[0, -1].float().cpu()
        top = torch.topk(row, 3)
        tops.append([[tok.decode(int(i)), round(v.item(), 4)] for v, i in zip(top.values, top.indices)])
        nxt = int(row.argmax())
        if nxt in END:
            break
        out.append(nxt)
        ids = torch.full((copies, 1), nxt, device=DEVICE)
    return out, tops


alone, alone_tops = greedy_cached(1)
batched, batched_tops = greedy_cached(COPIES)
split = next((i for i, (a, b) in enumerate(zip(alone, batched)) if a != b), None)

record = {
    "recorded": datetime.date.today().isoformat(),
    "environment": {"device": DEVICE, "dtype": DTYPE, "torch": torch.__version__,
                    "transformers": transformers.__version__, "python": platform.python_version(),
                    "machine": platform.machine(), "system": platform.system()},
    "model": NAME, "prompt": PROMPT, "max_tokens": MAX_TOKENS, "copies": COPIES,
    "alone": {"pieces": [tok.decode(i) for i in alone], "text": tok.decode(alone)},
    "batched": {"pieces": [tok.decode(i) for i in batched], "text": tok.decode(batched)},
    "split": None,
}
if split is not None:
    record["split"] = {"output_token": split + 1,
                       "alone_top3": alone_tops[split], "batched_top3": batched_tops[split]}
print(json.dumps(record, indent=2, ensure_ascii=False))
