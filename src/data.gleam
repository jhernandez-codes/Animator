//// The library of saved drawings. A drawing is a name and the source of its draw
//// function. The whole library lives in one localStorage string.

import examples
import gleam/dynamic/decode
import gleam/json
import gleam/list

// ── localStorage (data_ffi.mjs) ───────────────────────────────────────────────

/// The string stored in localStorage under key, or an Error if there isn't one.
@external(javascript, "./data_ffi.mjs", "storageGet")
pub fn storage_get(key: String) -> Result(String, Nil)

/// Store value in localStorage under key, replacing anything already there. If that
/// isn't possible, this logs the reason to the browser console.
@external(javascript, "./data_ffi.mjs", "storageSet")
pub fn storage_set(key: String, value: String) -> Nil

// ── The new-drawing prompt (data_ffi.mjs) ─────────────────────────────────────

/// Prompt the user to name a new drawing; "" (empty string) means they
/// cancelled or left it blank.
@external(javascript, "./data_ffi.mjs", "promptDrawingName")
pub fn prompt_drawing_name() -> String

// ── The saved library ─────────────────────────────────────────────────────────

/// Every saved drawing, and the name of the one the menu had open.
pub type Library {
  Library(selected: String, drawings: List(#(String, String)))
}

const library_key = "drawings"

/// The saved library, or the built-in examples when nothing is stored yet or
/// the stored string cannot be read.
pub fn load() -> Library {
  case storage_get(library_key) {
    Error(_) -> fresh()
    Ok(raw) ->
      case json.parse(raw, library_decoder()) {
        Ok(library) -> normalize(library)
        Error(_) -> fresh()
      }
  }
}

/// Replace the saved library with this one.
pub fn save(library: Library) -> Nil {
  storage_set(library_key, json.to_string(encode_library(library)))
}

fn fresh() -> Library {
  case examples.all {
    [#(name, _), ..] -> Library(selected: name, drawings: examples.all)
    [] -> Library(selected: "", drawings: [])
  }
}

// A stored selection that is no longer in the list opens the first drawing.
// Built-in drawings that this browser has never saved are added, so a new
// example shows up without replacing drawings the user already has.
fn normalize(library: Library) -> Library {
  let drawings = with_examples(library.drawings)
  case drawings {
    [] -> fresh()
    [#(name, _), ..] ->
      case list.key_find(drawings, library.selected) {
        Ok(_) -> Library(selected: library.selected, drawings:)
        Error(_) -> Library(selected: name, drawings:)
      }
  }
}

fn with_examples(
  drawings: List(#(String, String)),
) -> List(#(String, String)) {
  list.fold(examples.all, drawings, fn(acc, example) {
    let #(name, _) = example
    case list.key_find(acc, name) {
      Ok(_) -> acc
      Error(_) -> list.append(acc, [example])
    }
  })
}

fn encode_library(library: Library) -> json.Json {
  json.object([
    #("selected", json.string(library.selected)),
    #("drawings", json.array(library.drawings, encode_drawing)),
  ])
}

fn encode_drawing(drawing: #(String, String)) -> json.Json {
  let #(name, source) = drawing
  json.object([
    #("name", json.string(name)),
    #("source", json.string(source)),
  ])
}

fn library_decoder() -> decode.Decoder(Library) {
  use selected <- decode.field("selected", decode.string)
  use drawings <- decode.field("drawings", decode.list(drawing_decoder()))
  decode.success(Library(selected:, drawings:))
}

fn drawing_decoder() -> decode.Decoder(#(String, String)) {
  use name <- decode.field("name", decode.string)
  use source <- decode.field("source", decode.string)
  decode.success(#(name, source))
}
