"""Record and replay Claude API calls, so experiments run in CI with no API key.

An experiment calls the API through this client instead of anthropic.Anthropic():

    from field_guide_llm import client

    llm = client()
    reply = llm.messages.create(model=..., max_tokens=..., messages=[...])

Each request is saved as one JSON file, named by a hash of the request, in the
recordings folder (default: recordings/ beside the notebook). The mode decides
what a call does:

- auto (default): replay the request if it's recorded, otherwise call the API and
  save nothing. A reader without a key sees the recorded replies; a reader who
  changes a prompt gets a live reply.
- record: call the API and save the reply, replacing any old recording.
- replay: read the recording, never call the API. A missing recording is an error.
  CI uses this mode.

Set the mode and folder with client(mode=..., recordings=...) or the
FIELD_GUIDE_LLM_MODE and FIELD_GUIDE_LLM_RECORDINGS environment variables.
"""

import hashlib
import json
import os
from pathlib import Path

from anthropic.types import Message

MODES = ("auto", "record", "replay")


class RecordingMissing(LookupError):
    """Replay mode was asked for a request that has no recording."""


def client(mode=None, recordings=None, api=None):
    """A client whose messages.create() records or replays, per `mode`.

    `api` is the client that makes real calls; by default an anthropic.Anthropic()
    is built the first time a call goes out, so replay never needs a key.
    """
    mode = mode or os.environ.get("FIELD_GUIDE_LLM_MODE") or "auto"
    if mode not in MODES:
        raise ValueError(f"unknown mode {mode!r}: use one of {', '.join(MODES)}")
    folder = Path(recordings or os.environ.get("FIELD_GUIDE_LLM_RECORDINGS") or "recordings")
    return _Client(mode, folder, api)


def _anthropic_client():
    import anthropic

    return anthropic.Anthropic()


class _Client:
    def __init__(self, mode, folder, api):
        self.messages = _Messages(mode, folder, api)


class _Messages:
    def __init__(self, mode, folder, api):
        self._mode = mode
        self._folder = folder
        self._api = api

    def create(self, **request):
        path = self._folder / f"{_key(request)}.json"
        if self._mode != "record" and path.exists():
            saved = json.loads(path.read_text(encoding="utf-8"))
            return Message.model_validate(saved["response"])
        if self._mode == "replay":
            raise RecordingMissing(
                f"no recording for this request in {self._folder}/ (looked for {path.name}). "
                "Run the experiment once with FIELD_GUIDE_LLM_MODE=record and an "
                "ANTHROPIC_API_KEY, then commit the new file."
            )
        reply = self._live().messages.create(**request)
        if self._mode == "record":
            self._folder.mkdir(parents=True, exist_ok=True)
            saved = {"request": request, "response": reply.model_dump(mode="json")}
            path.write_text(json.dumps(saved, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        return reply

    def _live(self):
        if self._api is None:
            self._api = _anthropic_client()
        return self._api


def _key(request):
    # Sorted keys, so the same request always hashes the same however it was written.
    canonical = json.dumps(request, sort_keys=True, ensure_ascii=False, separators=(",", ":"))
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()[:16]
