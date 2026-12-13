"""Run the Base model and post-training lesson's two models and record what they write.

Usage: python tests/widgets/base_model_reference.py tests/widgets/base-model-figures.cases.json
`make widget-fixtures` runs it in the ai-engineering environment with the local-models
group (which pins torch and transformers) and saves base-model-figures.expected.json.
base-model-figures.test.js checks that every token, count and stop reason in the
lesson's stopping figure (paths/ai-engineering/images/base-model-stopping.svg) is what
the models give.

For each run: the prompt's token count, the top 5 first tokens, then the lesson's greedy
loop (the stored bfloat16 weights, loaded as the lesson loads them) until an end token or
max_tokens, recording each token written, decoded on its own.
"""
import json
import sys

import torch
import transformers
from transformers import AutoModelForCausalLM, AutoTokenizer


def load(name):
    """The lesson's load(): the model in the dtype it's stored in (bfloat16 for SmolLM2)."""
    tokenizer = AutoTokenizer.from_pretrained(name)
    model = AutoModelForCausalLM.from_pretrained(name)
    model.eval()
    return tokenizer, model


def prompt_ids(tokenizer, prompt, use_template):
    """The prompt as token IDs, laid out by the chat template when the case asks for it."""
    if use_template:
        prompt = tokenizer.apply_chat_template([{"role": "user", "content": prompt}],
                                               tokenize=False, add_generation_prompt=True)
    return tokenizer(prompt, return_tensors="pt", add_special_tokens=False).input_ids


def first_token_top5(tokenizer, model, ids):
    with torch.no_grad():
        probs = torch.softmax(model(ids).logits[0, -1], dim=-1)
    top = torch.topk(probs, 5)
    return [{"piece": tokenizer.decode(i), "p": round(p.item(), 6)} for p, i in zip(top.values, top.indices)]


def greedy_run(tokenizer, model, ids, max_tokens):
    """The lesson's generate() loop, keeping each token it writes. Returns the tokens and the stop reason."""
    end_tokens = {tokenizer.eos_token_id, tokenizer.convert_tokens_to_ids("<|im_end|>")}
    written = []
    for _ in range(max_tokens):
        with torch.no_grad():
            next_id = model(ids).logits[0, -1].argmax().view(1, 1)
        ids = torch.cat([ids, next_id], dim=1)
        written.append(tokenizer.decode(next_id[0]))
        if next_id.item() in end_tokens:
            return written, "end token"
    return written, "max_tokens"


def record_case(models, case, max_tokens):
    tokenizer, model = models[case["model"]]
    ids = prompt_ids(tokenizer, case["prompt"], case["template"])
    written, stopped_by = greedy_run(tokenizer, model, ids, max_tokens)
    return {"prompt_tokens": ids.shape[1], "top5": first_token_top5(tokenizer, model, ids),
            "written": written, "output": "".join(written), "tokens": len(written), "stopped_by": stopped_by}


def main(path):
    cases = json.loads(open(path, encoding="utf-8").read())
    models = {key: load(cases[key]) for key in ("base", "assistant")}
    fixture = {"base": cases["base"], "assistant": cases["assistant"], "max_tokens": cases["max_tokens"],
               "torch": torch.__version__.split("+")[0], "transformers": transformers.__version__,
               "dtype": str(models["base"][1].dtype).removeprefix("torch."),
               "parameters": {key: sum(p.numel() for p in model.parameters()) for key, (_, model) in models.items()},
               "runs": {case["name"]: record_case(models, case, cases["max_tokens"]) for case in cases["runs"]}}
    print(json.dumps(fixture, indent=1, ensure_ascii=False))


if __name__ == "__main__":
    main(sys.argv[1])
