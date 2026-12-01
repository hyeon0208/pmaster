# intent: example-domain (item create and get)

- Status: approved (demo for the verify loop, 2026-12-01)

## What
A user types a name and creates an item; the item can be read back by id.

## Success criteria
- `POST /api/v1/items {"name"}` returns 201 with `id` and `name`; a blank name returns 400.
- `GET /api/v1/items/{id}` returns the item; an unknown id returns 404.
- The items screen creates an item and shows `#<id> <name>`; a server error shows a message.

## Not now
List, update, delete, paging.
