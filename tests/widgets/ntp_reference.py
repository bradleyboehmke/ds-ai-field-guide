"""Run the Next-token prediction lesson's greedy loop on GPT-2 and record every step.

Usage: python tests/widgets/ntp_reference.py tests/widgets/ntp-figures.cases.json
`make widget-fixtures` runs it in the ai-engineering environment with the local-models
group (which pins torch and transformers) and saves ntp-figures.expected.json.
ntp-figures.test.js checks that every token and probability in the lesson's
illustrations (paths/ai-engineering/images/ntp-*.svg) is what GPT-2 gives.

For each run: the prompt's tokens, then one entry per step with the top_k
candidates (token ID, the ID decoded on its own, and its probability), greedy-choosing
the first and appending it, as the lesson's generate() does.
"""
import json
import sys

import torch
import transformers
from transformers import AutoModelForCausalLM, AutoTokenizer


def main(path):
    cases = json.loads(open(path, encoding="utf-8").read())
    tok = AutoTokenizer.from_pretrained(cases["model"])
    model = AutoModelForCausalLM.from_pretrained(cases["model"])
    model.eval()
    out = {"model": cases["model"], "vocab_size": len(tok), "torch": torch.__version__.split("+")[0],
           "transformers": transformers.__version__, "runs": {}}
    for run in cases["runs"]:
        ids = tok(run["prompt"], return_tensors="pt").input_ids
        steps = []
        for _ in range(run["steps"]):
            with torch.no_grad():
                logits = model(ids).logits[0, -1]
            probs = torch.softmax(logits, dim=-1)
            top = torch.topk(probs, run["top_k"])
            steps.append([{"id": i.item(), "piece": tok.decode(i), "p": round(p.item(), 6)}
                          for p, i in zip(top.values, top.indices)])
            ids = torch.cat([ids, top.indices[:1].view(1, 1)], dim=1)
        out["runs"][run["name"]] = {"prompt": run["prompt"], "prompt_pieces": [tok.decode(i) for i in tok(run["prompt"]).input_ids],
                                     "steps": steps, "result": tok.decode(ids[0])}
    print(json.dumps(out, indent=1, ensure_ascii=False))


if __name__ == "__main__":
    main(sys.argv[1])
