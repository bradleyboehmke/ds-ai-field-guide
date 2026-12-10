"""Record SmolLM2's first-token distributions for the Sampling lesson's Explainer and figures.

Usage: python tests/widgets/sampling_reference.py tests/widgets/sampler-explainer.cases.json
`make widget-fixtures` runs it in the ai-engineering environment with the local-models
group (which pins torch and transformers), saves sampler-explainer.expected.json, and
then writes the Explainer's data line from it (scripts/build_widget_data.py).

Each prompt goes through the chat template, as in the lesson, and the model runs once in
float32. The lesson's own next_distribution() and draw() then give, for each prompt:

- the top `top` tokens (token ID, the ID decoded on its own, its logit);
- at every temperature, the exact probability of all the other tokens together (the
  Explainer draws them as one bar) and the top tokens' probabilities, for the tests;
- at every temperature and top-p, how many tokens next_distribution() keeps, their total
  probability before the rescale, and the token draw() picks with each seed 0 to draws-1,
  as an index into `pieces` (the top tokens first, then any other token a seed drew);
- for each of the top `gloss` tokens, where greedy decoding goes if the reply starts
  with it (up to 24 tokens, stopping at the end token), for the "→ Sydney" labels;
- for the `printed` cases, what the Explainer's code strip prints, run for real.

sampler-explainer.test.js checks the Explainer's maths and code strip against this, and
sampling-figures.test.js checks every token and percentage in the lesson's illustrations.
"""
import contextlib
import io
import json
import sys
from collections import Counter

import torch
import transformers
from transformers import AutoModelForCausalLM, AutoTokenizer


def next_distribution(logits, temperature, top_p):
    """Logits -> the distribution we actually draw from. (The lesson's function.)"""
    if temperature == 0:                         # greedy: all the probability on the top token
        probs = torch.zeros_like(logits)
        probs[logits.argmax()] = 1.0
        return probs
    probs = torch.softmax(logits / temperature, dim=-1)
    if top_p < 1.0:
        sorted_p, order = probs.sort(descending=True)
        keep = (sorted_p.cumsum(-1) - sorted_p) < top_p   # smallest top set reaching top_p
        mask = torch.zeros_like(probs, dtype=torch.bool)
        mask[order[keep]] = True
        probs = torch.where(mask, probs, torch.zeros_like(probs))
        probs = probs / probs.sum()
    return probs


def main(path):
    cases = json.loads(open(path, encoding="utf-8").read())
    tok = AutoTokenizer.from_pretrained(cases["model"])
    model = AutoModelForCausalLM.from_pretrained(cases["model"], dtype=getattr(torch, cases["dtype"]))
    model.eval()

    def first_logits(prompt):
        """The model's scores for the first token of its reply. (The lesson's function.)"""
        text = tok.apply_chat_template([{"role": "user", "content": prompt}],
                                       tokenize=False, add_generation_prompt=True)
        ids = tok(text, return_tensors="pt", add_special_tokens=False).input_ids
        with torch.no_grad():
            return model(ids).logits[0, -1]

    end = {tok.eos_token_id, tok.convert_tokens_to_ids("<|im_end|>")}

    def greedy_from(prompt, first):
        """The reply greedy decoding writes once `first` is the first token."""
        text = tok.apply_chat_template([{"role": "user", "content": prompt}],
                                       tokenize=False, add_generation_prompt=True)
        ids = torch.cat([tok(text, return_tensors="pt", add_special_tokens=False).input_ids,
                         torch.tensor([[first]])], dim=1)
        out = [first]
        for _ in range(23):
            with torch.no_grad():
                nxt = model(ids).logits[0, -1].argmax().item()
            if nxt in end:
                break
            out.append(nxt)
            ids = torch.cat([ids, torch.tensor([[nxt]])], dim=1)
        return tok.decode(out).strip()

    def draw_ids(probs, n):
        return [torch.multinomial(probs, 1, generator=torch.Generator().manual_seed(s)).item() for s in range(n)]

    def draw(probs, n=cases["draws"]):
        """The lesson's draw()."""
        return Counter(tok.decode(i) for i in draw_ids(probs, n))

    out = {"model": cases["model"], "dtype": cases["dtype"], "vocab_size": len(tok),
           "torch": torch.__version__.split("+")[0], "transformers": transformers.__version__,
           "temperatures": cases["temperatures"], "top_ps": cases["top_ps"], "prompts": {}}
    logits_by = {}
    for p in cases["prompts"]:
        logits = first_logits(p["prompt"])
        logits_by[p["name"]] = logits
        top = torch.topk(logits, cases["top"])
        ids = top.indices.tolist()
        pieces = [tok.decode(i) for i in ids]
        index = {i: k for k, i in enumerate(ids)}
        rec = {"prompt": p["prompt"], "ids": ids, "pieces": pieces,
               "logits": [v.item() for v in top.values],
               "gloss": [greedy_from(p["prompt"], i) for i in ids[:cases["gloss"]]], "rest": {}, "probs": {}, "nucleus": {}}
        for t in cases["temperatures"]:
            if t > 0:
                probs = torch.softmax(logits / t, dim=-1)
                rec["rest"][str(t)] = 1 - probs[top.indices].sum().item()
                rec["probs"][str(t)] = [probs[i].item() for i in ids]
            for q in cases["top_ps"]:
                probs = next_distribution(logits, t, q)
                kept = probs > 0
                before = torch.softmax(logits / t, dim=-1)[kept].sum().item() if t > 0 else 1.0
                picks = []
                for i in draw_ids(probs, cases["draws"]):
                    if i not in index:
                        index[i] = len(rec["ids"])
                        rec["ids"].append(i)
                        rec["pieces"].append(tok.decode(i))
                    picks.append(index[i])
                rec["nucleus"][f"{t}|{q}"] = {"kept": int(kept.sum()), "mass": before, "draws": picks}
        out["prompts"][p["name"]] = rec

    printed = []
    for c in cases["printed"]:
        probs = next_distribution(logits_by[c["prompt"]], c["temperature"], c["top_p"])
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            print("Tokens you can draw:", int((probs > 0).sum()))
            if c["draw"]:
                print(draw(probs))
        printed.append({**c, "printed": buf.getvalue().rstrip("\n").split("\n")})
    out["printed"] = printed
    print(json.dumps(out, indent=1, ensure_ascii=False))


if __name__ == "__main__":
    main(sys.argv[1])
