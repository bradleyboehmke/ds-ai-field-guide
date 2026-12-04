"""Record and replay LLM calls, so experiments run in CI with no API key.

Run: make test-llm-replay
"""

import json

import pytest
from anthropic.types import Message

import field_guide_llm
from field_guide_llm import RecordingMissing, client

REQUEST = {
    "model": "claude-haiku-5-5",
    "max_tokens": 50,
    "messages": [{"role": "user", "content": "Name one prime number."}],
}


def message(text):
    return Message.model_validate({
        "id": "msg_test",
        "type": "message",
        "role": "assistant",
        "model": "claude-haiku-5-5",
        "content": [{"type": "text", "text": text}],
        "stop_reason": "end_turn",
        "stop_sequence": None,
        "usage": {"input_tokens": 12, "output_tokens": 3},
    })


class FakeApi:
    """Stands in for anthropic.Anthropic(): counts calls and answers each with the next reply."""

    def __init__(self, *replies):
        self.replies = list(replies)
        self.calls = []
        self.messages = self

    def create(self, **kwargs):
        self.calls.append(kwargs)
        return message(self.replies.pop(0))


@pytest.fixture(autouse=True)
def no_mode_env(monkeypatch):
    monkeypatch.delenv("FIELD_GUIDE_LLM_MODE", raising=False)
    monkeypatch.delenv("FIELD_GUIDE_LLM_RECORDINGS", raising=False)


def test_record_then_replay_gives_the_same_reply_without_calling_the_api(tmp_path):
    api = FakeApi("7")
    recorded = client(mode="record", recordings=tmp_path, api=api).messages.create(**REQUEST)

    replayed = client(mode="replay", recordings=tmp_path, api=FakeApi()).messages.create(**REQUEST)

    assert isinstance(replayed, Message)
    assert replayed.content[0].text == "7"
    assert replayed == recorded
    assert api.calls == [REQUEST]


def test_replay_needs_no_api_key(tmp_path, monkeypatch):
    client(mode="record", recordings=tmp_path, api=FakeApi("7")).messages.create(**REQUEST)
    monkeypatch.delenv("ANTHROPIC_API_KEY", raising=False)

    replayed = client(mode="replay", recordings=tmp_path).messages.create(**REQUEST)

    assert replayed.content[0].text == "7"


def test_replay_of_an_unrecorded_request_says_how_to_record_it(tmp_path):
    llm = client(mode="replay", recordings=tmp_path, api=FakeApi("never"))

    with pytest.raises(RecordingMissing, match="FIELD_GUIDE_LLM_MODE=record"):
        llm.messages.create(**REQUEST)


def test_a_different_request_is_a_different_recording(tmp_path):
    client(mode="record", recordings=tmp_path, api=FakeApi("7")).messages.create(**REQUEST)
    other = {**REQUEST, "max_tokens": 51}

    with pytest.raises(RecordingMissing):
        client(mode="replay", recordings=tmp_path).messages.create(**other)


def test_argument_order_does_not_change_the_recording(tmp_path):
    client(mode="record", recordings=tmp_path, api=FakeApi("7")).messages.create(**REQUEST)
    reordered = dict(reversed(list(REQUEST.items())))

    replayed = client(mode="replay", recordings=tmp_path).messages.create(**reordered)

    assert replayed.content[0].text == "7"


def test_record_overwrites_an_old_recording(tmp_path):
    client(mode="record", recordings=tmp_path, api=FakeApi("7")).messages.create(**REQUEST)
    client(mode="record", recordings=tmp_path, api=FakeApi("11")).messages.create(**REQUEST)

    replayed = client(mode="replay", recordings=tmp_path).messages.create(**REQUEST)

    assert replayed.content[0].text == "11"
    assert len(list(tmp_path.iterdir())) == 1


def test_auto_replays_what_is_recorded_and_calls_the_api_for_the_rest(tmp_path):
    client(mode="record", recordings=tmp_path, api=FakeApi("7")).messages.create(**REQUEST)
    api = FakeApi("13")
    llm = client(recordings=tmp_path, api=api)
    other = {**REQUEST, "max_tokens": 51}

    assert llm.messages.create(**REQUEST).content[0].text == "7"
    assert llm.messages.create(**other).content[0].text == "13"
    assert api.calls == [other]


def test_auto_does_not_save_live_replies(tmp_path):
    client(mode="auto", recordings=tmp_path, api=FakeApi("13")).messages.create(**REQUEST)

    assert not tmp_path.exists() or list(tmp_path.iterdir()) == []


def test_a_recording_is_readable_json_with_its_request(tmp_path):
    client(mode="record", recordings=tmp_path, api=FakeApi("7")).messages.create(**REQUEST)

    [path] = tmp_path.iterdir()
    saved = json.loads(path.read_text(encoding="utf-8"))

    assert path.suffix == ".json"
    assert saved["request"] == REQUEST
    assert saved["response"]["content"][0]["text"] == "7"


def test_mode_and_folder_come_from_the_environment(tmp_path, monkeypatch):
    client(mode="record", recordings=tmp_path, api=FakeApi("7")).messages.create(**REQUEST)
    monkeypatch.setenv("FIELD_GUIDE_LLM_MODE", "replay")
    monkeypatch.setenv("FIELD_GUIDE_LLM_RECORDINGS", str(tmp_path))
    api = FakeApi()

    assert client(api=api).messages.create(**REQUEST).content[0].text == "7"
    with pytest.raises(RecordingMissing):
        client(api=api).messages.create(**{**REQUEST, "max_tokens": 51})


def test_the_folder_defaults_to_recordings_beside_the_notebook(tmp_path, monkeypatch):
    monkeypatch.chdir(tmp_path)
    client(mode="record", api=FakeApi("7")).messages.create(**REQUEST)

    assert len(list((tmp_path / "recordings").iterdir())) == 1


def test_an_unknown_mode_is_an_error(tmp_path):
    with pytest.raises(ValueError, match="replay"):
        client(mode="replya", recordings=tmp_path)


def test_the_real_client_is_built_only_when_a_call_goes_out(tmp_path, monkeypatch):
    built = []
    monkeypatch.setattr(field_guide_llm, "_anthropic_client", lambda: built.append(1) or FakeApi("7"))
    llm = client(recordings=tmp_path)
    assert built == []

    llm.messages.create(**REQUEST)

    assert built == [1]
