# Schemas

Every ledger must contain `_schema_version`.

## `characters.json`

```json
{
  "_schema_version": 1,
  "characters": [
    {
      "id": "linwan",
      "name": "林晚",
      "role": "protagonist",
      "traits": [],
      "current_state": {},
      "relationships": {}
    }
  ]
}
```

## `timeline.json`

```json
{
  "_schema_version": 1,
  "events": [
    {
      "id": "ev_ch001_01",
      "chapter": "ch001",
      "sequence": 1,
      "summary": "林晚将立项材料送交陈主任",
      "participants": ["linwan"],
      "timestamp": "11月12日 23:40"
    }
  ]
}
```

## `foreshadowing.json`

```json
{
  "_schema_version": 1,
  "threads": [
    {
      "id": "fz_001",
      "setup_chapter": "ch001",
      "setup": "陈主任突然提到沈屹",
      "payoff_chapter": null,
      "status": "open"
    }
  ]
}
```

## `chapters.json`

```json
{
  "_schema_version": 1,
  "chapters": [
    {
      "code": "ch001",
      "status": "drafting",
      "draft_level": "rough",
      "pov": "linwan",
      "last_synced_revision": "rev_...",
      "last_synced_at": "2026-04-04T10:00:00.000Z"
    }
  ]
}
```
