"""Run the Base model and post-training lesson's two models and record what they write.

Usage: python tests/widgets/base_model_reference.py tests/widgets/base-model-figures.cases.json
`make widget-fixtures` runs it in the ai-engineering environment with the local-models
group (which pins torch and transformers) and saves base-model-figures.expected.json.
base-model-figures.test.js checks that every token, count and stop reason in the
lesson's stopping figure (paths/ai-engineering/images/base-model-stopping.svg) is what
the models give.

For each run: the prompt's token count, the top 5 first tokens, then the lesson's greedy
loop (float32 weights, as the lesson loads them) until an end token or max_tokens,
recording each token written, decoded on its own.
"""
import json
import sys

import torch
import transformers
from transformers import AutoModelForCausalLM, AutoTokenizer


def load(name):
    tok = AutoTokenizer.from_pretrained(name)
    model = AutoModelForCausalLM.from_pretrained(name, dtype=torch.float32)
    model.eval()
    return tok, model


def main(path):
    cases = json.loads(open(path, encoding="utf-8").read())
    models = {key: load(cases[key]) for key in ("base", "assistant")}
    out = {"base": cases["base"], "assistant": cases["assistant"], "max_tokens": cases["max_tokens"],
           "torch": torch.__version__.split("+")[0], "transformers": transformers.__version__,
           "parameters": {k: sum(p.numel() for p in m.parameters()) for k, (_, m) in models.items()},
           "runs": {}}
    for run in cases["runs"]:
        tok, model = models[run["model"]]
        text = run["prompt"]
        if run["template"]:
            text = tok.apply_chat_template([{"role": "user", "content": text}],
                                           tokenize=False, add_generation_prompt=True)
        ids = tok(text, return_tensors="pt", add_special_tokens=False).input_ids
        end_tokens = {tok.eos_token_id, tok.convert_tokens_to_ids("<|im_end|>")}
        with torch.no_grad():
            probs = torch.softmax(model(ids).logits[0, -1], dim=-1)
        top = torch.topk(probs, 5)
        written, reason = [], "max_tokens"
        for _ in range(cases["max_tokens"]):
            with torch.no_grad():
                next_id = model(ids).logits[0, -1].argmax().view(1, 1)
            ids = torch.cat([ids, next_id], dim=1)
            written.append(tok.decode(next_id[0]))
            if next_id.item() in end_tokens:
                reason = "end token"
                break
        out["runs"][run["name"]] = {
            "prompt_tokens": ids.shape[1] - len(written),
            "top5": [{"piece": tok.decode(i), "p": round(p.item(), 6)} for p, i in zip(top.values, top.indices)],
            "written": written, "output": "".join(written), "tokens": len(written), "stopped_by": reason}
    print(json.dumps(out, indent=1, ensure_ascii=False))


if __name__ == "__main__":
    main(sys.argv[1])
